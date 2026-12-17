import { COUNTRIES, relativeWage, sectorGdpShares, type Country } from './countries'
import { AI_COST_SHARE, allocateAiPayment, foreignDemand, type OrderResponse } from './foreign'
import { SECTORS, SECTOR_INDEX, type SectorId } from './sectors'
import { ADOPTION_ACCELERATION, SCENARIOS } from './scenarios'
import { hire, initialLabour, layOff, leaveUnfilled } from './labour'
import { newBusiness, separations, staffing, WORK, type WorkParameters } from './work'
import { DEFAULT_RECOVERY, RECOVERY_RULES, expansionOrders, incomeBudget, newMarkets, purchaseBudget, type Recovery, type RecoveryParameters } from './recovery'
import { GROWTH, NORMAL_SPENDING, earnedBudget, failureRate, formation, initialFirms, installFirms, type Firms, type GrowthParameters } from './growth'
import { MARKET, businessOrders, customerOrders, marketShareFor, type MarketParameters } from './market'
import { ENTERPRISE, eligibleEarnings, independentOrders, nextService, supportedRate, type EnterpriseParameters } from './enterprise'

// REQ: TIME-1, TIME-2
export const START_YEAR = 2026
export const END_YEAR = 2040
export const YEARS = END_YEAR - START_YEAR + 1
export const STEPS = YEARS * 4 // quarters
// The initial slider position is independent of the first observation.
export const DEFAULT_T = (2027 - START_YEAR) * 4
export const BASELINE_LABEL = `Q1 ${START_YEAR}`
export const yearOf = (t: number) => START_YEAR + t / 4
export const quarterLabel = (t: number) => `${START_YEAR + Math.floor(t / 4)} Q${(t % 4) + 1}`

const NS = SECTORS.length
const iSW = SECTOR_INDEX.sw
const iBPO = SECTOR_INDEX.bpo
const iCON = SECTOR_INDEX.constr
const iMAN = SECTOR_INDEX.manuf

// REQ: MOD-9. Share of owners' retained automation savings that is invested,
// and where that investment demand goes.
export const INVEST_SHARE = 0.5

// REQ: MOD-15. What owners do with the automation savings they keep.
export type ProfitUse = 'hoard' | 'invest' | 'share'
export const PROFIT_USES: ProfitUse[] = ['hoard', 'invest', 'share']
export const DEFAULT_PROFIT_USE: ProfitUse = 'invest'
// Hoarding owners also keep their margins: only 15% of savings reach prices,
// so cheaper output adds less demand.
const PROFIT_RULES: Record<ProfitUse, { invest: number; toHouseholds: number; ownerSpending: number; prices: number }> = {
  hoard: { invest: 0, toHouseholds: 0, ownerSpending: 0.02, prices: 0.15 },
  invest: { invest: INVEST_SHARE, toHouseholds: 0, ownerSpending: 0.12, prices: 0.4 },
  share: { invest: 0.25, toHouseholds: 0.5, ownerSpending: 0.12, prices: 0.4 },
}
const INVEST_MIX: [number, number][] = [[iCON, 0.3], [iMAN, 0.4], [iSW, 0.3]]
// REQ: MOD-10. Lowest sector wage index.
export const WAGE_FLOOR = 0.85
// REQ: MOD-12. Effect of each point of debt above the start.
const DEBT_DRAG_SPENDING = 0.0003
const DEBT_DRAG_HOUSING = 0.0002

export interface SimConfig {
  scenarios: string[]
  policies: string[]
  speed: number // 0.6 slow, 1 base, 1.5 fast
  newsShift?: Record<string, number> // NEWS-2. Positive quarters move a sector’s curve earlier.
  scope: 'all' | string // 'all' or a country code
  orders?: OrderResponse // REQ: X-6
  recovery?: Recovery // REQ: MOD-18, OUT-12
  growth?: boolean // REQ: OUT-13. Productivity bonuses and startup entry
  market?: boolean // REQ: OUT-14. New runs use current earnings with zero opening funds
  enterprise?: boolean // REQ: OUT-15. Omitted on new simulations, false for P3 replays
  profits?: ProfitUse // MOD-15. Defaults to 'invest'.
}

export interface Snap {
  u: number // unemployment rate, %
  du: number // change vs start, percentage points
  gdp: number // real GDP, index start = 100
  cons: number // consumer spending index
  income: number // cash income index (wages, benefits, remittances, policy dividends)
  house: number // house price index
  wage: number // average wage index
  regularPay: number // average annual pay excluding bonuses, opening index 100
  hourlyPay: number // hourly rate index at the opening employment and pay mix
  deficit: number // budget deficit, % GDP
  debt: number // public debt, % GDP
  laborShare: number // % of national income
  stress: number // 0..100 composite
  credit: number // mortgage/credit stress 0..1
  exportsI: number
  itI: number
  bpoI: number
  remitI: number
  unemployed: number // millions
  E: number[] // employment by sector, millions
  W: number[] // hourly wage index by sector
  // REQ: MOD-16, MOD-17
  hours: number[] // paid hours per employee relative to baseline
  productivity: number[] // effective output capacity per hour for existing products
  unfilled: number[] // cumulative departures without replacement, millions
  newJobs: number[] // jobs currently serving new product lines, millions
  newCapacity: number // installed annual sales capacity, USD bn
  newOrders: number // all bids facing local producers, USD bn/yr
  newSales: number // delivered sales, USD bn/yr
  // REQ: MOD-18, MOD-19. Flows are annualised. Balances are stocks.
  ordinarySales: number // existing sales excluding equipment and the resource block
  divertedSales: number // new output replacing domestic spending
  additionalSales: number // resident purchases above existing demand plus newExports
  newExports: number
  newImports: number
  householdOrders: number // all additional bids by residents, including imports
  availableIncome: number // total owner and worker earmarks for the next quarter
  incomePurchases: number // residents' additional purchases paid from prior income
  // REQ: MOD-20…22. These flows are annualised. Firm counts use a standard
  // launch scale. Startup capacity and sales are subsets of the new lines.
  productivityPay: number
  extraPayroll: number
  workerBudget: number
  workerPurchases: number
  operatingMargin: number
  startupInvestment: number
  allocatedStartup: number // included in both startupInvestment and investment
  reinvestment: number
  deliveredStartup: number
  startupCapacity: number
  startupSales: number
  // REQ: MOD-23, MOD-24. Bids from current regular pay and dedicated
  // production equipment financed from actual additional-sales profits.
  repeatBudget: number
  acquisitionBudget: number
  repeatPurchases: number
  acquisitionPurchases: number
  additionalMargin: number
  profitInvestment: number
  startupProfitInvestment: number // included in profitInvestment and startupInvestment
  deliveredProfitInvestment: number
  deliveredStartupProfit: number // included in deliveredProfitInvestment and deliveredStartup
  // REQ: MOD-26, X-7. Independent suppliers are a subset of all startups.
  independentInvestment: number
  deliveredIndependent: number
  independentCapital: number // current owner earnings eligible for outside equity
  independentCapacity: number
  retiredIndependent: number
  independentSales: number
  independentExports: number
  independentFirms: number
  independentStarts: number
  independentClosures: number
  exportBids: number
  retiredCapacity: number
  activeFirms: number
  startedFirms: number
  closedFirms: number
  householdBalance: number
  businessBalance: number
  expansionInvestment: number // new equipment ordered against capacity gaps
  deliveredExpansion: number
  investment: number // investment ordered out of AI savings, USD bn/yr
  deliveredInvestment: number // supplied equipment and construction, USD bn/yr
  avoidedPay: number // realised labour saving at starting rates, USD bn/yr
  aiCost: number // all providers, USD bn/yr
  swConstructionQuits: number
  A: number[] // share of baseline work newly automated since the first observation
  lostAuto: number[] // cumulative jobs cut because of automation, millions
  lostDemand: number[] // cumulative jobs cut because demand fell
  hired: number[] // cumulative hires, including workers initially unemployed
  swToConstruction: number // gross construction hires from the software displacement group, millions
  swConstructionLayoffs: number // subsequent construction layoffs in that group, millions
  aiPay: number // USD bn/yr paid to foreign AI providers
  aiRent: number // USD bn/yr received from abroad (AI exporters)
  wages: number // REQ: MOD-9. Wage bill, USD bn/yr
  capital: number // capital income, USD bn/yr
  passedOn: number // automation savings passed to households as lower prices or the AI dividend, USD bn/yr
  gdpBn: number // real GDP, USD bn/yr
}

export interface SimEvent {
  t: number
  code: string
  sev: 1 | 2 | 3
  kind: 'automation' | 'labour' | 'demand' | 'housing' | 'fiscal' | 'spillover'
  title: string
  text: string
}

export interface SimResult {
  config: SimConfig
  series: Record<string, Snap[]>
  flows: Record<string, number[][]> // origin sector -> destination sector (or NS = still jobless), millions, at final step
  flowsAt: Record<string, number[][][]> // per step
  events: SimEvent[]
}

interface Static {
  c: Country
  E0: number[]
  wageBill0: number[] // USD bn/yr
  Q0: number[] // value added, USD bn/yr
  QR0: number // natural resource output, USD bn/yr
  LF: number
  U0: number
  YL0: number
  K0: number
  R0: number
  customerMix: number[]
  exportMix: number[]
  tradeX: number // export intensity 0..1
}

function prep(c: Country): Static {
  const LF = c.labor
  const U0 = LF * c.unemp / 100
  const emp = LF - U0
  const E0 = SECTORS.map((s) => emp * c.shares[s.id])
  // REQ: DATA-5. Country pay structure and a resource block without jobs.
  const raw = E0.map((e, i) => e * relativeWage(SECTORS[i], c))
  const rawSum = raw.reduce((a, b) => a + b, 0)
  const YL0 = 0.55 * c.gdp
  const wageBill0 = raw.map((r) => (r / rawSum) * YL0)
  const Q0 = sectorGdpShares(c).map((share) => share * c.gdp)
  // REQ: MOD-17. Allocate both customer budgets and new equipment by
  // baseline consumer exposure. Hiring ease never determines orders.
  const consumer = Q0.map((value, i) => value * SECTORS[i].cons)
  const total = consumer.reduce((a, b) => a + b, 0)
  // REQ: MOD-19. Only tradable products can fill export orders.
  const tradable = consumer.map((v, i) => v * SECTORS[i].trade)
  const exports = tradable.reduce((a, b) => a + b, 0)
  return { c, E0, wageBill0, Q0, customerMix: consumer.map(value => value / total), exportMix: tradable.map(value => value / exports),
    QR0: c.resources * c.gdp, LF, U0, YL0, K0: 0.45 * c.gdp, R0: (c.remit / 100) * c.gdp, tradeX: Math.min(1, c.exportsGdp / 60) }
}

const logistic = (x: number) => 1 / (1 + Math.exp(-x))

// REQ: MOD-1
function adoption(year: number, sc: (typeof SCENARIOS)[number], c: Country, speed: number, shift = 0): number {
  // REQ: NEWS-2. Shift the curve before normalising it to the common opening quarter.
  let lag = (1 - c.ready) * 7
  if (sc.kind === 'physical') {
    const wf = Math.max(0.15, Math.min(1, c.wage / 40))
    lag += (1 - wf) * 6
  }
  const x0 = START_YEAR
  // REQ: MOD-8, MOD-1. Compress the sector rollout but keep readiness delays in
  // calendar years. Keep news shifts in quarters and the simulation clock unchanged.
  const mid = (sc.mid - x0) / ADOPTION_ACCELERATION + lag - shift / 4
  const width = sc.width / ADOPTION_ACCELERATION
  const a = logistic(((year - x0) * speed - mid) / width)
  // REQ: TIME-3. The starting point on this curve is a timing parameter.
  // Only additional automation after the opening observation affects projections.
  const a0 = logistic(-mid / width)
  return Math.max(0, (a - a0) / (1 - a0))
}

// REQ: MOD-4, MOD-6. All inputs are ratios, including excess unemployment.
export function housingStep(house: number, spending: number, excessU: number, debt: number, stimulus: number) {
  const credit = Math.min(0.12, debt * (excessU + 0.3 * Math.max(0, 1 - house)))
  const target = 1 + 1.3 * (spending - 1) - 1.6 * excessU * (0.5 + debt) + 1.5 * stimulus - credit
  return { credit, price: house + 0.12 * (Math.max(0.35, target) - house) }
}

// REQ: QA-1. Offline experiments only. Shared runs always use the published
// defaults. A numeric order response reproduces the former linear sweep.
export type Experiment = Partial<WorkParameters & RecoveryParameters & GrowthParameters & MarketParameters & EnterpriseParameters> & {
  offshore?: number; ceiling?: number; adminCeiling?: number
  investShare?: number; priceGain?: number; exportCredit?: number; profitFactor?: number
  currentPay?: boolean
  spendingStop?: number // QA-2. First quarter without new reserve-financed orders
  reserveStop?: number // QA-3. Stop both opening funds, keep income and existing plant
  incomeStop?: number // end new productivity payments and owner bids, keep capital finance
  recyclePayroll?: boolean // isolate the purchases driven by last quarter's additional sales
  supportStop?: number // first quarter without AI-funded investment, bonuses or owner bids
  launchStop?: number // QA-4. Also stop redirected purchases, worker bids and reserve orders
  marketStop?: number // first quarter without repeat and referral bids
  reinvestStop?: number // QA-4. Switch off all new profit-financed equipment orders
  persistentSlack?: boolean // QA-5. Keep past labour pressure when productivity changes
  bonusStop?: number // QA-5. Withdraw only the non-recurring productivity payment
  equityStop?: number // QA-5. Lasting capacity after independent equity subscriptions cease
  steps?: number // longer diagnostic horizon, never affects shared runs
}

export function simulate(cfg: SimConfig, experiment: Experiment = {}): SimResult {
  const work = { ...WORK, ...experiment }
  const market = cfg.market !== false
  // REQ: MOD-23. Only a deliberate offline counterfactual restores opening funds.
  const recovery = { ...RECOVERY_RULES[cfg.recovery ?? DEFAULT_RECOVERY],
    ...(market ? { householdReserve: 0, businessReserve: 0 } : {}), ...experiment }
  const customers = { ...MARKET, ...experiment,
    marketShare: market && cfg.recovery !== 'switch'
      ? Math.min(work.customerShare, experiment.marketShare ?? marketShareFor(cfg.recovery ?? DEFAULT_RECOVERY)) : 0 }
  const growth = { ...GROWTH, ...experiment }
  const enterprise = cfg.enterprise !== false
  const rules = { ...ENTERPRISE, ...experiment }
  const enabled = cfg.growth !== false
  const steps = experiment.steps ?? STEPS
  const yieldPerDollar = work.launchShare * work.salesPerCapital
  // REQ: MOD-24. Purpose-built equipment is entirely for the new line.
  const dedicatedYield = market && yieldPerDollar > 0 ? work.salesPerCapital * customers.dedicatedShare : 0
  const independentYield = enterprise && yieldPerDollar > 0 ? work.salesPerCapital * customers.dedicatedShare : 0
  const entrantShare = market && enabled ? growth.entryRate : 0
  const keep = 1 - work.depreciation
  const statics = COUNTRIES.map(prep)
  const active = SCENARIOS.filter((s) => cfg.scenarios.includes(s.id))
  const inScope = (code: string) => cfg.scope === 'all' || cfg.scope === code
  const pol = (code: string, id: string) => inScope(code) && cfg.policies.includes(id)
  const use = PROFIT_RULES[cfg.profits ?? DEFAULT_PROFIT_USE]

  // Automation shares depend only on time, so compute them for all countries up front.
  const autoA: Record<string, number[][]> = {}
  for (const s of statics) {
    const rows: number[][] = []
    for (let t = 0; t < steps; t++) {
      const y = yearOf(t)
      const keep = new Array(NS).fill(1)
      if (inScope(s.c.code)) {
        for (const sc of active) {
          const a = adoption(y, sc, s.c, cfg.speed, cfg.newsShift?.[sc.id])
          for (const [sid, ex] of Object.entries(sc.exposure)) {
            const ceiling = sid === 'admin' && experiment.adminCeiling !== undefined ? experiment.adminCeiling : (ex ?? 0) * (experiment.ceiling ?? 1)
            keep[SECTOR_INDEX[sid as SectorId]] *= 1 - ceiling * a
          }
        }
      }
      rows.push(keep.map((k) => 1 - k))
    }
    autoA[s.c.code] = rows
  }

  // Mutable state per country
  type Live = ReturnType<typeof initialLabour> & {
    W: number[]; cons: number; house: number; debtBn: number
    lostAuto: number[]; lostDemand: number[]
    aiRentIn: number; importI: number; lowIdx: number; capacity: number[]; invest: number
    delivered: number; budget: number
    // REQ: MOD-18, MOD-19. Target expansion orders and deliveries by sector.
    householdBalance: number; businessBalance: number; interest: number
    expansion: number[]; finished: number[]
    dedicated: number[]; deliveredDedicated: number[]
    firms: Firms[]
    independents: Firms[]; payTarget: number[]; payTrend: number[]
  }
  const live: Record<string, Live> = {}
  for (const s of statics) {
    live[s.c.code] = {
      ...initialLabour(s.E0, s.U0),
      W: new Array(NS).fill(1),
      cons: 1, house: 1, debtBn: (s.c.govDebt / 100) * s.c.gdp,
      lostAuto: new Array(NS).fill(0), lostDemand: new Array(NS).fill(0),
      aiRentIn: 0, importI: 1, lowIdx: 1, capacity: new Array(NS).fill(0), invest: 0, delivered: 0, budget: 0,
      householdBalance: recovery.householdReserve * s.YL0, businessBalance: recovery.businessReserve * s.c.gdp,
      interest: 0, expansion: new Array(NS).fill(0), finished: new Array(NS).fill(0),
      dedicated: new Array(NS).fill(0), deliveredDedicated: new Array(NS).fill(0),
      firms: SECTORS.map(initialFirms),
      independents: SECTORS.map(initialFirms), payTarget: new Array(NS).fill(1), payTrend: new Array(NS).fill(1),
    }
  }

  const series: Record<string, Snap[]> = Object.fromEntries(statics.map((s) => [s.c.code, []]))
  const flowsAt: Record<string, number[][][]> = Object.fromEntries(statics.map((s) => [s.c.code, []]))
  const events: SimEvent[] = []
  const fired = new Set<string>()
  const service = statics.map(() => 0.5)
  const fire = (key: string, e: SimEvent) => { if (!fired.has(key)) { fired.add(key); events.push(e) } }

  for (let t = 0; t < steps; t++) {
    const launch = t < (experiment.launchStop ?? steps)
    const useReserves = launch && t < (experiment.reserveStop ?? steps)
    const support = launch && t < (experiment.supportStop ?? steps)
    const useMarket = market && t < (experiment.marketStop ?? steps)
    const newIncome = support && t < (experiment.incomeStop ?? steps)
    const prevImport: Record<string, number> = {}
    const prevLow: Record<string, number> = {}
    for (const s of statics) {
      prevImport[s.c.code] = live[s.c.code].importI
      prevLow[s.c.code] = live[s.c.code].lowIdx
    }
    const receipts = { us: 0, china: 0 }

    // REQ: MOD-18, MOD-19. Set all buyer budgets before any producer responds.
    const householdBids = statics.map(({ c }) => {
      const state = live[c.code]
      if (experiment.spendingStop !== undefined && t >= experiment.spendingStop) return 0
      const prev = series[c.code][t-1]
      const earned = launch && prev ? prev.workerBudget : 0
      const regular = prev ? prev.repeatBudget + prev.acquisitionBudget : 0
      const owners = newIncome && prev ? Math.max(0, prev.availableIncome - earned - regular) : 0
      return earned + purchaseBudget(useReserves ? state.householdBalance : 0, owners, state.interest, recovery.drawRate)
        + (useMarket ? regular : 0)
    })
    const markets = newMarkets(householdBids, recovery.importShare, service, enterprise ? rules.serviceWeight : 0)
    const clients: [string, string][] = []
    for (const [countryIndex, s] of statics.entries()) {
      const c = s.c
      const L = live[c.code]
      const A = autoA[c.code][t]
      // REQ: TIME-1, OUT-2. Q1 is an observation, before the first quarter of activity.
      if (t === 0 || !active.length) {
        const zeroes = () => new Array<number>(NS).fill(0)
        series[c.code].push({
          u: c.unemp, du: 0, gdp: 100, cons: 100, income: 100, house: 100, wage: 100, regularPay: 100, hourlyPay: 100,
          deficit: 3, debt: c.govDebt, laborShare: 55, stress: 0, credit: 0,
          exportsI: 100, itI: 100, bpoI: 100, remitI: 100, unemployed: s.U0,
          E: [...s.E0], W: [...L.W], A: [...A], lostAuto: zeroes(), lostDemand: zeroes(), hired: zeroes(),
          hours: [...L.W], productivity: [...L.W], unfilled: zeroes(), newJobs: zeroes(),
          newCapacity: 0, newOrders: 0, newSales: 0, investment: 0, deliveredInvestment: 0, avoidedPay: 0, aiCost: 0,
          ordinarySales: c.gdp - s.QR0, divertedSales: 0, additionalSales: 0, newImports: 0, newExports: 0, householdOrders: 0,
          availableIncome: 0, incomePurchases: 0, repeatBudget: 0, acquisitionBudget: 0,
          repeatPurchases: 0, acquisitionPurchases: 0, additionalMargin: 0,
          profitInvestment: 0, startupProfitInvestment: 0, deliveredProfitInvestment: 0, deliveredStartupProfit: 0,
          independentInvestment: 0, deliveredIndependent: 0, independentCapital: 0,
          independentCapacity: 0, retiredIndependent: 0, independentSales: 0, independentExports: 0,
          independentFirms: 0, independentStarts: 0, independentClosures: 0, exportBids: 0,
          productivityPay: 0, extraPayroll: 0, workerBudget: 0, workerPurchases: 0, operatingMargin: 0,
          startupInvestment: 0, allocatedStartup: 0, reinvestment: 0, deliveredStartup: 0, startupCapacity: 0,
          startupSales: 0, retiredCapacity: 0, activeFirms: 0, startedFirms: 0, closedFirms: 0,
          householdBalance: L.householdBalance, businessBalance: L.businessBalance, expansionInvestment: 0, deliveredExpansion: 0,
          swConstructionQuits: 0, swToConstruction: 0, swConstructionLayoffs: 0, aiPay: 0, aiRent: 0,
          wages: s.YL0, capital: s.K0, passedOn: 0, gdpBn: c.gdp,
        })
        flowsAt[c.code].push(Array.from({ length: NS }, () => new Array<number>(NS + 1).fill(0)))
        continue
      }
      const prevSnap = series[c.code][t - 1]
      const du0 = prevSnap ? Math.max(0, prevSnap.du / 100) : 0
      // REQ: MOD-12. Higher debt raises borrowing costs for households and buyers.
      const debtRise = prevSnap ? Math.max(0, prevSnap.debt - c.govDebt) : 0

      // REQ: X-1, X-2, X-3, X-6
      // Foreign channels (one-quarter lag for trade and remittances)
      const { itI, bpoI, exportsI, remitI, itClients, bpoClients } = foreignDemand(c, t, autoA, prevImport, prevLow, experiment.offshore ?? cfg.orders)
      clients.push([itClients, bpoClients])

      // REQ: POL-1
      // Policy levers
      const sn = pol(c.code, 'safetynet'), rt = pol(c.code, 'retrain'), tx = pol(c.code, 'aitax'), pw = pol(c.code, 'publicworks'), ez = pol(c.code, 'easing')
      const pwBoost = pw ? Math.min(0.18, 2.2 * du0) : 0

      // REQ: MOD-16, MOD-17. Buyers earmark part of the price gain for new
      // products. Remove that budget from existing demand before adding sales.
      const HI0 = s.YL0 + s.R0
      // Only divert viable orders. Unused budgets stay with existing goods.
      // The preceding quarter's realised net savings limit the price rebound.
      const netRate = prevSnap.aiCost > 0
        ? Math.min(1, Math.max(0, prevSnap.avoidedPay - prevSnap.aiCost) * AI_COST_SHARE / ((1 - AI_COST_SHARE) * prevSnap.aiCost))
        : 0
      const extraEquipment = L.expansion.reduce((a, b) => a + b, 0)
      const entrantEquipment = L.firms.reduce((a, firm) => a + firm.ordered, 0)
      const dedicatedEquipment = L.dedicated.reduce((sum, order) => sum + order, 0)
      const independentEquipment = L.independents.reduce((sum, firm) => sum + firm.ordered, 0)
      const totalEquipment = L.invest + extraEquipment + entrantEquipment + dedicatedEquipment + independentEquipment
      const domestic = markets.domestic[countryIndex]
      const foreign = markets.foreign[countryIndex]
      let startedFirms = prevSnap.startedFirms, closedFirms = prevSnap.closedFirms, retiredCapacity = 0
      let independentStarts = prevSnap.independentStarts, independentClosures = prevSnap.independentClosures
      let retiredIndependent = 0
      const plans = SECTORS.map((sec, i) => {
        const { hours, productivity, staffPerUnit } = staffing(A[i], work)
        const xs = sec.trade * s.tradeX
        let d = 1 + sec.cons * (1 - xs) * (L.cons - 1) + xs * (exportsI - 1) + sec.house * (L.house - 1)
        if (i === iSW) d += c.itDep * (itI - 1)
        if (i === iBPO) d += c.itDep * (bpoI - 1)
        if (i === iCON) d += pwBoost
        const equipment = (INVEST_MIX.find(([j]) => i === j)?.[1] ?? 0) * totalEquipment
        d = Math.max(0.25, d)
        const rebound = 1 + sec.rebound * prevSnap.A[i] * netRate * use.prices / 0.4
        const weight = s.customerMix[i]
        // REQ: MOD-18. Only redirected orders take away existing demand.
        // Ration all buyers proportionally when a line is capacity constrained.
        const diverted = launch ? Math.min(weight * L.budget, d * rebound * s.Q0[i]) : 0
        const exportBid = s.exportMix[i] * foreign
        const additional = weight * domestic + exportBid
        const bids = diverted + additional
        // REQ: MOD-21. Remove only closing entrants' remaining capital.
        // Installation follows a prior order and completed equipment delivery.
        const firm = L.firms[i]
        const dedicated = L.deliveredDedicated[i] * dedicatedYield / 4
        const { closed, retired, started } = installFirms(firm, s.Q0[i] / s.E0[i], yieldPerDollar, keep, dedicated * entrantShare)
        // REQ: MOD-26. Separate stock, own exits, one installation within
        // total capacity. Newly financed equipment is specific to this line.
        const independent = L.independents[i]
        const change = installFirms(independent, s.Q0[i] / s.E0[i], independentYield, keep)
        independentStarts += change.started
        independentClosures += change.closed
        retiredIndependent += change.retired
        closedFirms += closed + change.closed
        startedFirms += started + change.started
        retiredCapacity += retired + change.retired
        const line = newBusiness(L.capacity[i] - retired - change.retired, weight * L.delivered + L.finished[i] + firm.delivered, bids,
          L.W[i] * s.wageBill0[i] / s.Q0[i], work, dedicated + independent.delivered * independentYield / 4)
        L.capacity[i] = line.capacity
        const sales = line.sales
        const extraShare = bids ? additional / bids : 0
        const exportShare = bids ? exportBid / bids : 0
        const redirected = sales * (1 - extraShare)
        const ordinary = d * rebound * s.Q0[i] - redirected
        const orders = d * rebound + (equipment - redirected) / s.Q0[i]
        const wageResp = 1 + work.wageResponse * Math.max(0, 1 - L.W[i])
        const legacy = s.E0[i] * staffPerUnit * orders * wageResp
        const extra = sales > 0 ? sales * s.E0[i] / (s.Q0[i] * hours * work.newProductivity) : 0
        const target = legacy + extra
        const { unfilled, layoffs } = separations(L.E[i], target, work)
        leaveUnfilled(L, i, unfilled)
        if (layoffs > 0) {
          const autoGap = Math.max(0, 1 - staffPerUnit * rebound)
          const demGap = Math.max(0, (1 - d) * staffPerUnit * rebound)
          const automation = autoGap + demGap > 0 ? autoGap / (autoGap + demGap) : 0
          layOff(L, i, layoffs)
          L.lostAuto[i] += layoffs * automation
          L.lostDemand[i] += layoffs * (1 - automation)
        }
        return { hours, productivity, target, legacy, extra, orders, equipment, ordinary, sales, extraShare, exportShare,
          viableOrders: line.margin >= work.hurdle ? bids : 0, exportBid }
      })

      // REQ: MOD-2
      // Job search: displaced people flow towards easy-entry sectors
      const U = L.unemployed
      const bar = SECTORS.map((sec) => sec.barrier + (rt && ['health', 'edu', 'constr', 'trans'].includes(sec.id) ? 0.3 : 0))
      const tw = s.E0.map((e, i) => e * bar[i])
      const twSum = tw.reduce((a, b) => a + b, 0)
      const match = rt ? 0.55 : 0.32
      const excess = Math.max(0, U - s.U0)
      const requests = new Array<number>(NS).fill(0)
      for (let i = 0; i < NS; i++) {
        const vac = Math.max(0, plans[i].target - L.E[i])
        const seekers = (excess * tw[i]) / twSum
        // wages: vacancies push up, crowds of applicants push down
        const press = seekers / Math.max(1e-6, L.E[i])
        // REQ: MOD-25. This updates the regular wage for every paid hour,
        // including new products. Only prior delivered output can support it.
        // QA-5. The alternative smooths the same productivity target but
        // only passes through its changes. It never erases earlier wage cuts.
        const reference = experiment.persistentSlack ? L.payTrend[i] : L.W[i]
        const adjustment = enterprise ? rules.wageAdjustment * (L.payTarget[i] - reference) : 0
        if (experiment.persistentSlack) L.payTrend[i] += adjustment
        L.W[i] = Math.max(WAGE_FLOOR, Math.min(1.3, L.W[i] + 0.04 * (vac / L.E[i]) - 0.045 * press * (rt ? 0.7 : 1) + adjustment))
        if (vac <= 0 || U <= 0) continue
        requests[i] = Math.min(vac, U * 0.5, vac * match * (0.5 + bar[i]))
      }
      const requested = requests.reduce((a, b) => a + b, 0)
      const fill = requested > U ? U / requested : 1
      requests.forEach((count, i) => hire(L, i, count * fill))

      // REQ: MOD-16, MOD-17. Staff existing contracts first. Empty vacancies
      // cannot produce output. Only delivered investment becomes equipment.
      let gdp = 0, newSales = 0, delivered = 0, avoidedPay = 0, aiCost = 0
      let ordinarySales = 0, additionalSales = 0, newExports = 0
      let extraPayroll = 0, operatingMargin = 0, startupSales = 0, additionalMargin = 0
      let independentSales = 0, independentExports = 0, newPayroll = 0
      const deliveredValue: number[] = [], sectorSavings: number[] = []
      const utilisation: number[] = []
      const newJobs = plans.map((plan, i) => {
        const jobs = Math.min(plan.extra, Math.max(0, L.E[i] - plan.legacy))
        const supplied = plan.legacy > 0 ? Math.min(1, L.E[i] / plan.legacy) : 1
        const output = plan.orders * supplied
        ordinarySales += plan.ordinary * supplied
        delivered += plan.equipment * supplied
        gdp += s.Q0[i] * output
        const realised = plan.extra > 0 ? plan.sales * jobs / plan.extra : 0
        newSales += realised
        additionalSales += realised * plan.extraShare
        newExports += realised * plan.exportShare
        // REQ: MOD-21, MOD-22. Use actual pay at delivery. Pool profits net
        // of losses. This payroll is already in YL and is never added twice.
        const payroll = s.wageBill0[i] / s.E0[i] * jobs * L.W[i] * plan.hours
        newPayroll += payroll
        const margin = realised * (1 - work.overhead) - payroll
        extraPayroll += payroll * plan.extraShare
        operatingMargin += margin
        additionalMargin += margin * plan.extraShare
        const firm = L.firms[i]
        // REQ: MOD-26. Assign existing plant first call on contracts, then
        // ration the booked orders of both groups by the same staffing rate.
        const independent = L.independents[i]
        const established = Math.max(0, L.capacity[i] - independent.capacity)
        const residual = independent.capacity > 0 && plan.sales > 0
          ? Math.max(0, plan.sales - established) * (realised / plan.sales) : 0
        independentSales += residual
        independentExports += residual * plan.exportShare
        if (established) startupSales += (realised - residual) * firm.capacity / established
        startupSales += residual
        const marginRate = realised > 0 ? margin / realised : 0
        utilisation[i] = realised > 0 && marginRate >= work.hurdle ? Math.min(1, realised / L.capacity[i]) : 0
        firm.exit = failureRate(realised - residual, established, marginRate, work.hurdle, growth)
        independent.exit = failureRate(residual, independent.capacity, marginRate, work.hurdle, growth)

        // Charge providers for tasks used. Only realised hours avoided at
        // equal output can fund investment, discounts and distributions.
        const paid = (L.E[i] - jobs) * plan.hours / s.E0[i]
        const saved = Math.min(output * A[i] * work.conversion, Math.max(0, output - paid))
        // QA-1. Compare opening and current pay valuations at the same provider tariff.
        sectorSavings[i] = saved * s.wageBill0[i] * (experiment.currentPay ? L.W[i] : 1)
        avoidedPay += sectorSavings[i]
        const fee = AI_COST_SHARE * s.wageBill0[i] * A[i] * output
        aiCost += fee
        deliveredValue[i] = s.Q0[i] * output + realised - fee
        return jobs
      })
      gdp += newSales
      // REQ: MOD-19, MOD-21. Suppliers fill all equipment at the same rate.
      // Only completed equipment draws down firms' opening cash balance.
      const fulfillment = totalEquipment > 0 ? Math.min(1, delivered / totalEquipment) : 0
      const deliveredExpansion = extraEquipment * fulfillment
      const deliveredExtra = entrantEquipment * fulfillment
      const deliveredProfitInvestment = dedicatedEquipment * fulfillment
      const deliveredStartupProfit = deliveredProfitInvestment * entrantShare
      const deliveredIndependent = independentEquipment * fulfillment
      for (const firm of L.independents) firm.delivered = firm.ordered * fulfillment
      let deliveredStartup = deliveredExtra + deliveredStartupProfit + deliveredIndependent
      for (const firm of L.firms) {
        firm.delivered = firm.ordered * fulfillment
        firm.funded = firm.allocated * fulfillment
        deliveredStartup += firm.funded
      }
      L.finished = L.expansion.map(v => v * fulfillment)
      L.deliveredDedicated = L.dedicated.map(v => v * fulfillment)
      // Routine deliveries already include each sector's entrant allocation.
      L.delivered = Math.max(0, delivered - deliveredExpansion - deliveredExtra - deliveredProfitInvestment - deliveredIndependent)
      L.businessBalance = Math.max(0, L.businessBalance - deliveredExpansion / 4)
      const hours = plans.map(plan => plan.hours)
      const Unem = L.unemployed
      const u = (Unem / s.LF) * 100
      const du = u - c.unemp

      // REQ: MOD-3
      // Incomes
      let YL = 0
      for (let i = 0; i < NS; i++) YL += (s.wageBill0[i] / s.E0[i]) * L.E[i] * L.W[i] * hours[i]
      const avgWage = s.YL0 / (s.LF - s.U0)
      const rr = Math.min(0.9, c.rr + (sn ? 0.25 : 0))
      const dB = Math.max(0, Unem - s.U0) * avgWage * rr * c.uiCoverage
      const ubi = sn ? 0.07 * s.YL0 * Math.min(1, Math.max(0, du) / 3) : 0
      const aiPay = aiCost * (1 - c.domAI)
      // REQ: MOD-7. Allocate each payment before pooling so an importer cannot pay itself.
      const payment = allocateAiPayment(c.code, aiPay)
      receipts.us += payment.us
      receipts.china += payment.china
      const profit = Math.max(0, avoidedPay - aiCost) * (experiment.profitFactor ?? 1)
      const tax = tx ? 0.3 * profit : 0
      const R = s.R0 * remitI
      // REQ: MOD-9, MOD-15. Owners keep what is not passed on through prices or
      // the dividend, then invest, share or hoard it.
      const retained = Math.max(0, profit - use.prices * profit - tax)
      const invest = support ? (experiment.investShare ?? use.invest) * retained : 0
      const shared = use.toHouseholds * retained
      const priceSavings = use.prices * profit
      const providerExports = L.aiRentIn * (experiment.exportCredit ?? 1)
      gdp += s.QR0 * exportsI + providerExports - aiPay
      // REQ: MOD-20. A non-permanent performance payment, financed only
      // after previously committed transfers and investment. No GDP credit.
      const unallocated = Math.max(0, retained - invest - shared)
      const free = support && cfg.profits !== 'hoard' ? Math.min(unallocated,
        Math.max(0, gdp - YL - priceSavings - tax - shared - invest)) : 0
      const productivityPay = enabled && newIncome && t < (experiment.bonusStop ?? steps) ? growth.payShare * free : 0
      YL += productivityPay
      const HI = YL + dB + ubi + R + tax + shared
      const K = gdp - YL - priceSavings - tax - shared
      // REQ: MOD-26. Protect all AI savings, bonuses and gross surplus from
      // new products. No reserve or forecast profit finances a first sale.
      // Domestic fees stay in GDP, while receipts from abroad arrive one
      // quarter later. Neither belongs in non-AI investor earnings.
      const providerIncome = aiCost - aiPay + providerExports
      const independentCapital = enterprise && launch && t < (experiment.equityStop ?? steps) && growth.entryRate > 0
        ? eligibleEarnings(K - providerIncome, invest + unallocated - productivityPay, newSales - newPayroll,
          Math.max(0.12, use.ownerSpending)) : 0
      // REQ: MOD-19, MOD-21. Entrants can compete for routine capital on
      // proven lines. This changes ownership only. New money requires a gap.
      let allocatedStartup = 0
      const opportunities: number[] = []
      const gaps = plans.map((plan, i) => {
        const firm = L.firms[i]
        const routine = s.customerMix[i] * invest
        firm.allocated = enabled && growth.entryRate > 0 && yieldPerDollar > 0 && plan.viableOrders > 0
          ? routine * growth.contestShare * utilisation[i] : 0
        allocatedStartup += firm.allocated
        const arriving = s.customerMix[i] * L.delivered + L.finished[i] + firm.delivered
        const independent = L.independents[i]
        const surviving = L.capacity[i] - firm.capacity * firm.exit - independent.capacity * independent.exit
        const projected = (surviving * keep + arriving * yieldPerDollar / 4 + L.deliveredDedicated[i] * dedicatedYield / 4 +
          independent.delivered * independentYield / 4) * keep +
          routine * yieldPerDollar / 4
        opportunities[i] = Math.max(0, plan.viableOrders - (rules.exportEntry ? 0 : plan.exportBid) - projected)
        return Math.max(0, plan.viableOrders - projected)
      })
      const equity = independentOrders(opportunities, independentCapital, independentYield, rules)
      const independentInvestment = equity.investment
      const pending = gaps.map((gap, i) => {
        L.independents[i].ordered = equity.orders[i]
        return Math.max(0, gap - equity.orders[i] * independentYield / 4)
      })
      // REQ: MOD-24. Deduct dedicated orders from both the unmet capacity
      // and the profit pool before allocating any P2 or P1 investment.
      const reinvest = t < (experiment.reinvestStop ?? steps)
      const expansion = businessOrders(pending, additionalMargin, operatingMargin, K - invest - independentInvestment,
        reinvest ? dedicatedYield : 0, customers)
      L.dedicated = expansion.orders
      const profitInvestment = expansion.investment
      const startupProfitInvestment = entrantShare * profitInvestment
      const unmet = pending.map((gap, i) => Math.max(0, gap - L.dedicated[i] * dedicatedYield / 4))
      const entry = formation(unmet, free - productivityPay, reinvest ? operatingMargin - profitInvestment : 0,
        enabled ? Math.max(0, K - invest - profitInvestment - independentInvestment) : 0, yieldPerDollar, growth)
      const seed = entry.investment - entry.reinvestment
      const remaining = unmet.map((gap, i) => {
        L.firms[i].ordered = entry.orders[i]
        return Math.max(0, gap - entry.orders[i] * yieldPerDollar / 4)
      })
      L.expansion = expansionOrders(remaining, useReserves ? L.businessBalance : 0, recovery.buildRate, yieldPerDollar)
      const expansionInvestment = L.expansion.reduce((a, b) => a + b, 0)
      // REQ: MOD-3, MOD-6
      // Spending: wages and transfers, plus part of the automation savings passed on as lower prices
      // REQ: MOD-9. Lower prices raise what the same spending buys, in full.
      const realInc = HI / HI0
      const priceGain = (experiment.priceGain ?? 1) * priceSavings / HI0
      const spendable = K - invest - entry.investment - profitInvestment - independentInvestment
      const capInc = spendable / s.K0
      // REQ: MOD-18. Owner income earmarked here would otherwise be saved.
      // The Hoarded setting keeps all such cash out of the new product market.
      const ownerBudget = cfg.profits === 'hoard' || !newIncome ? 0 :
        incomeBudget(spendable - s.K0, unallocated - productivityPay - seed, use.ownerSpending, recovery.incomeShare)
      const workerBudget = launch && enabled && cfg.recovery !== 'switch'
        ? earnedBudget(productivityPay, experiment.recyclePayroll === false ? 0 : extraPayroll,
          growth.workerShare, work.customerShare) : 0
      const availableIncome = ownerBudget + workerBudget
      // REQ: MOD-25. Deduct claims on the productivity gain in proportion
      // to hours saved at their payroll value. Regular pay is already in YL.
      const claims = priceSavings + tax + shared + invest + productivityPay + seed + ownerBudget
      if (enterprise) for (let i = 0; i < NS; i++) {
        const paid = L.E[i] * hours[i] / s.E0[i]
        const net = deliveredValue[i] - (avoidedPay > 0 ? claims * sectorSavings[i] / avoidedPay : 0)
        L.payTarget[i] = supportedRate(net, s.Q0[i] * paid, s.wageBill0[i] * paid, rules.bargainingPower, rules.payrollMargin)
      }
      // Central banks cut rates automatically as unemployment rises; the easing policy goes further.
      const stim = Math.min(0.05, 0.6 * Math.max(0, du / 100)) * (ez ? 1.8 : 1)
      const capGain = capInc - 1
      const consTarget = 1 + NORMAL_SPENDING * (realInc - 1) + priceGain + (capGain > 0 ? use.ownerSpending : 0.12) * capGain - 0.5 * Math.max(0, du / 100) + 0.4 * stim -
        DEBT_DRAG_SPENDING * debtRise
      L.cons += 0.35 * (consTarget - L.cons)
      const newOrders = (launch ? L.budget : 0) + domestic + foreign
      L.budget = launch ? L.budget + 0.35 * (priceGain * HI0 * work.customerShare - L.budget) : 0
      // REQ: MOD-18. Interest follows demonstrated time savings over several
      // quarters. Willingness to pay cannot replenish either funding source.
      L.interest += 0.25 * (avoidedPay * work.customerShare - L.interest)

      // REQ: MOD-4, MOD-5
      const { credit, price } = housingStep(L.house, L.cons, Math.max(0, du / 100), c.hhDebt / 100, stim - DEBT_DRAG_HOUSING * debtRise)
      L.house = price

      // REQ: MOD-5
      // GDP, government
      const gdpI = gdp / c.gdp
      const dRev = 0.3 * (YL - s.YL0) + 0.22 * (K - s.K0) + tax
      const programs = (rt ? 0.003 * c.gdp * Math.min(1, Math.max(0, du) / 2) : 0) + (pw ? pwBoost * s.Q0[iCON] : 0)
      const dSpend = dB + ubi + tax + programs
      const deficit = 3 + ((dSpend - dRev) / gdp) * 100
      // REQ: MOD-12. Baseline nominal growth keeps the 3% deficit's debt ratio stable.
      L.debtBn += ((deficit - 3) / 100) * gdp / 4
      const debt = (L.debtBn / gdp) * 100

      // Indexes other countries read next quarter
      L.importI = Math.pow(Math.max(0.3, L.cons), 1.2) * Math.pow(Math.max(0.3, gdpI), 0.3)
      let lowNow = 0, low0 = 0
      SECTORS.forEach((sec, i) => { if (sec.lowSkill) { lowNow += L.E[i] * L.W[i] * hours[i]; low0 += s.E0[i] } })
      L.lowIdx = lowNow / low0

      // REQ: OUT-1, OUT-2. Moving into lower-paid work changes mean earnings too.
      const wage = YL / L.E.reduce((a, b) => a + b, 0) / avgWage
      const regularPay = 100 * (YL - productivityPay) / L.E.reduce((a, b) => a + b, 0) / avgWage
      const hourlyPay = 100 * L.W.reduce((total, w, i) => total + w * s.wageBill0[i], 0) / s.YL0
      const laborShare = (YL / (YL + K)) * 100
      L.invest = invest
      const snap: Snap = {
        u, du, gdp: gdpI * 100, cons: L.cons * 100, income: (HI / HI0) * 100, house: L.house * 100, wage: wage * 100, deficit, debt, laborShare, stress: 0, credit,
        exportsI: exportsI * 100, itI: itI * 100, bpoI: bpoI * 100, remitI: remitI * 100,
        regularPay, hourlyPay, unemployed: Unem, E: [...L.E], W: [...L.W], A: [...A],
        lostAuto: [...L.lostAuto], lostDemand: [...L.lostDemand], hired: [...L.hired], aiPay, aiRent: L.aiRentIn,
        hours, productivity: plans.map(plan => plan.productivity), unfilled: [...L.unfilled],
        newJobs, newCapacity: L.capacity.reduce((a, b) => a + b, 0), newSales, newOrders,
        ordinarySales, divertedSales: newSales - additionalSales, additionalSales, newExports, newImports: 0,
        householdOrders: householdBids[countryIndex], householdBalance: L.householdBalance, businessBalance: L.businessBalance,
        availableIncome, incomePurchases: 0,
        productivityPay, extraPayroll, workerBudget, workerPurchases: 0, operatingMargin,
        repeatBudget: 0, acquisitionBudget: 0, repeatPurchases: 0, acquisitionPurchases: 0, additionalMargin,
        profitInvestment, startupProfitInvestment, deliveredProfitInvestment, deliveredStartupProfit,
        independentInvestment, deliveredIndependent, independentCapital, independentSales, independentExports,
        independentCapacity: L.independents.reduce((a, f) => a + f.capacity, 0), retiredIndependent,
        independentStarts, independentClosures, independentFirms: L.independents.reduce((a, f) => a + f.active, 0), exportBids: foreign,
        startupInvestment: entry.investment + allocatedStartup + startupProfitInvestment + independentInvestment,
        allocatedStartup, reinvestment: entry.reinvestment, deliveredStartup,
        startupCapacity: L.firms.reduce((a, f, i) => a + f.capacity + L.independents[i].capacity, 0), startupSales, retiredCapacity,
        activeFirms: L.firms.reduce((a, f, i) => a + f.active + L.independents[i].active, 0), startedFirms, closedFirms,
        expansionInvestment, deliveredExpansion,
        investment: invest, deliveredInvestment: delivered, avoidedPay, aiCost,
        swConstructionQuits: L.swConstructionQuits, swToConstruction: L.swToConstruction, swConstructionLayoffs: L.swConstructionLayoffs,
        wages: YL, capital: K, passedOn: priceSavings + tax + shared, gdpBn: gdp,
      }
      series[c.code].push(snap)
      flowsAt[c.code].push(L.flows.map(row => [...row]))
    }

    // REQ: MOD-18, MOD-19. Settle the very same shipments on both sides.
    // Imports are resident spending and foreign output. Keep this explicit
    // demand out of the legacy spending and trade multipliers.
    if (t && active.length) {
      const imports = markets.settle(statics.map(s => series[s.c.code][t].newExports))
      statics.forEach((s, i) => {
        const state = live[s.c.code]
        const row = series[s.c.code][t]
        row.newImports = imports[i]
        service[i] = nextService(service[i], row.exportBids, row.newExports)
        const spending = row.additionalSales - row.newExports + row.newImports
        const prev = series[s.c.code][t - 1]
        // REQ: MOD-23. Ration regular buyers in proportion to actual
        // deliveries. Preserve P2's funding order for the other purchases.
        const fill = useMarket && row.householdOrders > 0 ? Math.min(1, spending / row.householdOrders) : 0
        row.repeatPurchases = fill * prev.repeatBudget
        row.acquisitionPurchases = fill * prev.acquisitionBudget
        const regular = row.repeatPurchases + row.acquisitionPurchases
        const otherIncome = newIncome ? Math.max(0, prev.availableIncome - (prev.repeatBudget + prev.acquisitionBudget))
          : launch ? prev.workerBudget : 0
        row.workerPurchases = launch ? Math.min(Math.max(0, spending - regular), prev.workerBudget) : 0
        row.incomePurchases = Math.min(spending, regular + otherIncome)
        if (useMarket) {
          const regularPay = row.wages - row.productivityPay - row.extraPayroll
          const next = customerOrders(spending, regularPay, customers)
          row.repeatBudget = next.repeat
          row.acquisitionBudget = next.acquisition
          row.availableIncome += next.repeat + next.acquisition
        }
        state.householdBalance = Math.max(0, state.householdBalance - (spending - row.incomePurchases) / 4)
        row.householdBalance = state.householdBalance
        row.cons += 100 * spending / (s.YL0 + s.R0)
        // REQ: OUT-4, OUT-7. The event feed and stress use final spending.
        row.stress = Math.max(0, Math.min(100,
          6 * Math.max(0, row.du) + 0.8 * Math.max(0, 100 - row.wage) + 0.4 * Math.max(0, 100 - row.house) +
          0.8 * Math.max(0, 55 - row.laborShare) + 0.4 * Math.max(0, 100 - row.cons)))
        detect(t, s, row, series[s.c.code][t - 1], fire, ...clients[i])
      })
    }

    // REQ: MOD-7
    // AI services are sold mostly by US and Chinese firms: their revenue arrives next quarter.
    live.USA.aiRentIn = receipts.us
    live.CHN.aiRentIn = receipts.china
  }

  const flows: Record<string, number[][]> = {}
  for (const code of Object.keys(flowsAt)) flows[code] = flowsAt[code][steps - 1]
  events.sort((a, b) => a.t - b.t || b.sev - a.sev)
  return { config: cfg, series, flows, flowsAt, events }
}

const fmtM = (m: number) => m >= 1 ? `${m.toFixed(1)}M` : m >= 0.01 ? `${Math.round(m * 1000)}k` : Math.round(m * 1e6).toLocaleString('en-US')

// REQ: OUT-4
function detect(t: number, s: Static, n: Snap, p: Snap | undefined, fire: (k: string, e: SimEvent) => void, itClients: string, bpoClients: string) {
  const c = s.c
  const code = c.code
  const sev = (x: number, a: number, b: number): 1 | 2 | 3 => (x >= b ? 3 : x >= a ? 2 : 1)

  // 1. Direct automation losses per sector
  SECTORS.forEach((sec, i) => {
    const drop = 1 - n.E[i] / s.E0[i]
    for (const th of [0.1, 0.25, 0.4]) {
      if (drop >= th && n.lostAuto[i] > n.lostDemand[i] && s.E0[i] > 0.05) {
        fire(`${code}-auto-${sec.id}-${th}`, {
          t, code, sev: sev(th, 0.25, 0.4), kind: 'automation',
          title: `${sec.name} jobs down ${Math.round(drop * 100)}%`,
          text: `The model attributes ${fmtM(n.lostAuto[i])} job cuts in this sector to automation so far. Hires and departures left unfilled also affect the net change.`,
        })
      }
    }
  })

  // REQ: G-2. These are moves, so repeated job changes are possible.
  if (n.swToConstruction >= 0.001) fire(`${code}-switch`, {
    t, code, sev: 1, kind: 'labour', title: 'From software to construction',
    text: `Construction has recorded ${fmtM(n.swToConstruction)} hires from people first displaced in software. New openings and layoffs can happen in the same quarter.`,
  })
  if (n.swConstructionLayoffs >= 0.0001) fire(`${code}-repeat`, {
    t, code, sev: 2, kind: 'labour', title: 'A second job loss in construction',
    text: `Construction has recorded ${fmtM(n.swConstructionLayoffs)} layoffs among people first displaced in software. They return to the job search pool.`,
  })

  // 2. Career switchers crowd into easy-entry sectors and push wages down
  for (const id of ['constr', 'hosp', 'retail', 'trans'] as SectorId[]) {
    const i = SECTOR_INDEX[id]
    const wd = 1 - n.W[i]
    for (const th of [0.04, 0.1, 0.18]) {
      if (wd >= th) {
        fire(`${code}-wage-${id}-${th}`, {
          t, code, sev: sev(th, 0.1, 0.18), kind: 'labour',
          title: `${SECTORS[i].name} wages fall ${Math.round(wd * 100)}%`,
          text: `More applicants compete for openings in this sector. The model lowers pay when that pressure outweighs demand for staff.`,
        })
      }
    }
  }

  // 3. Spending falls and second-round layoffs hit
  const cd = 1 - n.cons / 100
  for (const th of [0.03, 0.07, 0.12]) {
    if (cd >= th) fire(`${code}-cons-${th}`, {
      t, code, sev: sev(th, 0.07, 0.12), kind: 'demand',
      title: `Consumer spending down ${Math.round(cd * 100)}%`,
      text: `Lower spending reduces demand for shops, restaurants and other services in the following quarter.`,
    })
  }
  for (const id of ['hosp', 'retail', 'constr', 'media'] as SectorId[]) {
    const i = SECTOR_INDEX[id]
    for (const th of [0.05, 0.12, 0.2]) {
      if (n.lostDemand[i] / s.E0[i] >= th) fire(`${code}-dem-${id}-${th}`, {
        t, code, sev: sev(th, 0.12, 0.2), kind: 'demand',
        title: `${SECTORS[i].short}: ${fmtM(n.lostDemand[i])} jobs lost to falling demand`,
        text: id === 'constr'
          ? 'The model links demand for builders to housing prices and spending. These cuts count layoffs, including repeat job losses.'
          : `These cuts reflect weaker demand for ${SECTORS[i].short.toLowerCase()} work. Direct automation cuts are counted separately.`,
      })
    }
  }

  // 4. Housing
  const hd = 1 - n.house / 100
  for (const th of [0.05, 0.12, 0.2, 0.3]) {
    if (hd >= th) fire(`${code}-house-${th}`, {
      t, code, sev: sev(th, 0.12, 0.2), kind: 'housing',
      title: `House prices down ${Math.round(hd * 100)}%`,
      text: `Spending and employment affect how much buyers can afford. Household debt (${c.hhDebt}% of GDP) amplifies the effect of job losses on prices.`,
    })
  }
  if (n.credit > 0.06 && (!p || p.credit <= 0.06)) fire(`${code}-credit`, {
    t, code, sev: 2, kind: 'housing', title: 'Housing credit stress rises',
    text: 'The model’s credit stress indicator exceeds 0.06, adding downward pressure to house prices.',
  })

  // 5. Government
  for (const th of [6, 9, 12]) {
    if (n.deficit >= th) fire(`${code}-def-${th}`, {
      t, code, sev: sev(th, 9, 12), kind: 'fiscal',
      title: `Budget deficit reaches ${n.deficit.toFixed(1)}% of GDP`,
      text: 'The deficit reflects changes in tax receipts, benefits and policy spending relative to GDP.',
    })
  }
  for (const th of [2, 5, 8]) {
    if (n.du >= th) fire(`${code}-u-${th}`, {
      t, code, sev: sev(th, 5, 8), kind: 'labour',
      title: `Unemployment hits ${n.u.toFixed(1)}%`,
      text: `${fmtM(n.unemployed)} people are seeking work. The rate is ${n.du.toFixed(1)} points above ${BASELINE_LABEL}.`,
    })
  }

  // REQ: X-6. Report expansion as well as substitution.
  if (c.itDep >= 0.3) {
    for (const th of [0.03, 0.1, 0.25, 0.4]) {
      if (n.itI / 100 - 1 >= th) fire(`${code}-it-growth-${th}`, {
        t, code, sev: 1, kind: 'spillover',
        title: `Outsourced IT orders up ${Math.round(n.itI - 100)}%`,
        text: `Clients in ${itClients} commission more software projects than they automate.`,
      })
      if (n.bpoI / 100 - 1 >= th) fire(`${code}-support-growth-${th}`, {
        t, code, sev: 1, kind: 'spillover',
        title: `Support orders up ${Math.round(n.bpoI - 100)}%`,
        text: `Clients in ${bpoClients} expand outsourced support as costs fall.`,
      })
      if (1 - n.itI / 100 >= th) fire(`${code}-it-${th}`, {
        t, code, sev: sev(th, 0.25, 0.4), kind: 'spillover',
        title: `Outsourced IT orders down ${Math.round(100 - n.itI)}%`,
        text: `Clients in ${itClients} automate software work. The model assigns ${Math.round(c.itDep * 100)}% of local IT work to all foreign clients combined.`,
      })
      if (1 - n.bpoI / 100 >= th && c.shares.bpo > 0.012) fire(`${code}-bpo-${th}`, {
        t, code, sev: sev(th, 0.25, 0.4), kind: 'spillover',
        title: `Call-centre contracts down ${Math.round(100 - n.bpoI)}%`,
        text: `Clients in ${bpoClients} automate support work, reducing orders for outsourced services.`,
      })
    }
  }
  for (const th of [0.03, 0.07, 0.12]) {
    if (1 - n.exportsI / 100 >= th && c.exportsGdp > 20) fire(`${code}-x-${th}`, {
      t, code, sev: sev(th, 0.07, 0.12), kind: 'spillover',
      title: `Export demand down ${Math.round(100 - n.exportsI)}%`,
      text: 'Foreign buyers reduced their combined demand for imports last quarter. Their shares determine the change in export orders.',
    })
  }
  if (c.remit >= 2) for (const th of [0.04, 0.1]) {
    if (1 - n.remitI / 100 >= th) fire(`${code}-rem-${th}`, {
      t, code, sev: sev(th, 0.04, 0.1) as 1 | 2 | 3, kind: 'spillover',
      title: `Remittances down ${Math.round(100 - n.remitI)}%`,
      text: `Remittances follow pay and employment in sending countries. They start at ${c.remit}% of local GDP.`,
    })
  }
}
