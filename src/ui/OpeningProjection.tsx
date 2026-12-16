import { quarterLabel, type Snap } from '../model/engine'
import { netJobs, pct } from './util'

// REQ: TIME-3, TIME-4. The preview and scrubber read the same country series.
export function Changes({ series, t }: { series: Snap[]; t: number }) {
  const row = series[t]
  return (
    <span className="changes num">
      <span>Jobs <b>{netJobs(series[0], row)}</b></span>
      <span>GDP <b>{pct(row.gdp - 100, 1)}</b></span>
      <span>Pay <b>{pct(row.wage - 100, 1)}</b></span>
    </span>
  )
}

const yearAhead = 4

export default function OpeningProjection({ series, onJump }: { series: Snap[]; onJump: (t: number) => void }) {
  return (
    <>
      <button type="button" className="timeline-action" onClick={() => onJump(yearAhead)}>
        Preview {quarterLabel(yearAhead)} →
      </button>
      <Changes series={series} t={yearAhead} />
    </>
  )
}
