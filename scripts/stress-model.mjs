// REQ: QA-1. Node 24, offline. The news shifts are pinned to 2026-12-16
// so refreshing the feed does not silently change the comparison.
import { registerHooks } from 'node:module'
import { extname } from 'node:path'
import assert from 'node:assert/strict'
import p0 from './benchmarks/p0.json' with { type: 'json' }
import p1 from './benchmarks/p1.json' with { type: 'json' }
import p2 from './benchmarks/p2.json' with { type: 'json' }
import p3 from './benchmarks/p3.json' with { type: 'json' }
registerHooks({
  resolve(spec, ctx, next) {
    return next(spec.startsWith('./') && !extname(spec) ? spec + '.ts' : spec, ctx)
  },
})
const { simulate, quarterLabel } = await import('../src/model/engine.ts')
const { COUNTRIES } = await import('../src/model/countries.ts')
const { SCENARIOS, POLICIES } = await import('../src/model/scenarios.ts')
const { SECTOR_INDEX } = await import('../src/model/sectors.ts')
const { WORK } = await import('../src/model/work.ts')
const cfg = { scenarios: ['sw', 'bpo', 'admin', 'fin'], policies: [], scope: 'all', speed: 1,
  newsShift: { media: 1, sw: 2, bpo: 2, fin: 2, prof: 1 } }
// REQ: QA-2. Re-run the entire P0 matrix in the new engine with the
// expansion channels switched off. Compare every archived summary field.
const verifyP0 = process.argv.includes('--verify-p0')
const verifyP1 = process.argv.includes('--verify-p1')
const verifyP2 = process.argv.includes('--verify-p2')
const verifyP3 = process.argv.includes('--verify-p3')
assert.ok([verifyP0,verifyP1,verifyP2,verifyP3].filter(Boolean).length <= 1, 'Verify one archive per run')
const legacy = verifyP0 || verifyP1 || verifyP2
const verify = legacy || verifyP3
const run = (experiment = {}, overrides = {}) => simulate({ ...cfg, growth: !verifyP0 && !verifyP1,
  market: !legacy, enterprise: !verify, recovery: verifyP0 ? 'switch' : 'moderate', ...overrides }, experiment).series
const sum = a => a.reduce((x, y) => x + y, 0)
// JSON serialisation stores both signs of rounded zero as 0.
const round = value => Number(value.toFixed(5)) + 0

// REQ: QA-2. These are annualised flows, including on the quarterly path.
// Purchases are measured at the buyer. Sales are measured at the producer.
function recoveryFlows(row) {
  return {
    regularPay: round(row.regularPay - 100), hourlyPay: round(row.hourlyPay - 100),
    independentCapitalBn: round(row.independentCapital), independentInvestmentBn: round(row.independentInvestment),
    deliveredIndependentBn: round(row.deliveredIndependent), independentCapacityBn: round(row.independentCapacity),
    independentSalesBn: round(row.independentSales), independentExportsBn: round(row.independentExports),
    exportBidsBn: round(row.exportBids), independentFirms: round(row.independentFirms),
    independentStartedFirms: round(row.independentStarts), independentClosedFirms: round(row.independentClosures),
    newSalesBn: round(row.newSales), additionalSalesBn: round(row.additionalSales),
    divertedSalesBn: round(row.divertedSales), unmetBn: round(row.newOrders - row.newSales),
    newImportsBn: round(row.newImports), newExportsBn: round(row.newExports),
    expansionInvestmentBn: round(row.expansionInvestment), deliveredExpansionBn: round(row.deliveredExpansion),
    incomePurchasesBn: round(row.incomePurchases),
    savingsPurchasesBn: round(row.additionalSales - row.newExports + row.newImports - row.incomePurchases),
    productivityPayBn: round(row.productivityPay), workerPurchasesBn: round(row.workerPurchases),
    extraPayrollBn: round(row.extraPayroll), operatingMarginBn: round(row.operatingMargin),
    startupInvestmentBn: round(row.startupInvestment), allocatedStartupBn: round(row.allocatedStartup),
    reinvestmentBn: round(row.reinvestment), workerBudgetBn: round(row.workerBudget),
    startupSalesBn: round(row.startupSales), deliveredStartupBn: round(row.deliveredStartup),
    startedFirms: round(row.startedFirms), closedFirms: round(row.closedFirms), activeFirms: round(row.activeFirms),
    repeatPurchasesBn: round(row.repeatPurchases), acquisitionPurchasesBn: round(row.acquisitionPurchases),
    additionalMarginBn: round(row.additionalMargin), profitInvestmentBn: round(row.profitInvestment),
    startupProfitInvestmentBn: round(row.startupProfitInvestment), deliveredProfitInvestmentBn: round(row.deliveredProfitInvestment),
    deliveredStartupProfitBn: round(row.deliveredStartupProfit), newCapacityBn: round(row.newCapacity),
  }
}

function stats(path) {
  const first = path[0], end = path.at(-1)
  const peak = path.reduce((a, b) => a.u >= b.u ? a : b)
  return {
    peak: round(peak.u), when: quarterLabel(path.indexOf(peak)), u: round(end.u),
    gdp: round(end.gdp - 100), pay: round(end.wage - 100), house: round(end.house - 100),
    jobsM: round(first.unemployed - end.unemployed), autoM: round(sum(end.lostAuto)),
    demandM: round(sum(end.lostDemand)), unfilledM: round(sum(end.unfilled)),
    hiresM: round(sum(end.hired)), newJobsM: round(sum(end.newJobs)),
    it: round(end.itI - 100), bpo: round(end.bpoI - 100),
    adminAtPeakM: round(peak.lostAuto[SECTOR_INDEX.admin]),
    autoAtPeakM: round(sum(peak.lostAuto)),
    ...recoveryFlows(end),
  }
}

const cases = {}, international = {}
function check(series) {
  const netImports = series.USA.map(() => 0)
  for (const c of COUNTRIES) for (const [t,row] of series[c.code].entries()) {
    assert.ok(Object.values(row).flat().every(Number.isFinite), c.code)
    assert.ok(Math.abs(sum(row.E) + row.unemployed - c.labor) < 1e-8, c.code)
    assert.ok(row.u >= 0 && row.u <= 100 && row.gdp > 0 && row.E.every(v => v >= 0), c.code)
    if (!t) continue
    const prev = series[c.code][t-1]
    const paid = row.additionalSales - row.newExports + row.newImports
    // The two independently summed activity ledgers can have millions of
    // starts. Allow for roundoff scaled to their totals before subtraction.
    const firmError = 1e-8 + 32 * Number.EPSILON * row.startedFirms
    const close = (x, y) => Math.abs(x - y) < 1e-8
    assert.ok(close(row.newSales, row.divertedSales + row.additionalSales) &&
      row.newSales <= Math.min(row.newCapacity, row.newOrders) + 1e-8 &&
      row.additionalSales + 1e-8 >= row.newExports && row.divertedSales >= -1e-8, c.code)
    assert.ok(paid <= row.householdOrders + 1e-8 &&
      row.incomePurchases <= prev.availableIncome + 1e-8 && row.incomePurchases <= paid + 1e-8 &&
      close(prev.householdBalance - row.householdBalance, (paid - row.incomePurchases) / 4) &&
      close(prev.businessBalance - row.businessBalance, row.deliveredExpansion / 4) &&
      row.deliveredExpansion <= prev.expansionInvestment + 1e-8 &&
      row.deliveredInvestment <= prev.investment + prev.expansionInvestment + prev.startupInvestment - prev.allocatedStartup +
        prev.profitInvestment - prev.startupProfitInvestment + 1e-8, c.code)
    // REQ: QA-3. Verify every profile, including the longer horizon.
    assert.ok(row.workerPurchases <= prev.workerBudget + 1e-8 && row.workerPurchases <= row.incomePurchases + 1e-8 &&
      row.workerBudget <= 0.35 * (row.productivityPay + row.extraPayroll) + 1e-8 &&
      row.reinvestment + row.profitInvestment <= Math.max(0, row.operatingMargin) + 1e-8 &&
      row.allocatedStartup <= row.investment + 1e-8 &&
      row.reinvestment + row.allocatedStartup + row.startupProfitInvestment <= row.startupInvestment + 1e-8 &&
      row.deliveredStartup <= prev.startupInvestment + 1e-8 &&
      row.deliveredStartup + row.deliveredExpansion <= row.deliveredInvestment + 1e-8 &&
      Math.abs(row.activeFirms - (row.startedFirms - row.closedFirms)) < firmError &&
      row.startupSales <= row.newSales + 1e-8 && row.startupCapacity <= row.newCapacity + 1e-8 &&
      row.activeFirms >= 0 && row.householdBalance >= 0 && row.businessBalance >= 0, c.code + ' at ' + t)
    // REQ: QA-4. Neither sales nor installation can bypass funding, delivery or the time lag.
    const regular = row.repeatPurchases + row.acquisitionPurchases
    assert.ok(regular + row.workerPurchases <= row.incomePurchases + 1e-8 &&
      row.repeatPurchases <= prev.repeatBudget + 1e-8 && row.acquisitionPurchases <= prev.acquisitionBudget + 1e-8 &&
      row.repeatBudget + row.acquisitionBudget <= 0.35 * (row.wages - row.productivityPay - row.extraPayroll) + 1e-8 &&
      row.profitInvestment <= Math.max(0, row.additionalMargin) + 1e-8 &&
      row.startupProfitInvestment <= row.profitInvestment + 1e-8 &&
      row.deliveredProfitInvestment <= prev.profitInvestment + 1e-8 &&
      row.deliveredStartupProfit <= Math.min(row.deliveredProfitInvestment, row.deliveredStartup) + 1e-8 &&
      row.deliveredStartup + row.deliveredExpansion + row.deliveredProfitInvestment - row.deliveredStartupProfit <= row.deliveredInvestment + 1e-8,
    c.code + ' market at ' + t)
    // REQ: QA-5. Track new equity as a subset of startup funding and
    // independent sales as a subset of deliveries. Count each only once.
    assert.ok(row.independentInvestment >= 0 && row.independentInvestment <= row.independentCapital + 1e-8 &&
      row.independentInvestment + row.allocatedStartup + row.reinvestment + row.startupProfitInvestment <= row.startupInvestment + 1e-8 &&
      row.deliveredIndependent <= prev.independentInvestment + 1e-8 &&
      row.deliveredIndependent + row.deliveredStartupProfit <= row.deliveredStartup + 1e-8 &&
      row.independentCapacity <= row.startupCapacity + 1e-8 &&
      row.independentSales <= Math.min(row.independentCapacity, row.startupSales) + 1e-8 &&
      row.independentExports <= Math.min(row.newExports, row.independentSales) + 1e-8 &&
      row.newExports <= row.exportBids + 1e-8 &&
      Math.abs(row.independentFirms - (row.independentStarts - row.independentClosures)) < firmError &&
      row.independentFirms >= -1e-8 && row.independentFirms <= row.activeFirms + 1e-8 &&
      row.regularPay <= row.wage + 1e-8 && row.hourlyPay > 0, c.code + ' enterprise at ' + t)
    netImports[t] += row.newImports - row.newExports
  }
  assert.ok(netImports.every(balance => Math.abs(balance) < 1e-8), 'Unmatched cross-border deliveries')
}
function record(name, series) {
  check(series)
  cases[name] = { ...stats(series.USA), below: COUNTRIES.filter(c => series[c.code].at(-1).gdp < 100 - 1e-8).length }
}
const base = run()
const countries = Object.fromEntries(COUNTRIES.map(c => [c.code, stats(base[c.code])]))
const usa = base.USA.map((s, t) => ({ period: quarterLabel(t), u: round(s.u), gdp: round(s.gdp - 100),
  pay: round(s.wage - 100), cutsM: round(sum(s.lostAuto) + sum(s.lostDemand)),
  jobsM: round(base.USA[0].unemployed - s.unemployed), ...recoveryFlows(s) }))
record('Default', base)
record('All off', run({}, {scenarios: []}))
record('No news', run({}, {newsShift: {}}))
record('Retraining', run({}, {policies: ['retrain']}))
record('Hoard', run({}, {profits: 'hoard'}))
record('Share', run({}, {profits: 'share'}))
for (const id of cfg.scenarios) record('Without ' + id, run({}, {scenarios: cfg.scenarios.filter(s => s !== id)}))
const all = SCENARIOS.map(s => s.id)
record('All sectors', run({}, {scenarios: all}))
record('All sectors and policies', run({}, {scenarios: all, policies: POLICIES.map(p => p.id)}))
for (const speed of [0.6, 1.5]) record('Speed ' + speed, run({}, {speed}))
for (const ceiling of [0.25, 0.5, 0.75]) record('Ceilings × ' + ceiling, run({ceiling}))
for (const adminCeiling of [0.105, 0.21, 0.315]) record('Admin ' + adminCeiling, run({adminCeiling}))
for (const [label, experiment] of Object.entries({
  'No investment': {investShare: 0, buildRate: 0, entryRate: 0, profitShare: 0}, 'No new output': {newProductivity: 0},
  'Half new productivity': {newProductivity: 0.5}, 'No price gain': {priceGain: 0},
  'No exporter credit': {exportCredit: 0}, 'No layoffs': {layoffs: 0},
  'Slow layoffs': {layoffs: 0.1}, 'Half profit': {profitFactor: 0.5},
})) record(label, run(experiment))
function foreign(label, series) {
  check(series)
  // QA-5. Retain all suppliers for the adoption shock and entry controls.
  const full = !verify && ['Default', 'No P4 channels', 'No export entry', 'No independent entry', 'Fixed sourcing'].includes(label)
  const codes = full ? COUNTRIES.map(c => c.code) : ['IND','PHL','POL','UKR']
  international[label] = Object.fromEntries(codes.map(code => [code, stats(series[code])]))
}
foreign('Default', run({}, {scope: 'USA'}))
for (const offshore of [1, 0.5, 0, -0.25]) foreign('Linear ' + offshore, run({offshore}, {scope: 'USA'}))
// REQ: QA-1. New mechanisms have no equivalent percentage-of-unemployed parameter.
for (const orders of ['flat', 'grow']) {
  foreign(orders, run({}, {scope: 'USA', orders}))
  record('Worldwide orders ' + orders, run({}, {orders}))
}
for (const [label, experiment] of Object.entries({
  'No launches': {launchShare: 0}, 'No customers': {customerShare: 0}, 'No viable margin': {hurdle: 1},
  'Double launch share': {launchShare: 0.5}, 'Double customer share': {customerShare: 0.8},
  'No separations': {turnover: 0, layoffs: 0}, 'No turnover': {turnover: 0}, 'No hours reduction': {shorterHours: 0},
  'Work sharing only': {shorterHours: 1}, 'Half conversion': {conversion: 0.5},
  'Full conversion': {conversion: 1}, 'Old order rule': {offshore: 1},
  'No wage response': {wageResponse: 0}, 'Half wage response': {wageResponse: 0.175},
  'Double wage response': {wageResponse: 0.70}, 'Savings at current pay': {currentPay: true},
  'Half work sharing': {shorterHours: 0.5}, 'Three quarters work sharing': {shorterHours: 0.75},
})) record(label, run(experiment))
for (const conversion of [0.5, 0.75, 1]) {
  for (const ceiling of [0.25, 0.5, 0.75, 1]) record('Conversion ' + conversion + ' ceilings × ' + ceiling, run({conversion, ceiling}))
  for (const profits of ['hoard','invest','share']) record('Conversion ' + conversion + ' ' + profits, run({conversion}, {profits}))
}
// REQ: QA-2. Keep the 69 original P0 runs intact. Isolate buyers, finance,
// timing and trade before varying the combined assumptions.
const funded = {householdReserve: 0.2, businessReserve: 0.03}
if (!verifyP0) {
  for (const recovery of ['switch', 'strong']) {
    record('Recovery ' + recovery, run({}, {recovery}))
    foreign('Recovery ' + recovery, run({}, {scope:'USA', recovery}))
  }
  for (const [label, experiment] of Object.entries({
    'Recovery weak': legacy
      ? {householdReserve: 0.1, businessReserve: 0.015, incomeShare: 0.125, drawRate: 0.05, buildRate: 0.125}
      : {marketShare: 0.015, incomeShare: 0.125},
    'Savings only': {...funded, incomeShare: 0, workerShare: 0, marketShare: 0},
    'No extra spending': {incomeShare: 0, householdReserve: 0, workerShare: 0, marketShare: 0},
    'Double income allocation': {incomeShare: 0.5},
    'No household reserve': {...funded, householdReserve: 0}, 'No business reserve': {...funded, businessReserve: 0},
    'No investment from AI profits': {investShare: 0, seedShare: 0}, 'Domestic new purchases only': {importShare: 0},
    'Double import share': {importShare: 0.3}, 'Stop extra purchases in 2035': {spendingStop: 36},
    'Half household reserve': {...funded, householdReserve: 0.1}, 'Double household reserve': {...funded, householdReserve: 0.4},
    'Half draw rate': {...funded, drawRate: 0.05}, 'Double draw rate': {...funded, drawRate: 0.2},
    'Half build rate': {...funded, buildRate: 0.125}, 'Double build rate': {...funded, buildRate: 0.5},
  })) record(label, run(experiment))
  for (const householdReserve of [0.1, 0.2, 0.4]) {
    for (const businessReserve of [0, 0.015, 0.03, 0.06]) {
      record('Reserves ' + householdReserve + ' payroll ' + businessReserve + ' GDP', run({householdReserve, businessReserve}))
    }
  }
  foreign('No business reserve', run({...funded, businessReserve: 0}, {scope:'USA'}))
  foreign('Domestic new purchases only', run({importShare: 0}, {scope:'USA'}))
}
// REQ: QA-3. Isolate recurring demand, entry, seed finance, exits and
// the distinction between income-funded purchases and initial balances.
const longRun = {}
if (!verifyP0 && !verifyP1) {
  const noReserves = {householdReserve: 0, businessReserve: 0}
  const tests = {
    'No opening reserves': noReserves,
    'No productivity pay': {payShare: 0}, 'All free savings paid': {payShare: 1},
    'No worker purchases': {workerShare: 0}, 'No owner purchases': {incomeShare: 0},
    'No purchases from additional payroll': {recyclePayroll: false},
    'No entrants': {entryRate: 0}, 'No reinvestment': {reinvestShare: 0, profitShare: 0},
    'No access to ordinary investment': {contestShare: 0},
    'Routine investment only for entrants': {equityShare: 0, reinvestShare: 0, seedShare: 0, profitShare: 0},
    'No seed finance': {seedShare: 0}, 'No firm exits': {exitRate: 0, distressExit: 0},
    'Double firm exits': {exitRate: 0.02, distressExit: 0.4},
    'Stop reserve draws in 2035': {reserveStop: 36},
    'Only additional payroll funds purchases from 2035': {reserveStop: 36, incomeStop: 36, marketStop: 36},
    'Stop reserves and AI support in 2035': {reserveStop: 36, supportStop: 36},
    'No reserves or productivity pay': {...noReserves, payShare: 0},
    'No reserves or workers buying': {...noReserves, workerShare: 0},
    'No reserves or entrants': {...noReserves, entryRate: 0},
    'No reserves or owners buying': {...noReserves, incomeShare: 0},
  }
  for (const [label, experiment] of Object.entries(tests)) record(label, run(experiment))
  for (const payShare of [0,0.25,0.5,0.75,1]) for (const workerShare of [0,0.1,0.2,0.35]) {
    record('No reserves · pay ' + payShare + ' · purchases ' + workerShare, run({...noReserves,payShare,workerShare}))
  }
  foreign('No opening reserves', run(noReserves, {scope:'USA'}))
  foreign('No entrants', run({entryRate: 0}, {scope:'USA'}))
  for (const [label, experiment, overrides] of [
    ['P1 default', {}, {growth:false,market:false,enterprise:false}], ['P1 no opening reserves', noReserves, {growth:false,market:false,enterprise:false}],
    ['Default', {}], ['No opening reserves', noReserves],
    ['Stop reserve draws in 2035', {reserveStop:36}],
    ['Only additional payroll funds purchases from 2035', tests['Only additional payroll funds purchases from 2035']],
    ['Stop reserves and AI support in 2035', {reserveStop:36,supportStop:36}],
  ]) {
    const series = run({...experiment,steps: 100}, overrides)
    check(series)
    const path = series.USA
    if (experiment.reserveStop) {
      // The first worker budget was earned before the withdrawal.
      assert.deepEqual(stats(path.slice(0, 36)), longRun.Default['2034 Q4'])
      for (const [t, s] of path.entries()) {
        if (t < 36) continue
        assert.ok(s.expansionInvestment === 0 && s.incomePurchases + 1e-8 >= s.additionalSales - s.newExports + s.newImports)
        if (experiment.incomeStop || experiment.supportStop) {
          assert.ok(s.productivityPay === 0 &&
            Math.abs(s.incomePurchases - s.workerPurchases - s.repeatPurchases - s.acquisitionPurchases) < 1e-8)
          if (t > 36 && experiment.incomeStop) assert.ok(s.householdOrders <= path[t-1].extraPayroll * 0.2 + 1e-8)
        }
      }
    }
    longRun[label] = Object.fromEntries([35,59,79,99].map(t=>[quarterLabel(t),stats(path.slice(0,t+1))]))
    if (!overrides) assert.deepEqual(longRun[label]['2040 Q4'], statsFromCase(cases[label]))
  }
}
function statsFromCase(row) {
  const copy = {...row}
  delete copy.below
  return copy
}

// REQ: QA-4. Removing new funding does not instantly remove the equipment
// already installed. Check whether real deliveries cover depreciation and
// closures over the last five years of each diagnostic window.
function coverage(path, end, dedicatedShare = 1) {
  let replacement = 0, installed = 0
  for (let t = end - 19; t <= end; t++) {
    const prev = path[t-1], s = path[t]
    replacement += s.retiredCapacity + WORK.depreciation * (prev.newCapacity - s.retiredCapacity)
    const dedicated = prev.deliveredProfitInvestment + prev.deliveredIndependent
    installed += (dedicated * dedicatedShare +
      (prev.deliveredInvestment - dedicated) * WORK.launchShare) * WORK.salesPerCapital / 4
  }
  assert.ok(Math.abs(installed - replacement - path[end].newCapacity + path[end-20].newCapacity) < 1e-8)
  return replacement > 1e-8 ? { replacementCoverage: round(100 * installed / replacement) } : {}
}
const noP4 = {wageAdjustment: 0, equityShare: 0, serviceWeight: 0}
if (!legacy) {
  const stop = 'Stop all launch support in 2035'
  const withFunds = 'With P2 opening reserves'
  const shutdown = {launchStop: 36}
  const tests = {
    [withFunds]: funded,
    'No repeat market': {marketShare: 0},
    'No acquisition': {acquisition: 0}, 'No retention': {retention: 0},
    'No dedicated equipment': {profitShare: 0},
    'No P3 channels or reserves': {...noP4, marketShare: 0, profitShare: 0},
    'No initial additional customers': {payShare: 0, incomeShare: 0},
    'Regular pay limit 1%': {marketShare: 0.01}, 'Regular pay limit 6%': {marketShare: 0.06},
    'Low profit retention': {profitShare: 0.3}, 'High profit retention': {profitShare: 0.9},
    [stop]: shutdown,
    'Stop all launch support in 2031': {launchStop: 20},
    'Stop all launch support and reinvestment in 2035': {...shutdown, reinvestStop: 36},
    'Stop all launch support and regular customers in 2035': {...shutdown, marketStop: 36},
    'Stop support without acquisition': {...shutdown, acquisition: 0},
    'Stop support without retention': {...shutdown, retention: 0},
    'Stop support without dedicated investment': {...shutdown, profitShare: 0},
    'Stop support with only domestic sales': {...shutdown, importShare: 0},
    'Stop support with 50% dedicated equipment': {...shutdown, dedicatedShare: 0.5},
    'Stop support with 25% dedicated equipment': {...shutdown, dedicatedShare: WORK.launchShare},
    'Stop support with higher overhead': {...shutdown, overhead: 0.30},
    'Stop support with low profit retention': {...shutdown, profitShare: 0.3},
    'Stop support with high profit retention': {...shutdown, profitShare: 0.9},
  }
  for (const [label, experiment] of Object.entries(tests)) record(label, run(experiment))
  assert.deepEqual(cases.Default, cases['No opening reserves'])
  for (const [metric, value] of Object.entries(p2.cases['No opening reserves'])) {
    assert.equal(cases['No P3 channels or reserves'][metric], value, metric)
  }
  for (const [label, experiment] of [[withFunds,funded], [stop,shutdown]]) {
    foreign(label, run(experiment, {scope:'USA'}))
  }
  // Compare identical funding cutoffs, including P2 with and without stocks.
  const paths = [
    ['Default', {}],
    ['P2 stop all launch support in 2035', shutdown, {market:false,enterprise:false}],
    ['P2 no reserves stop all launch support in 2035', {...shutdown, householdReserve:0, businessReserve:0}, {market:false,enterprise:false}],
    ['With P2 opening reserves stop all launch support in 2035', {...funded, ...shutdown}],
    ...Object.entries(tests).filter(([key]) => key.startsWith('Stop ') || key === withFunds),
  ]
  for (const retention of [0.70, 0.80, 0.90, 0.95]) for (const acquisition of [0, 0.1, 0.25, 0.4]) {
    paths.push(['Cutoff · retention ' + retention + ' · acquisition ' + acquisition, {...shutdown, retention, acquisition}])
  }
  const before = longRun.Default['2034 Q4']
  for (const [name, experiment, overrides] of paths) {
    const series = run({...experiment, steps:140}, overrides)
    check(series)
    const path = series.USA
    const cutoff = experiment.launchStop
    if (cutoff) for (const records of Object.values(series)) {
      for (const s of records.slice(cutoff)) {
        assert.ok(s.productivityPay === 0 && s.investment === 0 && s.expansionInvestment === 0 &&
          s.workerPurchases === 0 && Math.abs(s.divertedSales) < 1e-8 &&
          Math.abs(s.incomePurchases - s.repeatPurchases - s.acquisitionPurchases) < 1e-8 &&
          Math.abs(s.householdBalance - records[cutoff-1].householdBalance) < 1e-8 &&
          Math.abs(s.startupInvestment - s.reinvestment - s.startupProfitInvestment) < 1e-8, name)
      }
    }
    if (cases[name]) assert.deepEqual(stats(path.slice(0,60)), statsFromCase(cases[name]))
    if (!overrides && cutoff === 36 && !experiment.householdReserve &&
        Object.keys(experiment).every(k => k.endsWith('Stop'))) assert.deepEqual(stats(path.slice(0,36)), before)
    longRun[name] = Object.fromEntries([35,59,79,99,119,139].map(t => [quarterLabel(t),
      {...stats(path.slice(0,t+1)), ...coverage(path, t, experiment.dedicatedShare)}]))
  }
}
// REQ: QA-5. Test the wage target separately from the speed of convergence.
// Financing foreign bids and allocating repeat orders are separate switches.
if (!verify) {
  const tests = {
    'No P4 channels': noP4,
    'No wage bargaining': {wageAdjustment: 0}, 'No productivity link': {bargainingPower: 0},
    'Persistent labour pressure': {persistentSlack: true},
    'Full productivity link': {bargainingPower: 1}, 'Slow wage adjustment': {wageAdjustment: 0.0625},
    'Fast wage adjustment': {wageAdjustment: 0.25}, 'Stop bonuses in 2035': {bonusStop: 36},
    'No independent entry': {equityShare: 0}, 'Stop new equity in 2035': {equityStop: 36},
    'Limited equity': {equityShare: 0.001}, 'Double equity': {equityShare: 0.01},
    'Slow independent entry': {entrySpeed: 0.1}, 'Fast independent entry': {entrySpeed: 0.5},
    'Independent finance only': {investShare: 0, seedShare: 0, reinvestShare: 0, profitShare: 0, contestShare: 0},
    'No export entry': {exportEntry: false}, 'Fixed sourcing': {serviceWeight: 0},
    'Strong delivery preference': {serviceWeight: 0.9}, 'No productivity pay': {payShare: 0},
  }
  for (const [label, experiment] of Object.entries(tests)) {
    const series = run({...experiment, steps: 140})
    check(series)
    const path = series.USA
    const through2040 = Object.fromEntries(Object.entries(series).map(([code, rows]) => [code, rows.slice(0, 60)]))
    const previous = cases[label]
    record(label, through2040)
    if (previous) assert.deepEqual(cases[label], previous)
    if (experiment.equityStop || experiment.bonusStop) {
      assert.deepEqual(path.slice(0, 36), base.USA.slice(0, 36))
      for (const rows of Object.values(series)) for (const row of rows.slice(36)) {
        assert.equal(experiment.equityStop ? row.independentInvestment : row.productivityPay, 0)
      }
    }
    if (label === 'Independent finance only') {
      for (const rows of Object.values(series)) for (const row of rows) {
        assert.ok(Math.abs(row.newSales - row.independentSales) < 1e-8)
      }
      assert.ok(path.at(-1).independentSales > 0)
    }
    longRun[label] = Object.fromEntries([35,59,79,99,119,139].map(t => [quarterLabel(t),
      {...stats(path.slice(0,t+1)), ...coverage(path, t)}]))
  }
  for (const label of ['No P4 channels', 'No independent entry', 'No export entry', 'Fixed sourcing',
    'Strong delivery preference', 'Independent finance only', 'No wage bargaining', 'Stop new equity in 2035']) {
    foreign(label, run(tests[label], {scope:'USA'}))
  }
  for (const [field, expected] of Object.entries(p3.cases.Default)) {
    assert.equal(cases['No P4 channels'][field], expected, 'P3 default replay ' + field)
  }
}
// DATA-4. Short historical sanity check, never an optimisation target.
// BLS monthly rates through November 2026, averaged within each quarter.
// https://www.bls.gov/charts/employment-situation/civilian-unemployment-rate.htm
const observed = [[4.3,4.3,4.2], [4.1,4.1,4.2], [4.1,4.0]].map(values => sum(values) / values.length)
const error = path => round(sum(observed.map((v, i) => Math.abs(path[i + 1].u - v))) / observed.length)
const mae = { default: error(base.USA), noNews: error(run({}, {newsShift: {}}).USA), flat: error(run({}, {scenarios: []}).USA) }
const results = {cfg, cases, countries, usa, international, mae, longRun}
if (verify) {
  function match(actual, expected, path) {
    if (typeof expected !== 'object') return assert.equal(actual, expected, path)
    for (const key of Object.keys(expected)) match(actual[key], expected[key], path + '.' + key)
  }
  const version = verifyP0 ? 'P0' : verifyP1 ? 'P1' : verifyP2 ? 'P2' : 'P3'
  match(results, verifyP0 ? p0 : verifyP1 ? p1 : verifyP2 ? p2 : p3, version)
  console.log('PASS QA-5 · Reproduced every archived ' + version + ' metric at the recorded precision')
}
else if (process.argv.includes('--json')) console.log(JSON.stringify(results, null, 2))
else {
  console.log('US rates in %, GDP and pay change vs Q1 2026, employment change in millions, below = economies with GDP below baseline.')
  console.log('2026 Q2 to partial Q4 mean absolute error in points', mae)
  console.table(cases, ['peak','when','u','gdp','pay','jobsM','below'])
  console.log('US-only adoption, net job changes in millions by Q4 2040')
  console.table(Object.fromEntries(Object.entries(international).map(([key, rows]) =>
    [key, Object.fromEntries(Object.entries(rows).map(([code, s]) => [code, s.jobsM]))])))
  console.log('US unemployment through 2060, extended diagnostic only')
  console.table(Object.fromEntries(Object.entries(longRun).map(([label, row]) =>
    [label, Object.fromEntries(Object.entries(row).map(([date, s]) => [date, s.u]))])))
}
