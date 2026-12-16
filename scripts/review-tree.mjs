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
  assert.match(start.text, /ISIC J62–63 [^%]+% of GDP · 3.0% of jobs 524,340 jobs Unchanged/)
  assert.doesNotMatch(start.text, /0\.0% jobs/)
  const later = cards(['sw'], 16)
  const software = Math.round(later.s.E[SECTOR_INDEX.sw] * 1e6)
  assert.ok(software > 0 && software < 524340)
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
  const fresh = page('')
  const invalid = page('?run=invalid')
  assert.match(invalid, /role="status"[^>]*>[^<]*link/i)
  for (const markup of [fresh, invalid]) {
    assert.match(markup, /<button[^>]*aria-pressed="true"[^>]*>Current trajectory<\/button>/)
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

  // REQ: CTRL-2, MOD-8. Compare actual quarterly crossings, including readiness.
  const paths = [0.6, 1, 1.5].map(speed =>
    simulate({ scenarios: ['sw'], policies: [], scope: 'all', speed }).series)
  const half = series => series.findIndex(row => row.A[SECTOR_INDEX.sw] >= 0.30)
  assert.deepEqual(paths.map(path => half(path.USA)), [11, 7, 5])
  assert.deepEqual(paths.map(path => half(path.POL)), [13, 8, 5])
  for (const path of paths) {
    const saved = path.USA.at(-1).A[SECTOR_INDEX.sw]
    assert.ok(saved <= 0.60 && Math.abs(10 * (1 - saved) - 4) < 0.001)
  }
  console.log('PASS CTRL-2, MOD-8 · Faster adoption preserves the 2.5× software productivity ceiling')
} finally {
  await vite.close()
}
