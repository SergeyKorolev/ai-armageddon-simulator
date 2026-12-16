// Run with Node 24. Resolve the model's extensionless TypeScript imports as Vite does.
import { registerHooks } from 'node:module'
import { extname } from 'node:path'

registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith('./') && !extname(specifier) ? specifier + '.ts' : specifier, context)
  },
})

const { simulate, quarterLabel, housingStep, DEFAULT_T, STEPS } = await import('../src/model/engine.ts')
const { COUNTRIES, COUNTRY_BY_CODE } = await import('../src/model/countries.ts')
const { SCENARIOS, POLICIES } = await import('../src/model/scenarios.ts')
const { SECTORS, SECTOR_INDEX } = await import('../src/model/sectors.ts')
const { initialLabour, layOff, hire } = await import('../src/model/labour.ts')
const { foreignDemand } = await import('../src/model/foreign.ts')
const { linksOf } = await import('../src/model/links.ts')
const { sw, constr, edu } = SECTOR_INDEX

const sum = values => values.reduce((a, b) => a + b, 0)
const people = millions => Math.round(millions * 1e6).toLocaleString('en-US')
const near = (a, b) => Math.abs(a - b) < 1e-8
function check(ok, description) {
  console.log(ok ? 'PASS' : 'FAIL', description)
  if (!ok) process.exitCode = 1
}

// REQ: MAP-5, SEC-6, CTRL-1, TIME-1, TIME-2, MOD-6, OUT-5
const current = SCENARIOS.filter(s => s.defaultOn).map(s => s.id)
const all = SCENARIOS.map(s => s.id)
const run = (scenarios, scope = 'all', policies = []) => simulate({ scenarios, policies, speed: 1, scope })
const baseline = run([])
const shock = run(current, 'USA')
const china = run(current, 'CHN')
const presets = {
  'All off': baseline,
  'Current trajectory': run(current),
  'US shock, seen from Poland': shock,
  'China only': china,
  'Everything plausible': run(all),
  'Soft landing': run(all, 'all', POLICIES.map(p => p.id)),
}

const indices = ['gdp', 'cons', 'income', 'house', 'wage', 'exportsI', 'itI', 'bpoI', 'remitI']
function atBaseline(c, s, t) {
  const employed = c.labor * (1 - c.unemp / 100)
  return indices.every(k => near(s[k], 100)) && near(s.u, c.unemp) && near(s.unemployed, c.labor - employed) &&
    near(s.deficit, 3) && near(s.debt, c.govDebt + t * 3 / 4) && near(s.laborShare, 55) &&
    [s.du, s.stress, s.credit, s.aiPay, s.aiRent, s.swToConstruction, s.swConstructionLayoffs].every(v => v === 0) &&
    SECTORS.every(({ id }, i) => near(s.E[i], employed * c.shares[id]) && s.W[i] === 1 &&
      s.A[i] === 0 && s.lostAuto[i] === 0 && s.lostDemand[i] === 0 && s.hired[i] === 0)
}
check(new Set(COUNTRIES.map(c => c.code)).size === 45, 'MAP-5 · 45 distinct economies')
check(COUNTRIES.every(c => baseline.series[c.code].every((s, t) => atBaseline(c, s, t))),
  'All off preserves starting indices and jobs, accruing debt after Q1')

// REQ: G-2, OUT-5. A first-displacement group only grows. Each destination
// must fit within its actual headcount, including people still seeking work.
function validFlows(s, flows, previous) {
  return flows.every((row, i) => row.every(v => Number.isFinite(v) && v >= 0) &&
    sum(row) >= (previous ? sum(previous[i]) : 0) - 1e-8 &&
    sum(row) <= s.lostAuto[i] + s.lostDemand[i] + 1e-8) &&
    [...s.E, s.unemployed].every((n, i) => sum(flows.map(row => row[i])) <= n + 1e-8) &&
    near(s.swToConstruction - s.swConstructionLayoffs, flows[sw][constr])
}

// REQ: MOD-7. Check the observed receipts independently of the allocator.
// US bills use the 20:5 split, Chinese bills 75:5, all others 75:20:5.
function paymentsBalance(series, t) {
  const paid = sum(COUNTRIES.map(c => series[c.code][t - 1].aiPay))
  const fromUS = series.USA[t - 1].aiPay
  const fromChina = series.CHN[t - 1].aiPay
  const rest = paid - fromUS - fromChina
  const otherSuppliers = 5 * (fromUS / 25 + fromChina / 80 + rest / 100)
  return near(series.USA[t].aiRent, 75 * (fromChina / 80 + rest / 100)) &&
    near(series.CHN[t].aiRent, 20 * (fromUS / 25 + rest / 100)) &&
    near(sum(COUNTRIES.map(c => series[c.code][t].aiRent)) + otherSuppliers, paid)
}

// REQ: OUT-1, OUT-2, MOD-6
const avgPay = s => sum(s.E.map((e, i) => e * s.W[i] * SECTORS[i].wage)) / sum(s.E)
for (const [name, { series, flowsAt }] of Object.entries(presets)) {
  const rows = COUNTRIES.flatMap(c => series[c.code].map((s, t) => ({ c, s, t })))
  const starting = rows.filter(({ c, t, s }) => t === 0 && !atBaseline(c, s, t))
  const drift = rows.filter(({ c, s }) => !near(sum(s.E) + s.unemployed, c.labor) ||
    s.E.some((e, i) => !near(e, series[c.code][0].E[i] - s.lostAuto[i] - s.lostDemand[i] + s.hired[i])))
  const invalid = rows.filter(({ c, s, t }) => !validFlows(s, flowsAt[c.code][t], flowsAt[c.code][t - 1]))
  check(STEPS === 60 && COUNTRIES.every(c => series[c.code].length === STEPS) &&
    quarterLabel(0) === '2026 Q1' && quarterLabel(DEFAULT_T) === '2027 Q1' &&
    quarterLabel(STEPS - 1) === '2040 Q4', `${name} · TIME-2 · 60 quarters from 2026 Q1 to 2040 Q4, opening at 2027 Q1`)
  check(!starting.length, `${name} · TIME-1 · ${starting.length} countries already affected in 2026 Q1`)
  check(!drift.length, `${name} · MOD-6 · ${drift.length} of ${rows.length} quarterly results have a labour force mismatch`)
  check(!invalid.length, `${name} · OUT-5 · ${invalid.length} of ${rows.length} quarterly results have invalid worker counts`)
  check(rows.every(({ c, s }) => near(s.wage, 100 * avgPay(s) / avgPay(series[c.code][0]))),
    `${name} · OUT-1 · pay tracks the wage bill per employee`)
  check(series.USA.every((_, t) => !t || paymentsBalance(series, t)),
    `${name} · MOD-7 · foreign AI payments balance with next-quarter receipts`)
}

// REQ: OUT-5, G-2. Half the job seekers were unemployed before the shock.
const workers = initialLabour(SECTORS.map((_, i) => i === sw ? 10 : 0), 2)
layOff(workers, sw, 2)
hire(workers, constr, 2)
check(workers.flows[sw][constr] === 1 && workers.flows[sw].at(-1) === 1 && sum(workers.flows.flat()) === 2,
  'OUT-5 · initial unemployment is excluded from displaced workers')
layOff(workers, constr, 2)
check(workers.flows[sw].at(-1) === 2 && workers.flows[constr].at(-1) === 1 && sum(workers.flows.flat()) === 3 &&
  workers.swToConstruction === 1 && workers.swConstructionLayoffs === 1,
  'OUT-5 · repeat layoffs return workers to job search under their first sector')
check(hire(workers, edu, 100) === 4 && workers.unemployed === 0 && workers.flows[sw][edu] === 2 &&
  workers.flows[constr][edu] === 1, 'MOD-6 · excess vacancies cannot overdraw the jobless pool')

// REQ: G-2, OUT-5. A group's current size cannot exceed all layoffs, even with repeat layoffs.
const trajectory = presets['Current trajectory']
const us = trajectory.series.USA
const last = us.at(-1)
const cuts = sum(last.lostAuto) + sum(last.lostDemand)
const shown = sum(trajectory.flowsAt.USA.at(-1).flat().map(x => Math.max(0, x)))
console.log(`US · Current trajectory · ${people(sum(us[0].lostAuto))} automation cuts in 2026 Q1`)
console.log(`US · 2040 Q4 · ${people(sum(last.E) + last.unemployed)} employed or seeking work`)
check(shown <= cuts + 1e-8, `US · OUT-5 · ${people(shown)} people in flows vs ${people(cuts)} cumulative cuts`)
check(last.swToConstruction > last.swConstructionLayoffs && last.swConstructionLayoffs > 0,
  'US · G-2 · software workers enter construction and some subsequently lose those jobs')

// REQ: MOD-6. Fixed inputs isolate the housing calibration from any forecast.
let house = 1
for (let t = 0; t < 40; t++) house = housingStep(house, 0.90, 0.05, 0.72, 0.03).price
check(Math.abs(house - 0.70) <= 0.03,
  `MOD-6 · housing calibration, spending −10% and unemployment +5 points for 40 quarters · ${((house - 1) * 100).toFixed(1)}%`)

// REQ: MOD-7, X-1, X-4
for (const [scope, { series }] of [['USA', shock], ['CHN', china]]) {
  check(series[scope].some(s => s.aiPay > 0) &&
    series[scope].every(s => near(s.itI, 100) && near(s.bpoI, 100) && s.aiRent === 0) &&
    COUNTRIES.every(c => c.code === scope || series[c.code].every(s => s.aiPay === 0 && s.A.every(a => a === 0))),
    `${scope} only · X-1 · no domestic spillover into foreign orders or export receipts`)
}

// REQ: X-1, X-2, X-3. Change only the home economy, including in the
// GDP-weighted remainder used to estimate unnamed foreign partners.
check(COUNTRIES.every(home => {
  const records = value => Object.fromEntries(COUNTRIES.map(c => [c.code, value(c === home)]))
  const adoption = records(local => [SECTORS.map(() => local ? 1 : 0)])
  const demand = records(local => local ? 0 : 1)
  const { itI, bpoI, exportsI, remitI } = foreignDemand(home, 0, adoption, demand, demand)
  return [itI, bpoI, exportsI, remitI].every(v => near(v, 1))
}), 'X-1…X-3 · all 45 economies exclude themselves from foreign demand and remittances')
const lowPay = s => sum(SECTORS.map((sec, i) => sec.lowSkill ? s.E[i] * s.W[i] : 0))
const usa = shock.series.USA
check(shock.series.MEX.every((s, t) => !t || near(s.remitI,
  100 * (1 + COUNTRY_BY_CODE.MEX.remitFrom.USA * (lowPay(usa[t - 1]) / lowPay(usa[0]) - 1)))),
  'X-3 · Mexican remittances track US low-skill earnings one quarter later')

// REQ: MAP-3, OUT-6
check(COUNTRIES.every(c => linksOf(c.code).every(({ code, w }, i, links) =>
  code !== c.code && w > 0 && (!i || links[i - 1].w >= w))),
  'MAP-3 · only positive foreign links, ordered by strength')
check(linksOf('MEX').map(link => link.code).sort().join() === 'CAN,CHN,KOR,USA',
  'OUT-6 · Mexico has exactly four linked economies')

// REQ: G-3, X-1, X-4, OUT-4
for (const code of ['POL', 'UKR', 'IND', 'PHL']) {
  const s = shock.series[code].at(-1)
  const b = baseline.series[code].at(-1)
  check(shock.series[code].every(q => q.A.every(a => a === 0)) && s.itI < b.itI && s.bpoI < b.bpoI &&
    s.E[SECTOR_INDEX.sw] < b.E[SECTOR_INDEX.sw] && s.gdp < b.gdp,
    `${code} · US shock lowers foreign orders, software employment and GDP with zero local adoption`)
}
const events = shock.events.filter(e => e.code === 'POL' && e.title.startsWith('Outsourced IT orders'))
for (const event of events) console.log(`Poland · ${quarterLabel(event.t)} · ${event.text}`)
check(events.length > 0 && events.every(e => e.text.includes('United States') && !e.text.includes('Germany')),
  'OUT-4 · Polish IT events identify the US as the only named client automating')

// REQ: NEWS-2. News changes only the timing of selected waves in scope.
const { timingFrom } = await import('../src/model/timing.ts')
const reports = (sector, direction, n) => Array.from({ length: n }, () => ({ sector, direction }))
const shifts = timingFrom([
  ...reports('sw', 1, 4), ...reports('sw', -1, 1),
  ...reports('media', -1, 5), ...reports('bpo', 1, 1), ...reports('bpo', -1, 1),
  ...reports('unknown', 1, 1), ...reports('admin', 3, 1),
])
check(shifts.sw === 2 && shifts.media === -2 && Object.keys(shifts).length === 2, 'News cancels opposing reports, caps each sector and ignores invalid matches')
const faster = simulate({ ...shock.config, newsShift: shifts })
const slower = simulate({ ...shock.config, newsShift: { sw: -2 } })
const tNews = 16
check(faster.series.USA[tNews].A[sw] > usa[tNews].A[sw] && slower.series.USA[tNews].A[sw] < usa[tNews].A[sw],
  'Use and withdrawal move the adoption curve in opposite directions')
check(faster.series.USA.every((s, t) => s.A.every((a, i) => i === sw || a === usa[t].A[i])) &&
  faster.series.POL.every(s => s.A.every(a => a === 0)) && faster.series.USA[0].A[sw] === 0,
  'News preserves untouched sectors, adoption scope and the opening observation')
check(faster.series.POL[tNews].itI < shock.series.POL[tNews].itI &&
  faster.series.POL[tNews].gdp !== shock.series.POL[tNews].gdp,
  'A US-only timing adjustment changes foreign orders and downstream GDP in Poland')
check(JSON.stringify(run(current, 'USA').series.POL) === JSON.stringify(shock.series.POL),
  'Removing news reproduces all 60 quarters')

// REQ: X-1, X-4. Exercise every adoption origin independently.
const pairCoverage = COUNTRIES.every(({ code: origin }) => {
  const { series } = run(current, origin)
  const domestic = series[origin].at(-1)
  if (!(domestic.A[sw] > 0) || !near(domestic.itI, 100)) return false
  return COUNTRIES.every(({ code: viewed, itClients }) => {
    if (origin === viewed) return true
    const path = series[viewed]
    const named = itClients[origin]
    return path.every(s => s.A.every(a => a === 0) && Number.isFinite(s.gdp) && Number.isFinite(s.itI)) &&
      (!named || near(path.at(-1).itI, 100 * (1 - 1.2 * named * domestic.A[sw])))
  })
})
check(pairCoverage, 'All 45 single-country runs preserve zero local adoption abroad and respect named foreign weights')
