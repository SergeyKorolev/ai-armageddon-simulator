// REQ: MOD-20…22. Illustrative rates. Money flows are in USD bn/year.
// The app's switch removes all three channels together for P1 replay.
export const GROWTH = {
  payShare: 0.5,         // paid from unallocated net automation savings
  workerShare: 0.2,      // fraction of eligible earnings spent on extra products
  seedShare: 0.25,       // fraction of remaining automation cash offered to entrants
  reinvestShare: 0.35,   // fraction of realised new-product margin offered to entrants
  entryRate: 0.25,       // fraction of viable capacity shortfall targeted per quarter
  contestShare: 0.25,    // maximum entrant share of routine investment on proven lines
  exitRate: 0.01,        // quarterly exit rate even at full utilisation
  distressExit: 0.20,    // extra exit rate for losses or idle plant
}
export type GrowthParameters = typeof GROWTH
export const NORMAL_SPENDING = 0.65
export const EMPLOYEES_AT_LAUNCH = 10

// REQ: MOD-22. Ordinary demand already responds to 65% of earnings.
// The new-product budget comes only from the portion otherwise saved.
// Earmarks last a single quarter. Unfilled bids never become sales.
export function earnedBudget(pay: number, extraPayroll: number, share: number, interest: number) {
  return Math.min(1 - NORMAL_SPENDING, share, interest) * (pay + extraPayroll)
}

// REQ: MOD-21. Entry has a separate capital account within new product
// capacity. Capacity decays with equipment age. A business closes only on
// exit, which removes its remaining equipment before depreciation.
export function initialFirms() {
  // Allocated / funded are subsets of routine orders / deliveries.
  // Ordered / delivered are financed separately against projected shortages.
  return { capacity: 0, active: 0, exit: 0, ordered: 0, delivered: 0, allocated: 0, funded: 0 }
}
export type Firms = ReturnType<typeof initialFirms>

export function installFirms(book: Firms, outputPerMillion: number, yieldPerDollar: number, keep: number, dedicatedCapacity = 0) {
  const closed = book.active * book.exit
  const retired = book.capacity * book.exit
  const installed = (book.delivered + book.funded) * yieldPerDollar / 4 + dedicatedCapacity
  const started = installed / (EMPLOYEES_AT_LAUNCH * outputPerMillion / 1e6)
  book.active = book.active - closed + started
  book.capacity = (book.capacity - retired) * keep + installed
  return { closed, retired, started }
}

// REQ: MOD-21. A failed margin test or empty order book raises next
// quarter's exits. Reassigned incumbents and entrants face the same prices.
export function failureRate(sales: number, capacity: number, margin: number, hurdle: number, p: GrowthParameters) {
  const viable = margin >= hurdle && capacity > 0
  const utilisation = viable ? Math.min(1, sales / capacity) : 0
  return Math.min(1, p.exitRate + p.distressExit * (1 - utilisation))
}

// REQ: MOD-21. A common investment pool allocates finance across sectors.
// The two sources are disjoint. Profits from completed new sales come first.
// Cash is committed once, equipment is delivered next quarter, then installed.
export function formation(
  gaps: number[], cash: number, margin: number, spendableCapital: number,
  yieldPerDollar: number, p: GrowthParameters,
) {
  const total = gaps.reduce((a, b) => a + b, 0)
  const target = yieldPerDollar > 0 ? total * 4 * p.entryRate / yieldPerDollar : 0
  const reinvestment = Math.min(target, spendableCapital, p.reinvestShare * Math.max(0, margin))
  const investment = Math.min(target, spendableCapital, reinvestment + p.seedShare * cash)
  const orders = gaps.map(gap => total > 0 ? investment * gap / total : 0)
  return { investment, reinvestment, orders }
}
