import { useState } from 'react'
import { scaleLinear } from 'd3-scale'
import { line } from 'd3-shape'
import { STEPS, START_YEAR, END_YEAR, quarterLabel } from '../model/engine'
import { useWidth } from './util'

interface Props {
  title: string
  sub: string
  values: number[]
  base: number[]
  t: number
  fmt: (v: number) => string
  badUp?: boolean // true when a rising line is bad news
}

// REQ: OUT-1, TIME-2
export default function LineChart({ title, sub, values, base, t, fmt, badUp = false }: Props) {
  const [ref, w] = useWidth<SVGSVGElement>(320)
  const h = 150
  const m = { l: 40, r: 10, t: 10, b: 20 }
  const [hi, setHi] = useState<number | null>(null)
  const all = [...values, ...base]
  let lo = Math.min(...all), hiV = Math.max(...all)
  const pad = Math.max((hiV - lo) * 0.12, Math.abs(hiV) * 0.01, 0.2)
  lo -= pad; hiV += pad
  const x = scaleLinear().domain([0, STEPS - 1]).range([m.l, w - m.r])
  const y = scaleLinear().domain([lo, hiV]).range([h - m.b, m.t]).nice(4)
  const ln = line<number>().x((_, i) => x(i)).y((v) => y(v))
  const shown = values.slice(0, t + 1)
  const cur = hi ?? t
  const v = values[cur], b = base[cur]
  const worse = badUp ? v > b + 1e-6 : v < b - 1e-6
  const years = [START_YEAR, 2030, 2035, END_YEAR]

  return (
    <div className="chart">
      <h3>{title}</h3>
      <div className="sub">{sub}</div>
      <div className="chart-legend" style={{ margin: '4px 0 2px' }}>
        {/* REQ: TIME-3 */}
        <span><i style={{ borderColor: 'var(--accent)' }} />Scenario <b className={`num ${worse ? 'bad' : ''}`} style={{ color: worse ? undefined : 'var(--ink)' }}>{fmt(v)}</b></span>
        <span><i style={{ borderColor: 'var(--muted)', borderTopStyle: 'dashed' }} />Baseline {fmt(b)}</span>
        <span className="num" style={{ marginLeft: 'auto' }}>{quarterLabel(cur)}</span>
      </div>
      <svg
        ref={ref}
        viewBox={`0 0 ${w} ${h}`}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          const i = Math.round(x.invert(e.clientX - r.left))
          setHi(Math.max(0, Math.min(STEPS - 1, i)))
        }}
        onMouseLeave={() => setHi(null)}
        role="img"
        aria-label={`${title} from ${START_YEAR} to ${END_YEAR}`}
      >
        <g className="grid">
          {y.ticks(4).map((tk) => <line key={tk} x1={m.l} x2={w - m.r} y1={y(tk)} y2={y(tk)} />)}
        </g>
        <g className="axis">
          {y.ticks(4).map((tk) => <text key={tk} x={m.l - 6} y={y(tk) + 4} textAnchor="end">{fmt(tk)}</text>)}
          {years.map(year => (
            <text key={year} x={x((year - START_YEAR) * 4)} y={h - 4}
              textAnchor={year === START_YEAR ? 'start' : year === END_YEAR ? 'end' : 'middle'}>{year}</text>
          ))}
        </g>
        <path d={ln(base) ?? ''} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="4 4" />
        <path d={ln(values) ?? ''} fill="none" stroke="var(--accent)" strokeOpacity={0.2} strokeWidth={2} />
        <path d={ln(shown) ?? ''} fill="none" stroke="var(--accent)" strokeWidth={2.2} />
        <line x1={x(cur)} x2={x(cur)} y1={m.t} y2={h - m.b} stroke="var(--ink)" strokeOpacity={0.35} />
        <circle cx={x(cur)} cy={y(v)} r={4} fill="var(--accent)" stroke="var(--bg)" strokeWidth={2} />
      </svg>
    </div>
  )
}
