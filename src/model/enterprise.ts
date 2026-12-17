// REQ: MOD-25, MOD-26, X-7. Scenario assumptions. Cash flows are USD bn/year.
export const ENTERPRISE = {
  wageAdjustment: 0.125, // quarterly adjustment towards the supported hourly rate
  bargainingPower: 0.5,  // share of changes in net output per hour transmitted to pay
  payrollMargin: 0.05,  // reserve in the wage target, separate from new-line viability
  equityShare: 0.005,    // current non-AI capital earnings offered to independent suppliers
  entrySpeed: 0.25,      // share of projected unmet orders targeted each quarter
  exportEntry: true,     // let viable foreign bids support initial equipment orders
  serviceWeight: 0.5,    // influence of delivery history on the next import allocation
}
export type EnterpriseParameters = typeof ENTERPRISE

// REQ: MOD-25. Compare net output per paid hour with the same sector at
// opening prices. Preserve a margin after pay. A target is a level, never
// a percentage added again each quarter. Hiring pressure acts separately.
export function supportedRate(netOutput: number, normalOutput: number, normalPayroll: number,
  power: number, hurdle: number) {
  if (normalOutput <= 0 || normalPayroll <= 0) return 1
  const target = 1 + power * (netOutput / normalOutput - 1)
  const affordable = (1 - hurdle) * netOutput / normalPayroll
  return Math.max(0, Math.min(target, affordable))
}

// REQ: MOD-26. Equity is subscribed out of this quarter's other operating
// earnings. Exclude all the new lines' gross surplus and all unspent AI
// savings before protecting ordinary owner spending.
export function eligibleEarnings(capital: number, aiClaims: number, newSurplus: number, ownerShare: number) {
  return Math.max(0, capital - Math.max(0, aiClaims) - Math.max(0, newSurplus)) * (1 - ownerShare)
}

export function independentOrders(gaps: number[], earnings: number, yieldPerDollar: number, p: EnterpriseParameters) {
  const total = gaps.reduce((sum, gap) => sum + gap, 0)
  const target = yieldPerDollar > 0 ? total * 4 * p.entrySpeed / yieldPerDollar : 0
  const investment = Math.min(target, Math.max(0, earnings) * p.equityShare)
  const orders = gaps.map(gap => total > 0 ? gap / total * investment : 0)
  return { investment, orders }
}

// REQ: X-7. One seller's recent export fill rate influences its share of
// future bids. A quarter without a foreign bid carries no new evidence.
export function nextService(previous: number, bids: number, exports: number) {
  return bids > 0 ? previous + 0.25 * (Math.max(0, Math.min(1, exports / bids)) - previous) : previous
}
