import { BASELINE_LABEL, quarterLabel, type Snap } from '../model/engine'
import { EMPLOYEES_AT_LAUNCH } from '../model/growth'
import { SECTORS } from '../model/sectors'
import { fmtAutomation, fmtPeople, pct } from './util'
import Refs from './Refs'

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

// REQ: OUT-12. Show annualised flows and quarter-end balances in US dollars.
const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumSignificantDigits: 3,
})
function money(billions: number) {
  if (billions < 1e-10) return '$0'
  if (billions < 1e-6) return '<$1K'
  return dollars.format(billions * 1e9)
}

// REQ: OUT-13. Counts are modelled business equivalents, including fractions.
const businesses = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
function firmCount(n: number) {
  if (n < 1e-10) return '0'
  return n < 1 ? '<1' : businesses.format(n)
}

// REQ: MOD-16, MOD-17. Separate current jobs and hours from cumulative flows.
export default function WorkBreakdown({ s, t, country, growth, market, enterprise }: {
  s: Snap; t: number; country: string; growth: boolean; market: boolean; enterprise: boolean
}) {
  const hours = sum(s.hours.map((h, i) => h * s.E[i])) / sum(s.E)
  const residentPurchases = s.additionalSales - s.newExports + s.newImports
  // REQ: OUT-14. Each delivered purchase draws on one source of income.
  const ownerPurchases = s.incomePurchases - s.workerPurchases - s.repeatPurchases - s.acquisitionPurchases
  const bonuses = <div><dt>Total productivity pay per year</dt><dd>{money(s.productivityPay)}</dd></div>
  return <>
    <h3 className="inputs-title">How work changes · {quarterLabel(t)}</h3>
    <dl className="facts">
      <div><dt>Hours per worker</dt><dd>{pct((hours - 1) * 100, 1)}</dd></div>
      <div><dt>Departures left unfilled</dt><dd>{fmtPeople(sum(s.unfilled))}</dd></div>
      <div><dt>Total layoffs</dt><dd>{fmtPeople(sum(s.lostAuto) + sum(s.lostDemand))}</dd></div>
      <div><dt>Jobs on new products</dt><dd>{fmtPeople(sum(s.newJobs))}</dd></div>
    </dl>
    <p className="work-note muted">Jobs on new products include staff who switched tasks. The net change in jobs also reflects what happened elsewhere in the economy.</p>
    <details className="prior-ai work-details">
      <summary>See hours, staffing and productivity by sector</summary>
      <p>Hours show the change in paid time per worker. Productivity shows how much existing work an hour can deliver after review and rework. Both compare with {BASELINE_LABEL}. <Refs ids={['staffing']} /></p>
      <p>Unfilled departures, layoffs and hires accumulate from {BASELINE_LABEL}. New products need equipment, customer orders and a profitable margin. <Refs ids={['new-work']} /></p>
      <div className="scroll">
        <table aria-label="Work changes by sector">
          <thead><tr>
            <th>Sector</th>
            {['Tasks automated', 'Productivity', 'Hours', 'Unfilled', 'Layoffs', 'Hires', 'New product jobs'].map(label =>
              <th className="r" key={label}>{label}</th>)}
          </tr></thead>
          <tbody>{SECTORS.map((sec, i) => (
            <tr key={sec.id}>
              <th scope="row">{sec.short}</th>
              <td className="r">{fmtAutomation(s.A[i])}</td>
              <td className="r">{s.productivity[i].toFixed(2)}×</td>
              <td className="r">{pct((s.hours[i] - 1) * 100, 1)}</td>
              <td className="r">{fmtPeople(s.unfilled[i])}</td>
              <td className="r">{fmtPeople(s.lostAuto[i] + s.lostDemand[i])}</td>
              <td className="r">{fmtPeople(s.hired[i])}</td>
              <td className="r">{fmtPeople(s.newJobs[i])}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </details>
    {/* REQ: OUT-15. All three pay indices start at 100. */}
    {enterprise && <>
      <h3 className="inputs-title">Pay changes since {BASELINE_LABEL}</h3>
      <dl className="facts" aria-label="Regular pay and productivity bonuses">
        <div><dt>Hourly rate · fixed sector mix</dt><dd>{pct(s.hourlyPay - 100, 1)}</dd></div>
        <div><dt>Annual pay before bonuses</dt><dd>{pct(s.regularPay - 100, 1)}</dd></div>
        <div><dt>Annual pay with bonuses</dt><dd>{pct(s.wage - 100, 1)}</dd></div>
        {bonuses}
      </dl>
      <p className="work-note muted">The hourly rate holds the starting mix of sectors fixed. Annual pay per worker reflects changes in hours and in where people work. Productivity pay is the total bonus across all workers. <Refs ids={['enterprise']} /></p>
    </>}
    {/* REQ: OUT-12. Exports are already included in additional sales. */}
    <h3 className="inputs-title">New product sales · {country}</h3>
    <p className="work-note muted">{quarterLabel(t)} at annual rates in US dollars. Sales combine purchases that replace existing spending with additional purchases.</p>
    <dl className="facts" aria-label="New product sales and unmet demand">
      <div><dt>Total delivered sales</dt><dd>{money(s.newSales)}</dd></div>
      <div><dt>Replacing existing purchases</dt><dd>{money(s.divertedSales)}</dd></div>
      <div><dt>Additional sales</dt><dd>{money(s.additionalSales)}</dd></div>
      <div><dt>Unmet demand</dt><dd>{money(s.newOrders - s.newSales)}</dd></div>
    </dl>
    <p className="work-note muted">Additional sales include <b>{money(s.newExports)}</b> in exports. Local buyers also imported <b>{money(s.newImports)}</b> of new products. <Refs ids={['recovery']} /></p>
    {/* REQ: OUT-13. Purchases are measured on the buyer's side, including imports. */}
    <h3 className="inputs-title">How local buyers pay for extra purchases</h3>
    {/* REQ: OUT-14. Show settled purchases, excluding bids for the next quarter. */}
    {market ? <>
      <p className="work-note muted">Buyers spent <b>{money(s.incomePurchases)}</b> per year including imports, funded by the previous quarter’s earnings. Households and firms started with $0 set aside for new products. <Refs ids={['market']} /></p>
      <dl className="facts" aria-label="Extra purchases by income source">
        <div><dt>Regular pay · repeat customers</dt><dd>{money(s.repeatPurchases)}</dd></div>
        <div><dt>Regular pay · new customers</dt><dd>{money(s.acquisitionPurchases)}</dd></div>
        <div><dt>Extra worker earnings</dt><dd>{money(s.workerPurchases)}</dd></div>
        <div><dt>Additional owner income</dt><dd>{money(ownerPurchases)}</dd></div>
      </dl>
      <h3 className="inputs-title">Equipment funded by profits from extra sales</h3>
      <p className="work-note muted">Orders ran at <b>{money(s.profitInvestment)}</b> per year. Deliveries from earlier orders ran at <b>{money(s.deliveredProfitInvestment)}</b> per year. Equipment must be installed before it can raise output. <Refs ids={['market']} /></p>
      <dl className="facts" aria-label="Equipment orders and deliveries by business type">
        <div><dt>Orders for existing firms</dt><dd>{money(s.profitInvestment - s.startupProfitInvestment)}</dd></div>
        <div><dt>Orders for startups</dt><dd>{money(s.startupProfitInvestment)}</dd></div>
        <div><dt>Deliveries to existing firms</dt><dd>{money(s.deliveredProfitInvestment - s.deliveredStartupProfit)}</dd></div>
        <div><dt>Deliveries to startups</dt><dd>{money(s.deliveredStartupProfit)}</dd></div>
      </dl>
    </> : <>
      <dl className="facts" aria-label="Local purchase funding and remaining savings">
        <div><dt>Extra purchases including imports</dt><dd>{money(residentPurchases)}</dd></div>
        <div><dt>Paid from recurring income</dt><dd>{money(s.incomePurchases)}</dd></div>
        <div><dt>Paid from opening savings</dt><dd>{money(residentPurchases - s.incomePurchases)}</dd></div>
        <div><dt>Opening savings remaining</dt><dd>{money(s.householdBalance)}</dd></div>
      </dl>
      <p className="work-note muted">At annual rates, buyers used <b>{money(s.workerPurchases)}</b> from extra worker earnings and <b>{money(ownerPurchases)}</b> from additional owner income. Remaining savings show the balance at quarter end.</p>
    </>}
    {/* REQ: OUT-15. Include independent entrants even with productivity pay off. */}
    {growth || enterprise ? <>
      <h3 className="inputs-title">{enterprise ? 'Startup activity' : 'Productivity pay and startups'}</h3>
      <dl className="facts" aria-label={enterprise ? 'Estimated startups including independent firms' : 'Productivity pay and estimated startups'}>
        {!enterprise && bonuses}
        <div><dt>Startups still active</dt><dd>{firmCount(s.activeFirms)}</dd></div>
        {enterprise && <div><dt>Of these, independently funded</dt><dd>{firmCount(s.independentFirms)}</dd></div>}
        <div><dt>Businesses started since {BASELINE_LABEL}</dt><dd>{firmCount(s.startedFirms)}</dd></div>
        <div><dt>Startups closed since {BASELINE_LABEL}</dt><dd>{firmCount(s.closedFirms)}</dd></div>
      </dl>
      <p className="work-note muted">{!enterprise && 'The annual pay estimate already includes productivity pay. '}The model estimates business counts using a standard startup size. Each begins with capacity equal to the output of {EMPLOYEES_AT_LAUNCH} workers in its sector at {BASELINE_LABEL} productivity. <Refs ids={['growth']} /></p>
      <p className="work-note muted">Startup investment orders ran at <b>{money(s.startupInvestment)}</b> per year.
        {enterprise && <> The total includes <b>{money(s.independentInvestment)}</b> in equipment orders for independent firms, funded from owner income outside AI savings and new product profits.</>}
        {growth && <> Firms allocated <b>{money(s.allocatedStartup)}</b> from existing investment plans and reinvested <b>{money(s.reinvestment)}</b> from new product profits.{market && <> The <b>{money(s.startupProfitInvestment)}</b> in startup equipment orders shown above also counts toward the total.</>}</>}
      </p>
      {enterprise && <p className="work-note muted">Independent firms delivered <b>{money(s.independentSales)}</b> of the <b>{money(s.startupSales)}</b> in annual sales by startups. Their sales include <b>{money(s.independentExports)}</b> in exports, already counted in new product exports. A firm’s first customer can be abroad even where local AI adoption stays flat. <Refs ids={['enterprise']} /></p>}
    </> : <p className="work-note muted">Productivity pay and startups are off for this run.</p>}
  </>
}
