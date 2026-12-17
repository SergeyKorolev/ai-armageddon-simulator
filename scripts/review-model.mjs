// Run with Node 24. Resolve the model's extensionless TypeScript imports as Vite does.
import { registerHooks } from 'node:module'
import { extname } from 'node:path'

registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith('./') && !extname(specifier) ? specifier + '.ts' : specifier, context)
  },
})

const { simulate, quarterLabel, housingStep, DEFAULT_T, STEPS, WAGE_FLOOR } = await import('../src/model/engine.ts')
const { COUNTRIES, COUNTRY_BY_CODE, relativeWage, sectorGdpShares } = await import('../src/model/countries.ts')
const { SCENARIOS, POLICIES } = await import('../src/model/scenarios.ts')
const { SECTORS, SECTOR_INDEX } = await import('../src/model/sectors.ts')
const { WORK, staffing, separations, newBusiness } = await import('../src/model/work.ts')
const { GROWTH, earnedBudget, failureRate, formation, initialFirms, installFirms } = await import('../src/model/growth.ts')
const { MARKET, customerOrders, businessOrders } = await import('../src/model/market.ts')
const { ENTERPRISE, supportedRate, eligibleEarnings, independentOrders, nextService } = await import('../src/model/enterprise.ts')
const { initialLabour, layOff, hire, leaveUnfilled } = await import('../src/model/labour.ts')
const { foreignDemand, orderChange } = await import('../src/model/foreign.ts')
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

const indices = ['gdp', 'cons', 'income', 'house', 'wage', 'regularPay', 'hourlyPay', 'exportsI', 'itI', 'bpoI', 'remitI']
function atBaseline(c, s) {
  const employed = c.labor * (1 - c.unemp / 100)
  return indices.every(k => near(s[k], 100)) && near(s.u, c.unemp) && near(s.unemployed, c.labor - employed) &&
    near(s.deficit, 3) && near(s.debt, c.govDebt) && near(s.laborShare, 55) &&
    [s.du, s.stress, s.credit, s.aiPay, s.aiRent, s.swToConstruction, s.swConstructionLayoffs].every(v => v === 0) &&
    SECTORS.every(({ id }, i) => near(s.E[i], employed * c.shares[id]) && s.W[i] === 1 &&
      s.A[i] === 0 && s.lostAuto[i] === 0 && s.lostDemand[i] === 0 && s.hired[i] === 0)
}
check(new Set(COUNTRIES.map(c => c.code)).size === 45, 'MAP-5 · 45 distinct economies')
check(COUNTRIES.every(c => baseline.series[c.code].every(s => atBaseline(c, s))),
  'All off preserves starting indices, jobs and the starting debt ratio (MOD-12)')

// REQ: G-2, OUT-5. A first-displacement group only grows. Each destination
// must fit within its actual headcount, including people still seeking work.
function validFlows(s, flows, previous) {
  return flows.every((row, i) => row.every(v => Number.isFinite(v) && v >= 0) &&
    sum(row) >= (previous ? sum(previous[i]) : 0) - 1e-8 &&
    sum(row) <= s.lostAuto[i] + s.lostDemand[i] + 1e-8) &&
    [...s.E, s.unemployed].every((n, i) => sum(flows.map(row => row[i])) <= n + 1e-8) &&
    near(s.swToConstruction - s.swConstructionLayoffs - s.swConstructionQuits, flows[sw][constr])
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

// REQ: OUT-1, OUT-2, MOD-20, MOD-25. Freeze employment and sector mix
// for hourly rates. Use actual hours and workers for annual earnings.
function payBalances(c, start, s) {
  const weights = SECTORS.map(sec => relativeWage(sec, c))
  const rate = start.wages / sum(start.E.map((e, i) => e * weights[i]))
  const fixedMix = rate * sum(start.E.map((e, i) => e * s.W[i] * weights[i]))
  const hourlyBill = rate * sum(s.E.map((e, i) => e * s.hours[i] * s.W[i] * weights[i]))
  const bill = hourlyBill + s.productivityPay
  const index = 100 / sum(s.E) / (start.wages / sum(start.E))
  return near(s.wages, bill) && near(s.wage, bill * index) &&
    near(s.regularPay, hourlyBill * index) && near(s.hourlyPay, 100 * fixedMix / start.wages) &&
    near(s.capital, s.gdpBn - s.passedOn - bill)
}
for (const [name, { series, flowsAt }] of Object.entries(presets)) {
  const rows = COUNTRIES.flatMap(c => series[c.code].map((s, t) => ({ c, s, t })))
  const starting = rows.filter(({ c, t, s }) => t === 0 && !atBaseline(c, s))
  const drift = rows.filter(({ c, s }) => !near(sum(s.E) + s.unemployed, c.labor) ||
    s.E.some((e, i) => !near(e, series[c.code][0].E[i] - s.lostAuto[i] - s.lostDemand[i] - s.unfilled[i] + s.hired[i])))
  const invalid = rows.filter(({ c, s, t }) => !validFlows(s, flowsAt[c.code][t], flowsAt[c.code][t - 1]))
  check(STEPS === 60 && COUNTRIES.every(c => series[c.code].length === STEPS) &&
    quarterLabel(0) === '2026 Q1' && quarterLabel(DEFAULT_T) === '2027 Q1' &&
    quarterLabel(STEPS - 1) === '2040 Q4', `${name} · TIME-2 · 60 quarters from 2026 Q1 to 2040 Q4, opening at 2027 Q1`)
  check(!starting.length, `${name} · TIME-1 · ${starting.length} countries already affected in 2026 Q1`)
  check(!drift.length, `${name} · MOD-6 · ${drift.length} of ${rows.length} quarterly results have a labour force mismatch`)
  check(!invalid.length, `${name} · OUT-5 · ${invalid.length} of ${rows.length} quarterly results have invalid worker counts`)
  check(rows.every(({ c, s }) => payBalances(c, series[c.code][0], s)),
    `${name} · MOD-25 · hourly rates, regular pay, bonuses and residual owner earnings reconcile`)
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
const lowPay = s => sum(SECTORS.map((sec, i) => sec.lowSkill ? s.E[i] * s.hours[i] * s.W[i] : 0))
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
    !near(s.E[SECTOR_INDEX.sw], b.E[SECTOR_INDEX.sw]) && !near(s.gdp, b.gdp),
    `${code} · US shock changes foreign orders, software employment and GDP with zero local adoption`)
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
      (!named || near(path.at(-1).itI, 100 * (1 + named * orderChange('sw', domestic.A[sw]))))
  })
})
check(pairCoverage, 'All 45 single-country runs preserve zero local adoption abroad and respect named foreign weights')

// REQ: MOD-9. Income adds up to output, and automation can raise output.
{
  const cur = presets['Current trajectory'].series
  const gap = COUNTRIES.flatMap(c => cur[c.code].map(s => Math.abs(s.wages + s.capital + s.passedOn - s.gdpBn) / c.gdp)).reduce((a, b) => Math.max(a, b), 0)
  check(gap < 1e-9, 'MOD-9 · wages, capital income and savings passed to households add up to GDP')
  check(COUNTRIES.every(c => cur[c.code].every(s => s.newSales <= Math.min(s.newCapacity, s.newOrders) + 1e-8 &&
    s.newJobs.every((jobs, i) => jobs >= 0 && jobs <= s.E[i]) &&
    near(s.passedOn, 0.4 * Math.max(0, s.avoidedPay - s.aiCost)))),
    'MOD-16/17 · new sales fit funded capacity and orders, distributions use realised net savings')
}
// REQ: MOD-10. Pay is sticky downward in every preset.
check(Object.values(presets).every(({ series }) => COUNTRIES.every(c => series[c.code].every(s => s.W.every(w => w >= WAGE_FLOOR - 1e-12)))),
  `MOD-10 · no sector wage index falls below ${WAGE_FLOOR}`)
// REQ: DATA-4, DATA-7, QA-1. Compare actual vintages in the stress report.
check(COUNTRIES.every(c => c.employmentSource && near(sum(Object.values(c.shares)), 1) &&
  SECTORS.every(({id}) => c.shares[id] > 0)), 'DATA-7 · employment sources and positive, exhaustive shares in every country')
// REQ: DATA-5. Sector shares plus the resource block make up all of GDP.
check(COUNTRIES.every(c => near(sum(sectorGdpShares(c)) + c.resources, 1)), 'DATA-5 · sector and resource shares sum to 100% of GDP in every economy')
// REQ: MOD-15. Check the distribution rules independently of the sign of GDP.
{
  const uses = Object.fromEntries(['hoard', 'invest', 'share'].map(profits =>
    [profits, simulate({ scenarios: current, policies: [], speed: 1, scope: 'all', profits }).series]))
  const end = Object.fromEntries(Object.entries(uses).map(([k, series]) => [k, series.USA.at(-1)]))
  check(near(end.invest.gdp, presets['Current trajectory'].series.USA.at(-1).gdp), 'MOD-15 · Invested is the default')
  check(uses.hoard.USA.every(s => s.investment === 0 && s.productivityPay === 0 &&
      near(s.availableIncome, s.workerBudget + s.repeatBudget + s.acquisitionBudget) &&
      near(s.incomePurchases, s.workerPurchases + s.repeatPurchases + s.acquisitionPurchases)) &&
    uses.invest.USA.every(s => near(s.investment, 0.30 * Math.max(0, s.avoidedPay - s.aiCost))) &&
    uses.share.USA.every(s => near(s.investment, 0.15 * Math.max(0, s.avoidedPay - s.aiCost))),
    'MOD-15 · owners invest the selected fraction of realised retained savings')
  const balanced = Object.values(uses).every(series => COUNTRIES.every(c => series[c.code].every(s => Math.abs(s.wages + s.capital + s.passedOn - s.gdpBn) / c.gdp < 1e-9)))
  check(balanced, 'MOD-15 · income still adds up to GDP under every choice')
}

// REQ: MOD-16. Keep task, hour, headcount and separation units distinct.
const office = staffing(0.6, WORK)
check(near(office.hours, 0.91) && near(office.productivity, 1 / 0.55) &&
  near(office.staffPerUnit, 0.55 / 0.91) && near(staffing(0.6, { ...WORK, shorterHours: 1 }).staffPerUnit, 1),
  'MOD-16 · technical automation saves time after review, work sharing can preserve staffing')
const exit = separations(100, 80, WORK)
check(near(exit.unfilled, 1) && near(exit.layoffs, 5.7), 'MOD-16 · turnover precedes forced separations')
const turnover = initialLabour(SECTORS.map((_, i) => i === sw ? 10 : 0), 0)
leaveUnfilled(turnover, sw, 1)
check(near(sum(turnover.flows.flat()), 0) && turnover.unemployed === 1 && turnover.E[sw] === 9,
  'MOD-16 · a position left unfilled never starts a displacement record')
// REQ: MOD-21, MOD-24, MOD-26. Independent investment is in startup
// totals once. Remove overlaps with ordinary and profit-funded equipment.
const equipmentOrders = s => s.investment + s.expansionInvestment + s.startupInvestment -
  s.allocatedStartup + s.profitInvestment - s.startupProfitInvestment
const installed = (total, dedicated) => ((total - dedicated) * WORK.launchShare + dedicated) * WORK.salesPerCapital / 4
check(last.unfilled.some(v => v > 0) && last.hours[sw] < 1 && last.productivity[sw] > 1 &&
  us.every((s, t) => !t || s.deliveredInvestment <= equipmentOrders(us[t - 1]) + 1e-8),
  'MOD-16 · fewer replacements and shorter schedules reach the simulation, equipment requires prior orders')

// REQ: MOD-17. Independent bottlenecks and closure of a previously viable line.
const line = newBusiness(0, 40, 100, 0.55, WORK)
check(near(line.sales, 5) && near(newBusiness(0, 40, 2, 0.55, WORK).sales, 2) &&
  newBusiness(line.capacity, 0, 0, 0.55, WORK).sales === 0 &&
  newBusiness(line.capacity, 0, 100, 0.8, WORK).sales === 0 &&
  near(newBusiness(line.capacity, 0, 100, 0.55, WORK).capacity, 4.75),
  'MOD-17 · capacity depreciates and lines close without demand or a viable margin')
check(us.some(s => s.newSales > 0 && sum(s.newJobs) > 0) && us.every((s,t) => !t ||
  near(s.newCapacity, (us[t-1].newCapacity - s.retiredCapacity) * 0.95 +
    (us[t-1].deliveredInvestment - us[t-1].deliveredProfitInvestment - us[t-1].deliveredIndependent) / 8 +
    (us[t-1].deliveredProfitInvestment + us[t-1].deliveredIndependent) / 2)),
  'MOD-17 · new positions have buyers and installed capital from completed investment')
const p3 = { ...trajectory.config, enterprise: false }
for (const limit of [{launchShare: 0}, {customerShare: 0}, {hurdle: 1}]) {
  const x = simulate({...p3, policies: ['retrain']}, limit).series
  check(COUNTRIES.every(c => x[c.code].every(s => s.newSales === 0 && sum(s.newJobs) === 0)),
    'MOD-17 · training cannot bypass ' + Object.keys(limit)[0])
}

// REQ: MOD-18, MOD-19, QA-2. Test stock/flow conversions independently.
const { newMarkets, expansionOrders, incomeBudget, purchaseBudget } = await import('../src/model/recovery.ts')
check(incomeBudget(-2, 5, 0.1, 0.5) === 0 && incomeBudget(20, 0, 0.1, 0.5) === 0 &&
  incomeBudget(20, 50, 0.1, 0.5) === 9 && incomeBudget(20, 6, 0.1, 0.5) === 2,
  'MOD-18 · ordinary owner spending, cash headroom and positive incremental income bound new funds')
check(purchaseBudget(5, 1, 99, 10) === 21 && purchaseBudget(5, 1, 0, 1) === 0 &&
  purchaseBudget(100, 1, 15, 0.1) === 11 && purchaseBudget(0, 0, 10, 0.1) === 0,
  'MOD-18 · annualised purchases respect available cash, interest and draw limits')
const constrained = expansionOrders([2, 3], 1, 0.5, 0.25)
check(near(constrained[0], 1.6) && near(constrained[1], 2.4) &&
  sum(expansionOrders([2], 0, 0.5, 0.25)) === 0 && sum(expansionOrders([2], 1, 1, 0)) === 0,
  'MOD-19 · projected capacity gaps compete for a single equipment budget')
check(COUNTRIES.every((_, buyer) => {
  const market = newMarkets(COUNTRIES.map((_, i) => i === buyer ? 100 : 0), 0.15)
  const charged = market.settle(market.foreign.map(v => v / 2))
  return market.foreign[buyer] === 0 && near(sum(market.foreign), 15) && near(sum(market.domestic), 85) &&
    near(charged[buyer], 7.5) && near(sum(charged), 7.5)
}), 'MOD-19 · all 45 sources exclude domestic suppliers, with charges only for filled imports')

function balances(series) {
  return series.USA.every((_, t) => {
    const rows = COUNTRIES.map(c => series[c.code][t])
    return near(sum(rows.map(s => s.newExports)), sum(rows.map(s => s.newImports))) && rows.every((s, i) => {
      if (!t) return s.additionalSales === 0 && s.incomePurchases === 0 && s.expansionInvestment === 0
      const prev = series[COUNTRIES[i].code][t-1]
      const cash = 4 * (prev.householdBalance - s.householdBalance)
      const purchases = cash + s.incomePurchases
      // Reconstruct deliveries independently of the residual capital income.
      const resources = COUNTRIES[i].gdp * COUNTRIES[i].resources * s.exportsI / 100
      const reconstructed = s.ordinarySales + s.deliveredInvestment + resources + s.divertedSales +
        purchases + s.newExports - s.newImports + s.aiRent - s.aiPay
      return near(reconstructed, s.gdpBn) && near(purchases, s.additionalSales - s.newExports + s.newImports) &&
        s.incomePurchases <= prev.availableIncome + 1e-8 && purchases <= s.householdOrders + 1e-8 &&
        s.householdBalance >= 0 && s.businessBalance >= 0 && cash >= -1e-8 &&
        near(s.deliveredExpansion, 4 * (prev.businessBalance - s.businessBalance)) &&
        s.deliveredExpansion <= prev.expansionInvestment + 1e-8 &&
        s.deliveredInvestment <= equipmentOrders(prev) + 1e-8 &&
        near(s.newCapacity, (prev.newCapacity - s.retiredCapacity) * (1 - WORK.depreciation) +
          installed(prev.deliveredInvestment, prev.deliveredProfitInvestment + prev.deliveredIndependent)) &&
        near(s.divertedSales + s.additionalSales, s.newSales) && s.newSales <= Math.min(s.newCapacity,s.newOrders) + 1e-8
    })
  })
}
const strong = simulate({...trajectory.config, recovery:'strong'}).series
const p3Series = simulate(p3).series
const p2 = {...p3, market:false}
const p2Series = simulate(p2).series
check([baseline.series, shock.series, trajectory.series, strong, p2Series, p3Series].every(balances),
  'QA-2 · GDP reconciles to sales, equipment, stock withdrawals, income and trade every quarter')
const closed = simulate(p2, {hurdle:1}).series
check(COUNTRIES.every(({code})=>closed[code].every(s=>s.newSales===0 && s.expansionInvestment===0 &&
  s.householdBalance===closed[code][0].householdBalance && s.businessBalance===closed[code][0].businessBalance)),
  'MOD-18 · rejected products draw no savings or equipment finance')
const incomeOnly = simulate(p2,{householdReserve:0}).series.USA
check(incomeOnly.some(s=>s.incomePurchases > 0) && incomeOnly.every(s=>s.householdBalance === 0),
  'MOD-18 · income can fund purchases without any opening household reserves')
const p1India = simulate({...shock.config, growth:false, market:false, enterprise:false}).series.IND
check(p1India.some(s=>s.newExports>0) && p1India.every(s=>s.householdOrders===0 &&
  near(s.newSales,s.newExports) && s.investment===0 && s.newImports===0),
  'MOD-19 · P1 India can supply US buyers without domestic automation or household purchases')
const india = simulate({...shock.config, market:false, enterprise:false}).series.IND
const firstExport = india.findIndex(s => s.newExports > 0)
check(firstExport > 0 && india[firstExport].extraPayroll > 0 && india[firstExport].workerBudget > 0 &&
  india[firstExport + 1]?.householdOrders > 0 && india.some(s => s.workerPurchases > 0 && s.newImports > 0) &&
  india.every((s,t) => s.A.every(a => a === 0) && s.productivityPay === 0 && s.investment === 0 &&
    near(s.householdBalance, india[0].householdBalance) && near(s.incomePurchases, s.workerPurchases) &&
    near(s.householdOrders, t ? india[t-1].workerBudget : 0)),
  'MOD-22 · P2 India spends export payroll one quarter later without adopting AI or drawing household reserves')
const paused = simulate(p2,{spendingStop:36}).series
check(COUNTRIES.every(({code})=>paused[code].slice(36).every(s=>s.additionalSales===0 &&
  s.householdBalance===paused[code][35].householdBalance)),
  'QA-2 · ending additional orders stops household withdrawals immediately')
const switchOnly = simulate({...p3,recovery:'switch'}).series
check(COUNTRIES.every(({code})=>switchOnly[code].every(s=>s.incomePurchases===0 &&
  s.additionalSales===0 && s.expansionInvestment===0 && s.newSales===s.divertedSales)),
  'MOD-18 · Switch only keeps the P0 financing and substitution rules')

// REQ: MOD-20…22, QA-3. Small numerical cases isolate the financing rules.
check(near(earnedBudget(4, 6, 1, 1), 3.5) && near(earnedBudget(4, 6, 0.2, 1), 2) &&
  near(earnedBudget(4, 6, 0.2, 0.1), 1) && earnedBudget(0, 0, 1, 1) === 0,
  'MOD-22 · earned bids cannot spend the 65% already counted in ordinary demand')
const entry = formation([1, 3], 8, 10, 100, 0.5, GROWTH)
check(near(entry.reinvestment, 3.5) && near(entry.investment, 5.5) &&
  near(entry.orders[0], 1.375) && near(sum(entry.orders), entry.investment) &&
  near(formation([1], 100, 100, 100, 0.5, GROWTH).investment, 2) &&
  near(formation([1], 100, 100, 1, 0.5, GROWTH).investment, 1) &&
  formation([0], 100, 100, 100, 0.5, GROWTH).investment === 0 &&
  formation([1], 0, -1, 10, 0.5, GROWTH).investment === 0,
  'MOD-21 · entrants combine profits and seed cash within funding and viable demand limits')
const firms = { ...initialFirms(), active: 800, capacity: 8, exit: 0.25, funded: 3, delivered: 1 }
const changes = installFirms(firms, 100, 0.5, 0.95)
check(near(changes.retired, 2) && near(changes.closed, 200) && near(changes.started, 500) &&
  near(firms.capacity, 6.2) && near(firms.active, 1100) &&
  near(failureRate(8, 8, 0.1, 0.05, GROWTH), 0.01) &&
  near(failureRate(4, 8, 0.1, 0.05, GROWTH), 0.11) &&
  near(failureRate(8, 8, -0.1, 0.05, GROWTH), 0.21),
  'MOD-21 · exits retire capital before depreciation and both equipment sources install once')

// REQ: QA-3. Reconcile startup flows independently from total capacity. A
// carve-out of routine investment changes ownership without creating money.
function firmLedger(path) {
  return path.every((s, t) => {
    if (!t) return s.activeFirms === 0 && s.startupCapacity === 0 && s.startupInvestment === 0
    const prev = path[t - 1]
    const orders = equipmentOrders(prev)
    const fillRate = orders > 0 ? s.deliveredInvestment / orders : 0
    const seed = s.startupInvestment - s.allocatedStartup - s.reinvestment - s.startupProfitInvestment - s.independentInvestment
    const netSavings = Math.max(0, s.avoidedPay - s.aiCost)
    return s.allocatedStartup >= 0 && s.allocatedStartup <= GROWTH.contestShare * s.investment + 1e-8 &&
      seed >= -1e-8 && seed <= GROWTH.seedShare * Math.max(0, netSavings - s.passedOn - s.investment - s.productivityPay) + 1e-8 &&
      s.reinvestment >= 0 && s.reinvestment <= GROWTH.reinvestShare * Math.max(0, s.operatingMargin) + 1e-8 &&
      near(s.deliveredStartup, fillRate * prev.startupInvestment) &&
      near(s.deliveredExpansion, fillRate * prev.expansionInvestment) &&
      near(s.startupCapacity, (prev.startupCapacity - s.retiredCapacity) * (1 - WORK.depreciation) +
        installed(prev.deliveredStartup, prev.deliveredStartupProfit + prev.deliveredIndependent)) &&
      s.retiredCapacity <= prev.startupCapacity + 1e-8 && s.startupCapacity <= s.newCapacity + 1e-8 &&
      s.startupSales <= Math.min(s.newSales, s.startupCapacity) + 1e-8 &&
      s.startedFirms >= prev.startedFirms && s.closedFirms >= prev.closedFirms &&
      s.closedFirms <= prev.startedFirms + 1e-8 && near(s.activeFirms, s.startedFirms - s.closedFirms)
  })
}
check(us.some(s => s.allocatedStartup > 0 && s.startedFirms > 0 && s.closedFirms > 0) &&
  us.some(s => s.reinvestment > 0) && [trajectory.series, strong, shock.series, switchOnly, p2Series, p3Series].every(series =>
    COUNTRIES.every(({code}) => firmLedger(series[code]))),
  'QA-3 · entrant funding, lagged installations, stock retirement and business counts reconcile')
check(last.productivityPay > 0 && COUNTRIES.every(({code}) => trajectory.series[code].every((s, t, path) => {
  const netSavings = Math.max(0, s.avoidedPay - s.aiCost)
  const expectedPay = 0.5 * (netSavings - s.passedOn - s.investment)
  return near(s.productivityPay, expectedPay) && near(s.workerBudget, 0.2 * (s.productivityPay + s.extraPayroll)) &&
    s.workerPurchases <= s.incomePurchases + 1e-8 && s.workerPurchases <= (t ? path[t-1].workerBudget : 0) + 1e-8 &&
    s.extraPayroll <= s.wages - s.productivityPay + 1e-8
})), 'MOD-20/22 · bonuses follow prior claims and extra payroll finances next-quarter spending once')
const noReserves = simulate(p2, {householdReserve: 0, businessReserve: 0}).series
check(balances(noReserves) && noReserves.USA.some(s => s.workerPurchases > 0) &&
  COUNTRIES.every(({code}) => noReserves[code].every(s => s.householdBalance === 0 &&
    s.businessBalance === 0 && s.expansionInvestment === 0 &&
    near(s.additionalSales - s.newExports + s.newImports, s.incomePurchases))),
  'QA-3 · without opening reserves all additional purchases have recurring funding')
const stopped = simulate(p2, {reserveStop: 36, supportStop: 36}).series
check(balances(stopped) && COUNTRIES.every(({code}) => stopped[code].slice(36).every((s,i) =>
  s.productivityPay === 0 && s.investment === 0 && s.expansionInvestment === 0 &&
  near(s.startupInvestment, s.reinvestment) && near(s.incomePurchases, s.workerPurchases) &&
  near(s.householdBalance, stopped[code][35].householdBalance) &&
  (!i || near(s.businessBalance, stopped[code][36].businessBalance)))),
  'QA-3 · shutoff stops new reserve orders and AI finance while preserving prior equipment commitments')

// REQ: MOD-23, MOD-24, QA-4. Fixed numerical examples isolate the buyer
// and supplier constraints from the feedback loops in the full simulation.
const earlyBuyers = customerOrders(10, 1000, MARKET)
const saturated = customerOrders(30, 1000, MARKET)
check(near(earlyBuyers.repeat, 9) && near(earlyBuyers.acquisition, 5 / 3) &&
  near(saturated.repeat, 27) && saturated.acquisition === 0 &&
  near(customerOrders(100, 100, { ...MARKET, marketShare: 1 }).repeat, 35) &&
  [[0, 100], [10, 0]].every(([paid, pay]) => {
    const orders = customerOrders(paid, pay, MARKET)
    return orders.repeat === 0 && orders.acquisition === 0
  }), 'MOD-23 · repeat business needs prior purchases and regular pay, referrals saturate and ordinary spending is protected')
const equipment = businessOrders([1, 3], 100, 100, 100, 2, MARKET)
check(near(equipment.investment, 6.4) && near(equipment.orders[0], 1.6) && near(equipment.orders[1], 4.8) &&
  near(businessOrders([10], 10, 20, 20, 2, MARKET).investment, 6.5) &&
  near(businessOrders([10], 10, 3, 20, 2, MARKET).investment, 3) &&
  near(businessOrders([10], 10, 20, 2, 2, MARKET).investment, 2) &&
  [[0, 10, 10, 2], [1, 0, 10, 2], [1, 10, -1, 2], [1, 10, 10, 0]].every(([gap, extra, total, yieldRate]) =>
    businessOrders([gap], extra, total, 100, yieldRate, MARKET).investment === 0),
  'MOD-24 · additional margin, pooled profit, available cash and viable capacity gaps each constrain investment')

// REQ: QA-4. US 2040 Q4, current trajectory, no news, captured before P3.
// Compare the two distinct P2 controls before testing the new default.
const oldEnd = p2Series.USA.at(-1)
const oldDryEnd = noReserves.USA.at(-1)
check(near(oldEnd.gdp, 98.1395711348) && near(oldEnd.u, 9.9524075548) &&
  near(oldDryEnd.gdp, 94.1443034921) && near(oldDryEnd.u, 13.1491698206) &&
  p2Series.USA[0].householdBalance > 0 && p2Series.USA[0].businessBalance > 0 &&
  [p2Series, noReserves, switchOnly, baseline.series].every(series => COUNTRIES.every(({code}) =>
    series[code].every(s => s.repeatBudget === 0 && s.acquisitionBudget === 0 && s.profitInvestment === 0))),
  'QA-4 · P2 replays with and without reserves and no market activity appears in disabled controls')
check([trajectory.series, strong, shock.series, p3Series].every(series => COUNTRIES.every(({code}) =>
  series[code].every(s => s.householdBalance === 0 && s.businessBalance === 0 && s.expansionInvestment === 0 &&
    near(s.additionalSales - s.newExports + s.newImports, s.incomePurchases)))),
  'QA-4 · P3 and P4 defaults use no household or business reserves even under strong demand')

// REQ: MOD-23. Rebuild the customer base from purchases by residents,
// excluding exports, unsold orders and domestic substitutions.
function customerLedger(path, share) {
  return path.every((s, t) => {
    const paid = s.additionalSales - s.newExports + s.newImports
    const limit = share * Math.max(0, s.wages - s.productivityPay - s.extraPayroll)
    const repeat = Math.min(0.90 * paid, limit)
    const referrals = limit > 0 ? 0.25 * paid * Math.max(0, 1 - paid / limit) : 0
    const prev = path[t - 1]
    const fill = s.householdOrders > 0 ? paid / s.householdOrders : 0
    return near(s.repeatBudget, repeat) && near(s.acquisitionBudget, Math.min(limit - repeat, referrals)) &&
      s.repeatBudget + s.acquisitionBudget + s.workerBudget <= s.availableIncome + 1e-8 &&
      near(s.repeatPurchases, fill * (prev?.repeatBudget ?? 0)) &&
      near(s.acquisitionPurchases, fill * (prev?.acquisitionBudget ?? 0)) &&
      s.repeatPurchases + s.acquisitionPurchases + s.workerPurchases <= s.incomePurchases + 1e-8
  })
}
check(us.some(s => s.repeatPurchases > 0 && s.acquisitionPurchases > 0) &&
  COUNTRIES.every(({code}) => customerLedger(trajectory.series[code], 0.03) &&
    customerLedger(shock.series[code], 0.03) && customerLedger(strong[code], 0.06)),
  'MOD-23 · delivered resident purchases earn repeat bids bounded by unclaimed pay, spendable one quarter later')

// REQ: MOD-24. Dedicated orders are a subset of equipment. Startup and
// incumbent tranches share one pool of operating cash and a common fill rate.
function profitLedger(path) {
  return path.every((s, t) => {
    const prev = path[t - 1]
    const orders = t ? equipmentOrders(prev) : 0
    const fillRate = orders > 0 ? s.deliveredInvestment / orders : 0
    return near(s.additionalMargin, s.additionalSales * (1 - WORK.overhead) - s.extraPayroll) &&
      s.profitInvestment >= 0 && s.profitInvestment <= MARKET.profitShare * Math.max(0, s.additionalMargin) + 1e-8 &&
      s.profitInvestment + s.reinvestment <= Math.max(0, s.operatingMargin) + 1e-8 &&
      s.reinvestment <= GROWTH.reinvestShare * Math.max(0, s.operatingMargin - s.profitInvestment) + 1e-8 &&
      equipmentOrders(s) - s.expansionInvestment <= s.capital + 1e-8 &&
      near(s.startupProfitInvestment, s.profitInvestment * GROWTH.entryRate) &&
      near(s.deliveredProfitInvestment, fillRate * (prev?.profitInvestment ?? 0)) &&
      near(s.deliveredStartupProfit, fillRate * (prev?.startupProfitInvestment ?? 0)) &&
      s.deliveredStartupProfit <= s.deliveredStartup + 1e-8 && s.deliveredProfitInvestment <= s.deliveredInvestment + 1e-8
  })
}
check(us.some(s => s.deliveredProfitInvestment > s.deliveredStartupProfit && s.deliveredStartupProfit > 0) &&
  [trajectory.series, strong, shock.series].every(series => COUNTRIES.every(({code}) => profitLedger(series[code]))),
  'MOD-24 · profits fund equipment once, with distinct deliveries for incumbents and entrants')

// REQ: QA-4. Removing both mechanisms must reproduce zero-reserve P2.
// Removing only one should leave the other available when funded.
const channelsOff = simulate(p3, { marketShare: 0, profitShare: 0 }).series
const buyersOnly = simulate(p3, { profitShare: 0 }).series
const suppliersOnly = simulate(p3, { marketShare: 0 }).series
check(COUNTRIES.every(({code}) => channelsOff[code].every((s, t) =>
  ['gdp', 'u', 'newSales', 'newCapacity', 'activeFirms', 'incomePurchases'].every(key =>
    near(s[key], noReserves[code][t][key])))) &&
  COUNTRIES.some(({code}) => buyersOnly[code].some(s => s.repeatPurchases > 0)) &&
  COUNTRIES.some(({code}) => suppliersOnly[code].some(s => s.profitInvestment > 0)) &&
  COUNTRIES.every(({code}) => buyersOnly[code].every(s => s.profitInvestment === 0) &&
    suppliersOnly[code].every(s => s.repeatBudget === 0 && s.acquisitionBudget === 0)),
  'QA-4 · independent channel shutoffs isolate both effects and jointly reproduce P2 without reserves')
const funded = simulate(p3, { householdReserve: 0.2, businessReserve: 0.03 }).series
check(funded.USA.some(s => s.householdBalance < funded.USA[0].householdBalance && s.deliveredExpansion > 0) &&
  balances(funded) && COUNTRIES.every(({code}) =>
    customerLedger(funded[code], 0.03) && profitLedger(funded[code]) && firmLedger(funded[code])),
  'QA-4 · experimental reserves reconcile alongside current income and dedicated investment')

// REQ: QA-4. At 2035 Q1 stop launch funding immediately. Already ordered
// equipment may still arrive. Test another 18 years, through 2052 Q4.
const withdrawn = simulate(p3, { launchStop: 36, steps: 108 }).series
check(withdrawn.USA.length === 108 && withdrawn.USA[35].workerBudget > 0 &&
  withdrawn.USA.at(-1).repeatPurchases > 0 && balances(withdrawn) && COUNTRIES.every(({code}) => {
    const path = withdrawn[code]
    return firmLedger(path) && customerLedger(path, 0.03) && profitLedger(path) && path.every((s, t) =>
      t < 36 ? near(s.newSales, p3Series[code][t].newSales) :
        s.investment === 0 && s.expansionInvestment === 0 && s.productivityPay === 0 &&
        s.workerBudget === 0 && s.workerPurchases === 0 && near(s.divertedSales, 0) &&
        near(s.startupInvestment, s.reinvestment + s.startupProfitInvestment) &&
        near(s.availableIncome, s.repeatBudget + s.acquisitionBudget) &&
        near(s.householdOrders, path[t-1].repeatBudget + path[t-1].acquisitionBudget) &&
        near(s.incomePurchases, s.repeatPurchases + s.acquisitionPurchases))
  }), 'QA-4 · only regular buyers and earned reinvestment remain after launch support ends')
const bothStopped = simulate(p3, { launchStop: 36, marketStop: 36 }).series
check(bothStopped.USA[36].newCapacity > 0 && COUNTRIES.every(({code}) => bothStopped[code].slice(36).every(s =>
  s.newOrders === 0 && s.newSales === 0 && s.incomePurchases === 0 && equipmentOrders(s) === 0 &&
  s.additionalMargin === 0 && sum(s.newJobs) === 0)),
  'QA-4 · withdrawing both new-product demand sources immediately ends sales despite installed capacity')

// REQ: MOD-25, MOD-26, X-7, QA-5. Separately test hourly affordability,
// current owner earnings, equipment shortages and supplier reputation.
check(near(supportedRate(120, 100, 55, 0.5, 0.05), 1.1) &&
  near(supportedRate(80, 100, 55, 0.5, 0.05), 0.9) &&
  near(supportedRate(40, 100, 80, 0.5, 0.05), 0.475) &&
  supportedRate(0, 100, 55, 0.5, 0.05) === 0 && supportedRate(0, 0, 0, 0.5, 0.05) === 1,
  'MOD-25 · output gains and losses affect supported rates subject to a payroll ceiling')
const noViableProduct = simulate(trajectory.config, {ceiling: 0, hurdle: 1}).series
check(COUNTRIES.every(c => noViableProduct[c.code].every(s => near(s.hourlyPay, 100) &&
  near(s.gdp, 100) && near(s.u, c.unemp))),
  'MOD-25 · rejecting new lines does not lower ordinary pay in the absence of adoption')
const equity = independentOrders([1, 3], 200, 2, ENTERPRISE)
check(near(eligibleEarnings(100, 30, 20, 0.12), 44) && eligibleEarnings(30, 20, 20, 0.12) === 0 &&
  near(eligibleEarnings(100, -10, -5, 0.12), 88) &&
  near(equity.investment, 1) && near(equity.orders[0], 0.25) && near(equity.orders[1], 0.75) &&
  near(independentOrders([1, 3], 1000, 2, ENTERPRISE).investment, 2) &&
  [[0, 100, 2], [1, 0, 2], [1, 100, 0]].every(([gap, cash, output]) =>
    independentOrders([gap], cash, output, ENTERPRISE).investment === 0),
  'MOD-26 · outside equity excludes prior claims and requires cash, productive equipment and unmet orders')
check(nextService(0.5, 0, 0) === 0.5 && nextService(0.5, 10, 0) === 0.375 &&
  nextService(0.5, 10, 10) === 0.625 && COUNTRIES.every((_, buyer) => {
    const orders = COUNTRIES.map((_, i) => i === buyer ? 100 : 0)
    const start = newMarkets(orders, 0.15)
    const seller = start.foreign.indexOf(Math.max(...start.foreign))
    const history = COUNTRIES.map((_, i) => i === seller ? 1 : 0)
    const moved = newMarkets(orders, 0.15, history, 0.5)
    const filled = moved.foreign.map((v, i) => i === seller ? v : 0)
    const bills = moved.settle(filled)
    return moved.foreign[seller] > start.foreign[seller] && moved.foreign[buyer] === 0 &&
      near(sum(moved.foreign), 15) && near(sum(moved.domestic), 85) &&
      near(bills[buyer], filled[seller]) && near(sum(bills), filled[seller])
  }), 'X-7 · delivery history changes suppliers within fixed import budgets and bills only fulfilled shipments')

// REQ: QA-5. US 2040 Q4, current trajectory, no news, captured before P4.
const p3End = p3Series.USA.at(-1)
check(near(p3End.gdp, 98.3472899683) && near(p3End.u, 9.4733372205) &&
  near(p3End.newSales, 432.5313848494) && near(p3End.activeFirms, 125546.7122088322) &&
  [p3Series, p2Series, baseline.series].every(series => COUNTRIES.every(({code}) =>
    series[code].every(s => s.independentInvestment === 0 && s.independentCapacity === 0 &&
      s.independentFirms === 0 && s.independentSales === 0 && s.independentExports === 0))),
  'QA-5 · P3 replay preserves pre-revision results and earlier engines have no independent suppliers')

// REQ: MOD-26. Equity orders today are delivered next quarter. Only a
// completed delivery adds independent plant and can start firms one quarter later.
function independentLedger(path) {
  return path.every((s, t) => {
    const prev = path[t - 1]
    const orders = t ? equipmentOrders(prev) : 0
    const fillRate = orders > 0 ? s.deliveredInvestment / orders : 0
    const priorPlant = prev?.independentCapacity ?? 0
    return s.independentCapital >= 0 && s.independentCapital <= Math.max(0, s.capital) + 1e-8 &&
      s.independentInvestment >= 0 && s.independentInvestment <= 0.005 * s.independentCapital + 1e-8 &&
      s.independentInvestment <= s.startupInvestment + 1e-8 &&
      near(s.deliveredIndependent, fillRate * (prev?.independentInvestment ?? 0)) &&
      s.deliveredIndependent + s.deliveredStartupProfit <= s.deliveredStartup + 1e-8 &&
      s.retiredIndependent >= 0 && s.retiredIndependent <= Math.min(priorPlant, s.retiredCapacity) + 1e-8 &&
      near(s.independentCapacity, (priorPlant - s.retiredIndependent) * 0.95 + (prev?.deliveredIndependent ?? 0) / 2) &&
      s.independentCapacity <= s.startupCapacity + 1e-8 &&
      s.independentSales >= 0 && s.independentSales <= Math.min(s.independentCapacity, s.startupSales) + 1e-8 &&
      s.independentExports >= 0 && s.independentExports <= Math.min(s.independentSales, s.newExports) + 1e-8 &&
      s.independentStarts >= (prev?.independentStarts ?? 0) && s.independentStarts <= s.startedFirms + 1e-8 &&
      s.independentClosures >= (prev?.independentClosures ?? 0) &&
      s.independentClosures <= Math.min(prev?.independentStarts ?? 0, s.closedFirms) + 1e-8 &&
      near(s.independentFirms, s.independentStarts - s.independentClosures) &&
      s.independentFirms >= 0 && s.independentFirms <= s.activeFirms + 1e-8
  })
}
check(us.some(s => s.independentStarts > 0 && s.independentClosures > 0 && s.independentSales > 0) &&
  [trajectory.series, shock.series, china.series, strong].every(series =>
    COUNTRIES.every(({code}) => independentLedger(series[code]))),
  'MOD-26 · independent investment, deliveries, plant, exits and sales reconcile within all startup totals')
check([trajectory.series, shock.series, strong].every(series => COUNTRIES.every(({code}) =>
  series[code].slice(1).every(s => {
    const ai = Math.max(0, s.avoidedPay - s.aiCost - s.passedOn - s.productivityPay)
    const newSurplus = Math.max(0, s.operatingMargin + WORK.overhead * s.newSales)
    const providerIncome = s.aiCost - s.aiPay + s.aiRent
    const ordinary = Math.max(0, s.capital - providerIncome - ai - newSurplus)
    return near(s.independentCapital, 0.88 * ordinary) &&
      s.independentInvestment + s.investment + s.profitInvestment + s.reinvestment <= s.capital + 1e-8
  }))), 'MOD-26 · owner equity excludes AI provider income, AI claims, gross surplus on new products and ordinary owner spending')

// REQ: QA-5. A joint ablation should recover the same histories as the
// explicit P3 replay. Keep the effects of recurring pay and entry separate.
{
  const off = simulate(trajectory.config, { wageAdjustment: 0, equityShare: 0, serviceWeight: 0 }).series
  const payOnly = simulate(trajectory.config, { equityShare: 0, serviceWeight: 0 }).series
  const measures = ['gdp', 'u', 'wage', 'newSales', 'newExports', 'newCapacity', 'activeFirms', 'incomePurchases']
  check(COUNTRIES.every(({code}) => off[code].every((s, t) =>
    measures.every(key => near(s[key], p3Series[code][t][key])))),
    'QA-5 · disabling wage adjustment, outside equity and supplier feedback jointly reproduces P3')
  check(payOnly.USA.some((s, t) => !near(s.hourlyPay, off.USA[t].hourlyPay)) &&
    COUNTRIES.every(c => payOnly[c.code].every(s => s.independentInvestment === 0 &&
      s.independentSales === 0 && payBalances(c, payOnly[c.code][0], s))),
    'MOD-25 · recurring pay changes without outside entry and payroll still comes from realised production')
}

// REQ: MOD-26. Remove all the earlier sources of equipment finance.
// The test permits customers to buy products but no additional aid to firms.
{
  const equityOnly = simulate({ ...trajectory.config, growth: false }, { investShare: 0, profitShare: 0 }).series
  check(equityOnly.USA.some(s => s.independentSales > 0) && balances(equityOnly) &&
    COUNTRIES.every(({code}) => independentLedger(equityOnly[code]) && equityOnly[code].every(s =>
      s.investment === 0 && s.productivityPay === 0 && s.reinvestment === 0 &&
      s.expansionInvestment === 0 && s.profitInvestment === 0 && s.householdBalance === 0 &&
      near(s.startupInvestment, s.independentInvestment) && near(s.newCapacity, s.independentCapacity) &&
      near(s.newSales, s.independentSales) && near(s.startedFirms, s.independentStarts))),
    'MOD-26 · independent suppliers launch without AI equipment finance, bonuses, opening funds or reinvestment')
}
for (const limit of [{ hurdle: 1 }, { customerShare: 0 }, { entryRate: 0 }]) {
  const series = simulate(trajectory.config, limit).series
  check(COUNTRIES.every(({code}) => series[code].every(s =>
    s.independentInvestment === 0 && s.independentStarts === 0 && s.independentSales === 0)),
    'MOD-26 · independent entry cannot bypass ' + Object.keys(limit)[0])
}

// REQ: X-7. Non-adopters can now commission equipment for foreign buyers.
// Observe the first order, delivery, installation and sale from zero stock.
function exportLedger(series) {
  const service = COUNTRIES.map(() => 0.5)
  return series.USA.every((_, t) => {
    const rows = COUNTRIES.map(c => series[c.code][t])
    const orders = rows.map(s => s.householdOrders)
    const market = newMarkets(orders, 0.15, service, 0.5)
    const charged = market.settle(rows.map(s => s.newExports))
    return near(sum(rows.map(s => s.exportBids)), 0.15 * sum(orders)) && rows.every((s, i) => {
      if (s.exportBids > 0) service[i] = 0.75 * service[i] + 0.25 * s.newExports / s.exportBids
      return near(s.exportBids, market.foreign[i]) && s.newExports <= s.exportBids + 1e-8 &&
        near(s.newImports, charged[i]) && s.newImports <= 0.15 * s.householdOrders + 1e-8
    })
  })
}
check([trajectory.series, shock.series, china.series].every(exportLedger),
  'X-7 · import budgets, lagged supplier scores, bids and buyer charges reconcile in every quarter')
{
  const path = shock.series.IND
  const commission = path.findIndex(s => s.independentInvestment > 0)
  const sale = path.findIndex(s => s.independentExports > 0)
  check(commission > 0 && path[commission].exportBids > 0 && path[commission].householdOrders === 0 &&
    path[commission].operatingMargin === 0 && path[commission].independentCapital > 0 &&
    path[commission + 1].deliveredIndependent > 0 && path[commission + 1].independentCapacity === 0 &&
    path[commission + 2].independentCapacity > 0 && sale >= commission + 2 &&
    path.every(s => s.A.every(a => a === 0) && s.investment === 0 && s.businessBalance === 0),
    'X-7 · export demand launches Indian supply from zero stock without local adoption or opening funds')
  const local = simulate(shock.config, { importShare: 0 }).series
  const noExportEntry = simulate(shock.config, { exportEntry: false }).series
  const fixed = simulate(shock.config, { serviceWeight: 0 }).series
  check(COUNTRIES.every(({code}) => local[code].every(s => s.newImports === 0 && s.newExports === 0 &&
    s.independentExports === 0)) && noExportEntry.IND.some(s => s.newOrders > 0) &&
    noExportEntry.IND.every(s => s.independentInvestment === 0 && s.newExports === 0) &&
    path.some((s, t) => !near(s.newExports, fixed.IND[t].newExports)) && [local, noExportEntry, fixed].every(balances),
    'X-7 · domestic sourcing, export entry and service feedback have distinct effects and balanced trade')
}

// REQ: QA-5. No equity after withdrawal. Previously ordered equipment
// can still arrive. Firm closures continue to retire only remaining capital.
{
  const noEquity = simulate(trajectory.config, { equityStop: 36 }).series
  check(noEquity.USA.slice(36).some(s => s.independentSales > 0 && s.investment > 0) &&
    balances(noEquity) && COUNTRIES.every(({code}) => independentLedger(noEquity[code]) &&
      noEquity[code].every((s, t) => t < 36 ? near(s.independentInvestment, trajectory.series[code][t].independentInvestment) :
        s.independentInvestment === 0 && (t < 37 || s.deliveredIndependent === 0))),
    'QA-5 · equity withdrawal leaves existing independent plant and other financing channels available')
  const cutoff = simulate(trajectory.config, { launchStop: 36, marketStop: 36 }).series
  check(cutoff.USA[35].independentCapacity > 0 && cutoff.USA.at(-1).independentClosures > cutoff.USA[35].independentClosures &&
    balances(cutoff) && COUNTRIES.every(({code}) => independentLedger(cutoff[code]) &&
      cutoff[code].every((s, t, path) => t < 36 ? near(s.independentCapacity, trajectory.series[code][t].independentCapacity) :
        s.independentInvestment === 0 && s.independentSales === 0 &&
        (t < 37 || s.deliveredIndependent === 0) && (t < 38 || near(s.independentStarts, path[37].independentStarts)))),
    'QA-5 · ending launches and regular orders stops outside finance, honours prior orders and leaves exits active')
}
