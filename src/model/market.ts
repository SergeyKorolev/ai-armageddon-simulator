// REQ: MOD-23, MOD-24. Illustrative quarterly behaviour. Orders, earnings
// and sales are annual rates in USD bn. No opening asset or loan is implied.
import { NORMAL_SPENDING } from './growth'
import type { Recovery } from './recovery'

export const MARKET = {
  retention: 0.90,       // fraction of last quarter's filled purchases renewed
  acquisition: 0.25,     // referrals per delivered dollar before saturation
  marketShare: 0.03,     // maximum share of regular pay offered to these products
  profitShare: 0.65,     // available fraction of operating profit on extra sales
  expansionRate: 0.80,   // share of the viable two-quarter capacity gap targeted
  dedicatedShare: 1,     // share of targeted investment that equips these products
}
export type MarketParameters = typeof MARKET

export function marketShareFor(recovery: Recovery) {
  return recovery === 'switch' ? 0 : MARKET.marketShare * (recovery === 'strong' ? 2 : 1)
}

// REQ: MOD-23. Model customers in dollars of repeat business. Referrals
// require a satisfied buyer, and disappear as the reachable market fills.
// The current paycheck is the budget. The sale only signals product appeal.
export function customerOrders(paid: number, regularPay: number, p: MarketParameters) {
  const limit = Math.max(0, regularPay) * Math.min(1 - NORMAL_SPENDING, p.marketShare)
  const buyers = Math.max(0, paid)
  const repeat = Math.min(limit, p.retention * buyers)
  const reach = limit > 0 ? Math.max(0, 1 - buyers / limit) : 0
  const acquisition = Math.min(limit - repeat, buyers * p.acquisition * reach)
  return { repeat, acquisition }
}

// REQ: MOD-24. Targeted equipment goes entirely to the products ordered.
// Operating losses reduce pooled funds. Sales replacing other purchases
// cannot supply dedicated finance. No capital is installed on commitment.
export function businessOrders(
  gaps: number[], additionalMargin: number, totalMargin: number, freeCapital: number,
  salesPerCapital: number, p: MarketParameters,
) {
  const total = gaps.reduce((sum, gap) => sum + gap, 0)
  const cash = Math.max(0, Math.min(freeCapital, totalMargin, p.profitShare * additionalMargin))
  const target = salesPerCapital > 0 ? p.expansionRate * total * 4 / salesPerCapital : 0
  const investment = Math.min(cash, target)
  return { investment, orders: gaps.map(gap => total > 0 ? investment * gap / total : 0) }
}
