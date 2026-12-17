// REQ: MOD-16, MOD-17, QA-1. Illustrative scenario parameters. Stress runs
// vary these independently of the visitor's settings and the news snapshot.
export const WORK = {
  conversion: 0.75, // fraction of automated time saved after review and rework
  shorterHours: 0.20, // fraction of effective savings used to shorten schedules
  wageResponse: 0.35, // extra staffing per fractional drop in hourly pay
  turnover: 0.01, // quarterly departures as a fraction of staff
  layoffs: 0.30, // share of surplus remaining after attrition cut each quarter
  launchShare: 0.25, // fraction of delivered investment equipping new product lines
  customerShare: 0.40, // fraction of lower-price gains earmarked for new products
  salesPerCapital: 2, // annual production capacity per dollar of capital installed
  depreciation: 0.05, // quarterly share of capacity retired
  overhead: 0.25, // non-wage cost per dollar of sales
  hurdle: 0.05, // minimum expected operating margin
  newProductivity: 1, // output per paid hour relative to the starting sector
}
export type WorkParameters = typeof WORK

// REQ: MOD-16. Technical task coverage is distinct from hours per unit
// and from the hours an individual is actually paid to work.
export function staffing(automated: number, p: WorkParameters) {
  const saved = automated * p.conversion
  const hours = 1 - saved * p.shorterHours
  const productivity = 1 / (1 - saved)
  return { hours, productivity, staffPerUnit: 1 / (hours * productivity) }
}

// REQ: MOD-16. Model only departures that go unreplaced. Ordinary quits and
// replacement hires cancel in the baseline. Departures remain in the labour force.
export function separations(staff: number, target: number, p: WorkParameters) {
  const excess = Math.max(0, staff - target)
  const unfilled = Math.min(staff * p.turnover, excess * 0.2)
  return { unfilled, layoffs: (excess - unfilled) * p.layoffs }
}

// REQ: MOD-17. All money flows are annualised. A quarter of delivered
// investment adds to installed capacity once. Without buyers or an adequate
// margin the line closes, even if its equipment is still usable.
export function newBusiness(
  previousCapacity: number, investment: number, orders: number,
  wagePerOutput: number, p: WorkParameters, dedicatedCapacity = 0,
) {
  // REQ: MOD-24. Dedicated production capital is already converted to capacity.
  const capacity = previousCapacity * (1 - p.depreciation) + investment / 4 * p.launchShare * p.salesPerCapital + dedicatedCapacity
  const margin = p.newProductivity > 0 ? 1 - p.overhead - wagePerOutput / p.newProductivity : -1
  const sales = margin >= p.hurdle ? Math.min(capacity, orders) : 0
  return { capacity, sales, margin }
}
