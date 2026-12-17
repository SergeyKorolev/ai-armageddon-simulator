// REQ: TREE-3. Render the same employment cards a visitor sees after choosing Poland.
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom' })
try {
  const { default: EconomyTree } = await vite.ssrLoadModule('/src/ui/EconomyTree.tsx')
  const { default: Toggle } = await vite.ssrLoadModule('/src/ui/Toggle.tsx')
  const { default: CountryFigures } = await vite.ssrLoadModule('/src/ui/CountryFigures.tsx')
  const { default: OpeningProjection, Changes } = await vite.ssrLoadModule('/src/ui/OpeningProjection.tsx')
  const { fmtPeople, sign } = await vite.ssrLoadModule('/src/ui/util.ts')
  const { COUNTRY_BY_CODE } = await vite.ssrLoadModule('/src/model/countries.ts')
  const { simulate } = await vite.ssrLoadModule('/src/model/engine.ts')
  const { SECTOR_INDEX, SECTORS } = await vite.ssrLoadModule('/src/model/sectors.ts')
  const { SCENARIOS, setGroupEnabled } = await vite.ssrLoadModule('/src/model/scenarios.ts')

  function cards(scenarios, t) {
    const scope = 'all'
    const path = simulate({ scope, scenarios, policies: [], speed: 1 }).series.POL
    const s = path[t]
    const markup = renderToStaticMarkup(createElement(EconomyTree, {
      c: COUNTRY_BY_CODE.POL, s, E0: path[0].E, scenarios, scope, onToggle() {}, onGroup() {},
    }))
    return { markup, text: markup.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '), s }
  }

  const start = cards([], 0)
  assert.match(start.text, /Poland economy .*17,478,000 jobs Unchanged/)
  // REQ: DATA-7. The occupation crosswalk sets the starting headcount.
  const polSoftware = Math.round(17478000 * COUNTRY_BY_CODE.POL.shares.sw)
  assert.ok(start.text.includes(polSoftware.toLocaleString('en-US') + ' jobs Unchanged'))
  assert.doesNotMatch(start.text, /0\.0% jobs/)
  const later = cards(['sw'], 16)
  const software = Math.round(later.s.E[SECTOR_INDEX.sw] * 1e6)
  assert.ok(software > 0 && software < polSoftware)
  assert.ok(later.text.includes(software.toLocaleString('en-US') + ' jobs −'))
  assert.match(later.text, /% since Q1 2026/)
  console.log('PASS TREE-3 · Poland shows current jobs separately from employment changes')

  // REQ: SEC-7, VIS-7. Each group has one labelled switch containing its count.
  function checkSwitch(tree, label, active, size) {
    assert.doesNotMatch(tree.text, /\bAll (?:on|off)\b/i)
    const buttons = tree.markup.replaceAll('&amp;', '&').match(/<button\b[^>]*>.*?<\/button>/gs) ?? []
    const group = buttons.filter(button => button.includes(`aria-label="${label} automation worldwide"`))
    assert.equal(group.length, 1, `Expected a single switch for ${label}`)
    assert.match(group[0], /role="switch"/)
    const checked = group[0].match(/aria-checked="(true|false)"/)?.[1]
    assert.equal(checked, String(active === size))
    const description = group[0].match(/aria-describedby="([^"]+)"/)?.[1]
    assert.ok(description)
    assert.ok(group[0].includes(`id="${description}">${active} of ${size} active worldwide`))
    return checked === 'true'
  }

  const digital = SECTORS.filter(s => s.sub === 'Business & digital').map(s => s.id)
  const mixed = ['agri', 'sw', 'fin']
  const full = setGroupEnabled(mixed, digital, true)
  assert.equal(full.length, 7)
  assert.equal(new Set(full).size, full.length)
  assert.deepEqual(setGroupEnabled(full, digital, false), ['agri', 'fin'])
  assert.deepEqual(setGroupEnabled(mixed, digital, false), ['agri', 'fin'])
  assert.deepEqual(setGroupEnabled(mixed, ['fin'], false), ['agri', 'sw'])
  assert.deepEqual(mixed, ['agri', 'sw', 'fin'])
  const partial = cards(mixed, 0)
  checkSwitch(start, 'Whole economy', 0, 15)
  checkSwitch(partial, 'Whole economy', 3, 15)
  checkSwitch(partial, 'Services', 2, 12)
  checkSwitch(partial, 'Finance', 1, 1)

  // Exercise the shared switch's click handler using the state rendered above.
  const label = 'Business & digital'
  for (const [scenarios, tree, count, turnOn] of [
    [[], start, 0, true], [mixed, partial, 1, true], [full, cards(full, 0), 5, false],
  ]) {
    const checked = checkSwitch(tree, label, count, 5)
    const calls = []
    Toggle({ label, checked, onChange: enabled => calls.push(enabled) }).props.onClick()
    assert.deepEqual(calls, [turnOn])
    const updated = setGroupEnabled(scenarios, digital, calls[0])
    assert.equal(digital.filter(id => updated.includes(id)).length, turnOn ? 5 : 0)
  }
  console.log('PASS SEC-7, VIS-7 · A single switch fills empty and partial groups and clears full groups')

  const renderText = (component, props) => renderToStaticMarkup(createElement(component, props))
    .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replaceAll('&lt;', '<').trim()
  const run = (scenarios, scope = 'all') => simulate({ scenarios, scope, speed: 1, policies: [] }).series

  // REQ: VIS-10. Ukraine's starting estimates stay fixed while the dated figures
  // track the selected quarter's simulated pay and output indexes.
  const c = COUNTRY_BY_CODE.UKR
  const off = run([]).UKR
  const defaults = SCENARIOS.filter(s => s.defaultOn).map(s => s.id)
  const current = run(defaults).UKR
  function figures(series, t) {
    const text = renderText(CountryFigures, { c, series, t })
    const row = series[t]
    const pay = '$' + Math.round(c.wage * 1000 * row.wage / 100).toLocaleString('en-US')
    const gdp = '$' + (c.gdp * row.gdp / 100).toFixed(2) + 'B'
    assert.match(text, /annual pay/i)
    assert.match(text, /real GDP/i)
    assert.ok(text.includes(t === 0 ? '2026 Q1' : '2029 Q4'), text)
    assert.ok(text.includes(pay), `Expected annual pay of ${pay} in ${text}`)
    assert.ok(text.includes(gdp), `Expected real GDP of ${gdp} in ${text}`)
    return text
  }
  assert.equal(figures(current, 0), figures(off, 0))
  assert.notEqual(figures(current, 15), figures(off, 15))
  console.log('PASS VIS-10 · Ukraine starts at the same levels and shows updated annual pay and GDP in 2029 Q4')

  // REQ: TIME-3. Verify both local adoption and a foreign-only shock using
  // the viewed country's actual fourth-quarter-ahead snapshot.
  const jobs = row => row.E.reduce((sum, n) => sum + n, 0)
  const india = run(digital, 'GBR').IND
  assert.ok(india[4].A.every(value => value === 0))
  for (const series of [run(digital).USA, india]) {
    const text = renderText(OpeningProjection, { series, onJump() {} })
    const row = series[4]
    const delta = jobs(row) - jobs(series[0])
    const people = fmtPeople(Math.abs(delta))
    const net = people === '0' ? '0' : (delta > 0 ? '+' : '−') + people
    assert.match(text, /Preview 2027 Q1/)
    assert.ok(text.includes(net), `Expected a net change of ${net} jobs in ${text}`)
    const changes = text.match(/[+−]?\d+\.\d+%/g) ?? []
    for (const index of [row.gdp, row.wage]) {
      const expected = sign(index - 100, 1) + '%'
      assert.ok(changes.includes(expected), `Expected ${expected} in ${text}`)
    }
  }
  console.log('PASS TIME-3 · US and UK-to-India previews match 2027 Q1 job, GDP and pay changes')

  // REQ: TIME-4, NEWS-2, SHARE-1. Render the whole app with real URL decoding.
  const { default: App } = await vite.ssrLoadModule('/src/App.tsx')
  const { encodeRun } = await vite.ssrLoadModule('/src/model/share.ts')
  const { latest, reports } = await vite.ssrLoadModule('/src/model/news.ts')
  function page(search) {
    globalThis.location = new URL('https://example.test/' + search)
    globalThis.window = { location }
    try {
      return renderToStaticMarkup(createElement(App))
    } finally {
      delete globalThis.window
      delete globalThis.location
    }
  }
  // REQ: TIME-1, TIME-2, TIME-3, SHARE-1, VIS-11. The date, sharing summary
  // and scorecards always use the selected quarter. Only t=0 previews a later date.
  const calendar = t => `${2026 + Math.floor(t / 4)} Q${t % 4 + 1}`
  function checkView(markup, country, path, t, active = true) {
    const date = calendar(t)
    const slider = markup.match(/<input [^>]*aria-label="Simulation date"[^>]*>/)?.[0] ?? ''
    for (const attr of ['min="0"', 'max="59"', `value="${t}"`, `aria-valuetext="${date}"`]) {
      assert.ok(slider.includes(attr), `Expected ${attr} in ${slider}`)
    }
    assert.doesNotMatch(markup, /Try 2031|href="\?run=|Preview 2028 Q1|(?:since|vs) Q1 2027|Q1 2027 = 100|\bno[- ]AI\b/i)
    assert.match(markup, /aria-label="Share this run"/)
    assert.match(markup, />Copy link</)
    const summary = markup.match(/class="share-summary">(.+?)<\/div>/)?.[1].replace(/<[^>]*>/g, '') ?? ''
    const row = path[t]
    assert.ok(summary.includes(`${country.name} · ${date} · Unemployment ${row.u.toFixed(1)}% (${sign(row.du)} pts)`), summary)
    const figures = renderToStaticMarkup(createElement(CountryFigures, { c: country, series: path, t }))
    assert.ok(markup.includes(figures), `Expected ${country.name} estimates for ${date}`)
    // REQ: VIS-11. Keep comparison rows and the peak visible at the baseline too.
    assert.equal(figures.match(/class="difference\b/g)?.length, 4)
    assert.equal(figures.match(/Start · /g)?.length, 4)
    const peak = Math.max(...path.slice(0, t + 1).map(s => s.u))
    const when = path.findIndex(s => s.u === peak)
    assert.ok(figures.includes(`Peak so far · ${peak.toFixed(1)}% in ${calendar(when)}`))
    const impact = markup.match(/id="timeline-impact">(.+?)<\/div>/)?.[1] ?? ''
    if (!active) {
      assert.match(impact, /All sectors off/)
      assert.match(impact, /Enable 4 sectors/)
      assert.doesNotMatch(impact, /Preview |class="changes/)
      return
    }
    assert.ok(impact.includes(country.name))
    const expected = t === 0
      ? createElement(OpeningProjection, { series: path, onJump() {} })
      : createElement(Changes, { series: path, t })
    assert.ok(impact.includes(renderToStaticMarkup(expected)), `Incorrect timeline for ${date}: ${impact}`)
    if (t > 0) {
      assert.match(impact, /vs Q1 2026/)
      assert.doesNotMatch(impact, /Preview /)
    }
  }

  // REQ: VIS-12. Compare each chart with Ukraine's actual quarterly values.
  // Truncating the input at the selected date must not change the chart scale.
  function trends(path, t) {
    const markup = renderToStaticMarkup(createElement(CountryFigures, { c, series: path, t }))
    const charts = markup.match(/<svg\b[^>]*role="img"[^>]*>.*?<\/svg>/gs) ?? []
    assert.equal(charts.length, 8)
    const dates = [0, ...(t ? [t] : [])].map(i => `<span>${calendar(i)}</span>`).join('')
    assert.equal(markup.split(dates).length - 1, 8, 'Each chart labels its elapsed dates')
    const metrics = [
      ['Jobs', jobs, n => Math.round(n * 1e6).toLocaleString('en-US')],
      ['Real GDP', s => s.gdp, n => '$' + (c.gdp * n / 100).toFixed(2) + 'B'],
      ['Annual pay estimate', s => s.wage, n => '$' + Math.round(c.wage * 1000 * n / 100).toLocaleString('en-US')],
      ['Unemployment', s => s.u, n => n.toFixed(1) + '%'],
      ['Cuts from automation', s => s.lostAuto.reduce((a, b) => a + b, 0), fmtPeople],
      ['House prices', s => s.house - 100, n => sign(n, 1) + '%'],
      ['Labour share', s => s.laborShare, n => n.toFixed(1) + '%'],
      ['Social stress', s => s.stress, n => String(Math.round(n))],
    ]
    return metrics.map(([label, value, format]) => {
      const svg = charts.find(chart => chart.includes(label))
      const description = svg?.match(/aria-label="([^"]+)"/)?.[1] ?? ''
      const reading = i => calendar(i) + ' ' + format(value(path[i]))
      assert.equal(description, label + ', ' + reading(0) + (t ? ' to ' + reading(t) : ''))
      const line = svg.match(/<polyline\b[^>]*points="([^"]+)"/)?.[1]
      assert.ok(line, `Missing quarterly line for ${label}`)
      const points = line.trim().split(/\s+/).map(pair => pair.split(',').map(Number))
      assert.equal(points.length, t + 1, description)
      assert.ok(points.every((p, i) => p.length === 2 && p.every(Number.isFinite) && (!i || p[0] > points[i - 1][0])))
      if (t) assert.match(svg, /tabindex="0"/i)
      else assert.equal(svg.match(/<circle\b/g)?.length, 1)
      if (path === off) assert.ok(points.every(([, y]) => y === points[0][1]), description)
      // SVG y increases downward.
      assert.equal(Math.sign(points[0][1] - points.at(-1)[1]), Math.sign(value(path[t]) - value(path[0])), label)
      const values = path.slice(0, t + 1).map(value)
      const lowest = values.indexOf(Math.min(...values))
      const highest = values.indexOf(Math.max(...values))
      const span = values[highest] - values[lowest]
      if (span > 0) {
        const top = points[highest][1]
        const bottom = points[lowest][1]
        assert.ok(bottom > top, label)
        for (const [i, n] of values.entries()) {
          const expected = bottom - (n - values[lowest]) / span * (bottom - top)
          assert.ok(Math.abs(points[i][1] - expected) < 0.01, `${label} does not match ${reading(i)}`)
        }
      }
      return points
    })
  }
  trends(current, 0)
  trends(off, 15)
  const elapsed = trends(current, 15)
  assert.deepEqual(elapsed, trends(current.slice(0, 16), 15))
  const horizon = trends(current, 59)
  assert.equal(elapsed[0].at(-1)[0], horizon[0].at(-1)[0], 'Elapsed quarters fill the chart width')
  const employment = current.map(jobs)
  const trough = employment.indexOf(Math.min(...employment))
  assert.equal(horizon[0][trough][1], Math.max(...horizon[0].map(([, y]) => y)), 'Jobs reflect the quarterly trough')
  console.log('PASS VIS-12 · All eight trends show dated values, a single starting point and only elapsed quarters')

  // REQ: SEC-6. Fresh and invalid links use Current trajectory. A saved empty
  // selection remains empty, even after the opening quarter.
  const settings = { selected: 'USA', scenarios: defaults, policies: [], scope: 'all', speed: 1, metric: 'du' }
  const series = simulate({ ...settings, newsShift: latest.newsShift }).series.USA
  // REQ: X-6, MOD-16, MOD-17, DATA-7. Check the visitor's control and
  // sector breakdown against a saved expansion scenario.
  const expansion = { ...settings, orders: 'grow', t: 59, ...latest }
  const expanded = page(encodeRun(expansion))
  const end = simulate(expansion).series.USA.at(-1)
  assert.match(expanded, /<button[^>]*aria-pressed="true"[^>]*>Grow<\/button>/)
  assert.ok(expanded.includes(COUNTRY_BY_CODE.USA.employmentSource))
  assert.ok(expanded.includes('Work changes by sector') && expanded.includes('Departures left unfilled'))
  assert.ok(expanded.includes('Jobs on new products') && expanded.includes(end.productivity[0].toFixed(2) + '×'))
  assert.ok(expanded.includes(fmtPeople(end.unfilled.reduce((a, b) => a + b, 0))))
  console.log('PASS X-6, MOD-16/17, DATA-7 · saved orders, employment sources and staffing breakdown')
  const fresh = page('')
  const invalid = page('?run=invalid')
  // REQ: CTRL-1, G-4. Keep mobile navigation when opening a fresh or saved run.
  for (const markup of [fresh, invalid, expanded]) {
    const sidebar = markup.match(/<aside[^>]*id="controls"[^>]*>(.*?)<\/aside>/s)?.[1] ?? ''
    assert.doesNotMatch(sidebar, /Quick start|Current trajectory|Everything plausible|US shock, seen from Poland|Soft landing/)
    assert.match(sidebar, /Adoption speed<.*?href="#results">View results ↑<\/a>/s)
    assert.match(sidebar.split('<button')[1], /^[^>]*>Cautious</)
  }
  console.log('PASS CTRL-1 · Controls open with Adoption speed and retain the mobile link to results')
  // REQ: OUT-12, SHARE-1. Compare the selected scenario and the displayed
  // sales split against the country and quarter in each replayed run.
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumSignificantDigits: 3 })
  const sales = amount => amount < 1e-10 ? '$0' : amount < 1e-6 ? '&lt;$1K' : usd.format(amount * 1e9)
  const { marketShareFor } = await vite.ssrLoadModule('/src/model/market.ts')
  const { SRC } = await vite.ssrLoadModule('/src/model/sources.ts')
  for (const [recovery, label] of [['switch', 'Switch only'], ['moderate', 'Moderate'], ['strong', 'Strong']]) {
    const config = { ...expansion, selected: 'POL', recovery }
    const markup = page(encodeRun(config))
    const row = simulate(config).series.POL[config.t]
    assert.ok([row.newSales, row.divertedSales, row.additionalSales, row.newExports, row.newImports, row.newOrders].every(Number.isFinite))
    assert.match(markup, new RegExp(`<button[^>]*aria-pressed="true"[^>]*>${label}</button>`))
    const hint = markup.match(/id="recovery-hint">(.*?)<\/p>/)?.[1]
    assert.ok(hint?.includes(recovery === 'switch' ? 'no additional orders' : `${marketShareFor(recovery) * 100}% of regular pay`))
    assert.ok(hint.includes(`href="#src-${SRC.market.n}"`))
    assert.ok(markup.includes('New product sales · Poland'))
    for (const [name, value] of [
      ['Total delivered sales', row.newSales], ['Replacing existing purchases', row.divertedSales],
      ['Additional sales', row.additionalSales], ['Unmet demand', row.newOrders - row.newSales],
    ]) assert.ok(markup.includes(`<dt>${name}</dt><dd>${sales(value)}</dd>`), `${name} in ${recovery}`)
    assert.ok(markup.includes(`<b>${sales(row.newExports)}</b> in exports`))
    assert.ok(markup.includes(`imported <b>${sales(row.newImports)}</b>`))
  }
  const previous = new URLSearchParams(encodeRun(expansion))
  // REQ: OUT-13, OUT-14, OUT-15. Compare four generations of legacy links
  // with explicit switches and check the dashboard at a later quarter.
  function checkGrowth(markup, enabled) {
    const control = markup.match(/<button[^>]*aria-label="Productivity pay and startups"[^>]*>/)?.[0]
    assert.ok(control?.includes(`aria-checked="${enabled}"`), control)
  }
  function checkMarket(markup, enabled) {
    const control = markup.match(/<button[^>]*aria-label="Repeat customers and business growth"[^>]*>/)?.[0]
    assert.ok(control?.includes(`aria-checked="${enabled}"`), control)
    assert.equal(markup.includes('Extra purchases by income source'), enabled)
    assert.equal(markup.includes('Equipment funded by profits from extra sales'), enabled)
    assert.equal(markup.includes('Opening savings remaining'), !enabled)
  }
  function checkEnterprise(markup, enabled) {
    const control = markup.match(/<button[^>]*aria-label="Wages, new firms and exports"[^>]*>/)?.[0]
    assert.ok(control?.includes(`aria-checked="${enabled}"`), control)
    assert.equal(markup.includes('Regular pay and productivity bonuses'), enabled)
    assert.equal(markup.includes('Estimated startups including independent firms'), enabled)
    assert.ok(markup.match(/id="enterprise-hint">(.*?)<\/p>/)?.[1].includes(`href="#src-${SRC.enterprise.n}"`))
  }
  checkGrowth(expanded, true)
  checkMarket(expanded, true)
  checkEnterprise(expanded, true)
  const count = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
  const firms = n => n < 1e-10 ? '0' : n < 1 ? '&lt;1' : count.format(n)
  function checkPayAndEntry(markup, row) {
    assert.ok([row.hourlyPay, row.regularPay, row.independentFirms, row.independentInvestment,
      row.independentSales, row.independentExports].every(Number.isFinite))
    for (const [label, amount] of [
      ['Hourly rate · fixed sector mix', sign(row.hourlyPay - 100) + '%'],
      ['Annual pay before bonuses', sign(row.regularPay - 100) + '%'],
      ['Annual pay with bonuses', sign(row.wage - 100) + '%'],
      ['Total productivity pay per year', sales(row.productivityPay)],
      ['Startups still active', firms(row.activeFirms)],
      ['Of these, independently funded', firms(row.independentFirms)],
      ['Businesses started since Q1 2026', firms(row.startedFirms)],
      ['Startups closed since Q1 2026', firms(row.closedFirms)],
    ]) assert.ok(markup.includes(`<dt>${label}</dt><dd>${amount}</dd>`), label)
    assert.ok(markup.includes(`Startup investment orders ran at <b>${sales(row.startupInvestment)}</b> per year`))
    assert.ok(markup.includes(`The total includes <b>${sales(row.independentInvestment)}</b> in equipment orders`))
    assert.ok(markup.includes(`Independent firms delivered <b>${sales(row.independentSales)}</b> of the <b>${sales(row.startupSales)}</b>`))
    assert.ok(markup.includes(`Their sales include <b>${sales(row.independentExports)}</b> in exports`))
  }
  checkPayAndEntry(expanded, end)
  const owners = end.incomePurchases - end.workerPurchases - end.repeatPurchases - end.acquisitionPurchases
  for (const [label, amount] of [
    ['Regular pay · repeat customers', sales(end.repeatPurchases)],
    ['Regular pay · new customers', sales(end.acquisitionPurchases)],
    ['Extra worker earnings', sales(end.workerPurchases)],
    ['Additional owner income', sales(owners)],
    ['Orders for existing firms', sales(end.profitInvestment - end.startupProfitInvestment)],
    ['Orders for startups', sales(end.startupProfitInvestment)],
    ['Deliveries to existing firms', sales(end.deliveredProfitInvestment - end.deliveredStartupProfit)],
    ['Deliveries to startups', sales(end.deliveredStartupProfit)],
  ]) assert.ok(expanded.includes(`<dt>${label}</dt><dd>${amount}</dd>`), label)
  assert.ok(expanded.includes(`Buyers spent <b>${sales(end.incomePurchases)}</b> per year including imports`))
  assert.ok(expanded.includes(`Orders ran at <b>${sales(end.profitInvestment)}</b> per year`))
  assert.ok(expanded.includes(`Deliveries from earlier orders ran at <b>${sales(end.deliveredProfitInvestment)}</b> per year`))
  assert.ok(expanded.includes(`reinvested <b>${sales(end.reinvestment)}</b> from new product profits`))
  assert.ok(expanded.includes(`<b>${sales(end.startupProfitInvestment)}</b> in startup equipment orders`))
  assert.doesNotMatch(expanded, /NaN|Infinity/)
  // REQ: OUT-15, X-7. Only independent suppliers may enter with growth off.
  const exporters = { ...expansion, selected: 'POL', scope: 'USA', growth: false, market: true, enterprise: true }
  const foreign = page(encodeRun(exporters))
  const poland = simulate(exporters).series.POL
  const pol = poland[exporters.t]
  checkGrowth(foreign, false)
  checkMarket(foreign, true)
  checkEnterprise(foreign, true)
  checkView(foreign, COUNTRY_BY_CODE.POL, poland, exporters.t)
  checkPayAndEntry(foreign, pol)
  assert.ok(pol.A.every(a => a === 0) && pol.independentExports > 0)
  // Counts aggregate fractional firms by sector and by start date respectively.
  assert.ok(Math.abs(pol.activeFirms - pol.independentFirms) < 1e-8)
  assert.equal(pol.startupInvestment, pol.independentInvestment)
  assert.ok(foreign.includes('Only independently funded startups can enter.'))
  const withReserves = { ...expansion, market: false, enterprise: true }
  const mixedFunding = page(encodeRun(withReserves))
  checkMarket(mixedFunding, false)
  checkEnterprise(mixedFunding, true)
  checkPayAndEntry(mixedFunding, simulate(withReserves).series.USA[withReserves.t])
  const priorDefault = new URLSearchParams(encodeRun({ ...settings, t: 4 }))
  priorDefault.delete('enterprise')
  const earlier = page('?' + priorDefault)
  checkEnterprise(earlier, false)
  assert.ok(earlier.includes('wages, new firms and exports off') && earlier.includes('Restore original'))
  previous.delete('enterprise')
  const p3 = page('?' + previous)
  const p3Series = simulate({ ...expansion, enterprise: false }).series.USA
  checkGrowth(p3, true)
  checkMarket(p3, true)
  checkEnterprise(p3, false)
  assert.ok(p3.includes('Productivity pay and estimated startups'))
  checkView(p3, COUNTRY_BY_CODE.USA, p3Series, expansion.t)
  console.log('PASS OUT-15 · Pay, independent firms, first exports without local adoption and previous wage rules')
  previous.delete('market')
  const p2 = page('?' + previous)
  const p2Series = simulate({ ...expansion, market: false, enterprise: false }).series.USA
  const saved = p2Series[expansion.t]
  const local = saved.additionalSales - saved.newExports + saved.newImports
  checkGrowth(p2, true)
  checkMarket(p2, false)
  checkEnterprise(p2, false)
  assert.ok(p2.includes('Productivity pay and estimated startups'))
  assert.match(p2, /id="recovery-hint">[^<]*Household savings start at/)
  checkView(p2, COUNTRY_BY_CODE.USA, p2Series, expansion.t)
  for (const [label, amount] of [
    ['Paid from recurring income', saved.incomePurchases],
    ['Paid from opening savings', local - saved.incomePurchases],
    ['Opening savings remaining', saved.householdBalance],
  ]) assert.ok(p2.includes(`<dt>${label}</dt><dd>${sales(amount)}</dd>`), label)
  assert.ok(p2.includes(`<b>${sales(saved.workerPurchases)}</b> from extra worker earnings`))
  console.log('PASS OUT-14 · Earnings, dedicated equipment, independent switches and saved reserve-funded runs')
  previous.delete('growth')
  for (const recovery of ['moderate', 'switch']) {
    if (recovery === 'switch') previous.delete('recovery')
    const old = page('?' + previous)
    checkGrowth(old, false)
    checkMarket(old, false)
    checkEnterprise(old, false)
    assert.ok(old.includes('Productivity pay and startups are off for this run.'))
    assert.ok(old.includes('Restore original'))
    const config = { ...expansion, recovery, growth: false, market: false, enterprise: false }
    const path = simulate(config).series.USA
    checkView(old, COUNTRY_BY_CODE.USA, path, expansion.t)
    checkView(page(encodeRun(config)), COUNTRY_BY_CODE.USA, path, expansion.t)
  }
  console.log('PASS OUT-13 · Growth, funding and startup estimates replay with earlier saved runs')
  assert.match(page('?' + previous), /<button[^>]*aria-pressed="true"[^>]*>Switch only<\/button>/)
  console.log('PASS OUT-12 · Replayed recovery and sales, including exports, imports and unmet demand')
  assert.match(invalid, /role="status"[^>]*>[^<]*link/i)
  for (const markup of [fresh, invalid]) {
    checkGrowth(markup, true)
    checkMarket(markup, true)
    checkEnterprise(markup, true)
    assert.match(markup, /<button[^>]*aria-pressed="true"[^>]*>Aggressive</)
    assert.match(markup, /<button[^>]*aria-pressed="true"[^>]*>Moderate<\/button>/)
    assert.match(markup, /4 of 15 active worldwide/)
    checkView(markup, COUNTRY_BY_CODE.USA, series, 4)
  }
  assert.match(fresh, /2026 results are simulated/)
  assert.match(fresh, /holds automation at its Q1 2026 level/)
  assert.notEqual(jobs(series[1]), jobs(series[0]))
  for (const t of [0, 1, 3, 5, 59]) {
    checkView(page(encodeRun({ ...settings, t })), COUNTRY_BY_CODE.USA, series, t)
  }
  const legacy = encodeRun({ ...settings, t: 0 }).replace('?run=2', '?run=1')
  checkView(page(legacy), COUNTRY_BY_CODE.USA, series, 4)
  console.log('PASS TIME-1…3, VIS-11, SHARE-1 · Timeline, sharing and figures agree from Q1 2026 to Q4 2040')
  const noSectors = run([]).USA
  for (const t of [0, 4, 15]) {
    const savedOff = page(encodeRun({ ...settings, scenarios: [], t }))
    checkView(savedOff, COUNTRY_BY_CODE.USA, noSectors, t, false)
    assert.match(savedOff, /0 of 15 active worldwide/)
  }
  console.log('PASS SEC-6 · Current trajectory opens in Q1 2027 and shared all-off runs stay off')

  const log = fresh.slice(fresh.indexOf('id="news-title"'))
  assert.ok(fresh.indexOf('id="news-title"') > fresh.indexOf('id="sources"'))
  assert.equal(log.match(/class="story"/g)?.length ?? 0, reports.length)
  assert.doesNotMatch(log, /<button|role="switch"/)
  assert.doesNotMatch(fresh, /Apply news to projections/)
  const ukraine = { ...settings, selected: 'UKR', t: 15 }
  for (const saved of [null, latest, { newsDate: '2025-01-01', newsShift: { sw: -2 } }, { newsDate: '2025-01-01', newsShift: {} }]) {
    const markup = page(encodeRun({ ...ukraine, ...saved }))
    const path = simulate({ ...ukraine, newsShift: (saved ?? latest).newsShift }).series.UKR
    checkView(markup, c, path, ukraine.t)
    assert.equal(markup.includes('uses saved timing'), saved !== null && saved !== latest)
  }
  console.log('PASS TIME-4, NEWS-2 · Live Ukraine results use automatic news or saved shifts, with a read-only log at the bottom')

  // REQ: CTRL-2, MOD-8, MOD-1. Compare actual quarterly crossings, including calendar-year readiness delays.
  const paths = [0.6, 1, 1.5].map(speed =>
    simulate({ scenarios: ['sw'], policies: [], scope: 'all', speed }).series)
  const half = series => series.findIndex(row => row.A[SECTOR_INDEX.sw] >= 0.30)
  assert.deepEqual(paths.map(path => half(path.USA)), [18, 11, 7])
  assert.deepEqual(paths.map(path => half(path.POL)), [24, 15, 10])
  for (const path of paths) {
    const saved = path.USA.at(-1).A[SECTOR_INDEX.sw]
    assert.ok(saved <= 0.60 && Math.abs(10 * (1 - saved) - 4) < 0.001)
  }
  console.log('PASS CTRL-2, MOD-8 · Faster adoption preserves the 2.5× software productivity ceiling')
} finally {
  await vite.close()
}
