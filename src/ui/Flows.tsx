import { SECTORS } from '../model/sectors'
import { fmtPeople, PEOPLE_EPSILON } from './util'

const NS = SECTORS.length
const W = 800, H = 300, gap = 16, nw = 12, x0 = 182, x1 = W - 202

// REQ: OUT-5. Keep smaller sectors in one group without dropping any workers.
function groups(totals: number[]) {
  const sectors = totals.slice(0, NS).map((v, i) => ({ v, i })).filter(s => s.v > 0).sort((a, b) => b.v - a.v)
  const top = sectors.length > 7 ? sectors.slice(0, 6) : sectors
  const items = top.map(({ v, i }) => ({ name: SECTORS[i].short, v, indices: [i] }))
  const other = sectors.slice(top.length)
  if (other.length) items.push({
    name: 'Other sectors',
    v: other.reduce((sum, s) => sum + s.v, 0),
    indices: other.map(s => s.i),
  })
  if (totals[NS] > 0) items.unshift({ name: 'Still looking for work', v: totals[NS], indices: [NS] })
  return items
}

// The left column groups by first displacement. The right shows current status.
export default function Flows({ m }: { m: number[][] }) {
  const origins = m.map(row => row.reduce((a, b) => a + b, 0))
  const total = origins.reduce((a, b) => a + b, 0)
  if (total <= PEOPLE_EPSILON) return <p className="empty">No one has lost a job to the shock yet. Move the timeline forward or switch on a scenario.</p>
  const destinations = Array.from({ length: NS + 1 }, (_, j) => m.reduce((sum, row) => sum + row[j], 0))
  const left = groups(origins)
  const right = groups(destinations)

  // Both ends of every band use the same scale, even below one pixel.
  const maxRows = Math.max(left.length, right.length)
  const scale = (H - maxRows * gap) / total
  const layout = (items: typeof left) => {
    let y = gap * (1 + maxRows - items.length) / 2
    return items.map(item => {
      const h = item.v * scale
      const node = { ...item, y, h, offset: y }
      y += h + gap
      return node
    })
  }
  const sources = layout(left), targets = layout(right)
  const bands = []
  const mx = (x0 + nw + x1) / 2
  for (const l of sources) for (const r of targets) {
    let v = 0
    for (const i of l.indices) for (const j of r.indices) v += m[i][j]
    if (v <= 0) continue
    const ya = l.offset, yb = r.offset, h = v * scale
    l.offset += h
    r.offset += h
    const d = `M${x0 + nw},${ya} C${mx},${ya} ${mx},${yb} ${x1},${yb} L${x1},${yb + h} C${mx},${yb + h} ${mx},${ya + h} ${x0 + nw},${ya + h} Z`
    bands.push({ d, key: `${l.name} → ${r.name}`, jobless: r.indices[0] === NS, v })
  }

  return (
    <div className="sankey scroll">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Where ${fmtPeople(total)} displaced workers went`}>
        {bands.map(b => (
          <path key={b.key} d={b.d} fill={b.jobless ? 'var(--bad)' : 'var(--good)'} fillOpacity={0.22}>
            <title>{`${b.key} · ${fmtPeople(b.v)}`}</title>
          </path>
        ))}
        {sources.map(n => (
          <g key={`l-${n.name}`}>
            <rect x={x0} y={n.y} width={nw} height={n.h} rx={2} fill="var(--ink)" />
            <text x={x0 - 8} y={n.y + n.h / 2 + 4} textAnchor="end">{n.name} <tspan fill="var(--muted)">{fmtPeople(n.v)}</tspan></text>
          </g>
        ))}
        {targets.map(n => (
          <g key={`r-${n.name}`}>
            <rect x={x1} y={n.y} width={nw} height={n.h} rx={2} fill={n.indices[0] === NS ? 'var(--bad)' : 'var(--good)'} />
            <text x={x1 + nw + 8} y={n.y + n.h / 2 + 4}>{n.name} <tspan fill="var(--muted)">{fmtPeople(n.v)}</tspan></text>
          </g>
        ))}
      </svg>
    </div>
  )
}
