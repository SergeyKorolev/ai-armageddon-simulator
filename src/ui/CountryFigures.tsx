import type { CSSProperties } from 'react'
import { Bot, House, TriangleAlert, Wallet } from 'lucide-react'
import type { Country } from '../model/countries'
import { BASELINE_LABEL, quarterLabel, type Snap } from '../model/engine'
import { CYCLE } from './icons'
import Refs from './Refs'
import TrendChart from './TrendChart'
import { employment, fmtPeople, netJobs, pct, PEOPLE_EPSILON, sign } from './util'

const total = (counts: number[]) => counts.reduce((sum, n) => sum + n, 0)
const jobs = (millions: number) => Math.round(millions * 1e6).toLocaleString('en-US')
const pay = (dollars: number) => '$' + Math.round(dollars).toLocaleString('en-US')
const gdp = (billions: number) => billions >= 1000
  ? '$' + (billions / 1000).toFixed(2) + 'T'
  : '$' + billions.toFixed(2) + 'B'

// REQ: VIS-8, VIS-10, VIS-11, VIS-12, DATA-1, OUT-2. Sources describe the opening levels.
// Scale those levels by the real GDP and average earnings indexes for this quarter.
export default function CountryFigures({ c, series, t }: { c: Country; series: Snap[]; t: number }) {
  const start = series[0]
  const row = series[t]
  const elapsed = series.slice(0, t + 1)
  const peak = elapsed.reduce((best, x, i) => x.u > elapsed[best].u ? i : best, 0)
  const metrics = [
    { label: 'Jobs', read: employment, format: jobs, delta: netJobs(start, row), refs: ['lf', 'unemp'],
      adverse: employment(row) < employment(start) - PEOPLE_EPSILON },
    { label: 'Real GDP', read: (s: Snap) => c.gdp * s.gdp / 100, format: gdp, delta: pct(row.gdp - 100, 1), refs: ['gdp'],
      adverse: row.gdp < 99.95 },
    { label: 'Annual pay estimate', read: (s: Snap) => c.wage * 1000 * s.wage / 100, format: pay, delta: pct(row.wage - 100, 1), refs: ['wage'],
      adverse: row.wage < 99.95 },
    { label: 'Unemployment', read: (s: Snap) => s.u, format: (u: number) => u.toFixed(1) + '%', delta: sign(row.du) + ' pts', refs: ['unemp'],
      adverse: row.du >= 0.05,
      peak: `Peak so far · ${series[peak].u.toFixed(1)}% in ${quarterLabel(peak)}` },
  ]
  // REQ: VIS-5, VIS-12, OUT-2. Each snapshot already includes all cuts to date.
  const cuts = elapsed.map(s => total(s.lostAuto))
  const indicators = [
    { Icon: Bot, label: 'Cuts from automation', values: cuts, format: fmtPeople,
      detail: `${fmtPeople(total(row.lostDemand))} more from weaker demand`, adverse: cuts[t] > 0.0005 },
    { Icon: House, label: 'House prices', values: elapsed.map(s => s.house - 100), format: (change: number) => pct(change, 1), minSpan: 1,
      detail: `vs ${BASELINE_LABEL}`, adverse: row.house < 99 },
    { Icon: Wallet, label: 'Labour share', values: elapsed.map(s => s.laborShare), format: (share: number) => share.toFixed(1) + '%',
      detail: 'of total income', adverse: row.laborShare < start.laborShare - 0.05 },
    { Icon: TriangleAlert, label: 'Social stress', values: elapsed.map(s => s.stress), format: (score: number) => String(Math.round(score)), minSpan: 1,
      detail: row.stress < 20 ? 'calm' : row.stress < 45 ? 'tense' : row.stress < 70 ? 'elevated' : 'severe', adverse: row.stress >= 20 },
  ]
  return (
    <div className="projections">
      <h3>{t === 0 ? 'Starting figures' : 'Projected figures'} · {quarterLabel(t)}</h3>
      <dl className="facts live-figures" aria-label={`${c.name} estimates for ${quarterLabel(t)}`}>
        {metrics.map(m => {
          const values = elapsed.map(m.read)
          return (
            <div key={m.label}>
              <dt>{m.label}</dt>
              <dd>{m.format(values[t])}</dd>
              <dd className={m.adverse ? 'difference adverse' : 'difference'}>{m.delta}</dd>
              <dd className="card-trend">
                <TrendChart label={m.label} values={values} format={m.format} />
              </dd>
              <dd className="basis">Start · {m.format(values[0])}<Refs ids={m.refs} /></dd>
              {m.peak && <dd className="basis peak">{m.peak}</dd>}
            </div>
          )
        })}
      </dl>
      <div className="kpis">
        {indicators.map(({ Icon, label, values, format, detail, adverse, minSpan }, i) => (
          <div className="kpi" key={label} style={{ '--cat': CYCLE[i] } as CSSProperties}>
            <span className="l"><Icon size={15} />{label}</span>
            <span className={adverse ? 'v bad' : 'v'}>{format(values[t])}</span>
            <span className="d muted">{detail}</span>
            <div className="card-trend">
              <TrendChart label={label} values={values} format={format} minSpan={minSpan} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
