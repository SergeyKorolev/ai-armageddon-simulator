// REQ: MOD-18, MOD-19, OUT-12. These are scenarios, not measured saving rates.
// Stocks are USD bn. Orders, sales and equipment flows are USD bn per year.
import { COUNTRIES } from './countries'
import { tradeDestinations } from './foreign'

export const RECOVERIES = ['switch', 'moderate', 'strong'] as const
export type Recovery = typeof RECOVERIES[number]
export const DEFAULT_RECOVERY: Recovery = 'moderate'

export interface RecoveryParameters {
  householdReserve: number // initial share of annual payroll
  businessReserve: number // initial share of annual GDP
  incomeShare: number // maximum share of otherwise saved incremental owner income
  drawRate: number // maximum annual purchases / remaining household reserve
  buildRate: number // fraction of projected capacity shortage addressed each quarter
  importShare: number // share of additional orders placed abroad
}

export const RECOVERY_RULES: Record<Recovery, RecoveryParameters> = {
  switch: { householdReserve: 0, businessReserve: 0, incomeShare: 0, drawRate: 0, buildRate: 0, importShare: 0 },
  moderate: { householdReserve: 0.2, businessReserve: 0.03, incomeShare: 0.25, drawRate: 0.1, buildRate: 0.25, importShare: 0.15 },
  strong: { householdReserve: 0.4, businessReserve: 0.06, incomeShare: 0.50, drawRate: 0.2, buildRate: 0.5, importShare: 0.15 },
}

// REQ: MOD-18. Only positive incremental capital income after investment
// qualifies. Ring-fence ordinary owner spending, then also cap by unallocated
// automation profits. The next quarter's unused allocation lapses into saving.
export function incomeBudget(extraIncome: number, cash: number, spendingRate: number, share: number) {
  const available = Math.max(0, Math.min(extraIncome, cash) - spendingRate * Math.max(0, extraIncome))
  return available * share
}

// REQ: MOD-18. A proxy for willingness to buy new products is the value of
// effective hours already saved. It sets an order ceiling, never a cash inflow.
// Unspent balances persist. A consumer cannot spend the same savings twice.
export function purchaseBudget(reserve: number, income: number, interest: number, rate: number) {
  return Math.min(income + Math.min(4, rate) * reserve, interest)
}

// REQ: MOD-19. Use each supplier's baseline export volume and destination
// weights as a proxy for sourcing. Normalise from the buyer's side, including
// the GDP-weighted residual used by existing trade. Exclude domestic sellers.
const suppliers = COUNTRIES.map(c => ({
  volume: c.gdp * c.exportsGdp / 100,
  destinations: new Map(tradeDestinations(c.code)),
}))
const sourcing = COUNTRIES.map(buyer => {
  const values = suppliers.map(s => s.volume * (s.destinations.get(buyer.code) ?? 0))
  const total = values.reduce((a, b) => a + b, 0)
  return values.map(v => v / total)
})

// One pool per seller. All buyers of its exports face the same fill rate.
// The buyer pays only for deliveries. No second export or import multiplier.
export function newMarkets(budgets: number[], importShare: number, service?: number[], serviceWeight = 0) {
  // REQ: X-7. Reallocate only the fixed import envelope. Use the same
  // shares to place orders and to charge buyers for filled shipments.
  const weights = service && serviceWeight > 0 ? sourcing.map(row => {
    const scores = row.map((weight, seller) => weight * (1 + serviceWeight * (2 * service[seller] - 1)))
    const total = scores.reduce((sum, score) => sum + score, 0)
    return total > 0 ? scores.map(score => score / total) : row
  }) : sourcing
  const foreign = budgets.map(() => 0)
  const domestic = budgets.map((amount, buyer) => {
    if (amount === 0 || importShare === 0) return amount
    const abroad = amount * importShare
    weights[buyer].forEach((weight, seller) => { foreign[seller] += abroad * weight })
    return amount - abroad
  })
  function settle(exports: number[]) {
    const fills = exports.map((amount, i) => foreign[i] > 0 ? amount / foreign[i] : 0)
    return budgets.map((amount, i) => amount === 0 || importShare === 0 ? 0 :
      amount * importShare * weights[i].reduce((total, w, j) => total + w * fills[j], 0))
  }
  return { domestic, foreign, settle }
}

// REQ: MOD-19. Estimate unmet viable orders at installation, including
// depreciation, deliveries waiting to be installed and planned AI investment.
// An order placed today can raise capacity in two quarters at the earliest.
export function expansionOrders(
  gaps: number[], balance: number, buildRate: number, capacityPerDollar: number,
) {
  const gap = gaps.reduce((a, b) => a + b, 0)
  if (gap <= 0 || balance <= 0 || capacityPerDollar <= 0) return gaps.map(() => 0)
  const amount = Math.min(4 * balance, gap * buildRate * 4 / capacityPerDollar)
  return gaps.map(g => amount * g / gap)
}
