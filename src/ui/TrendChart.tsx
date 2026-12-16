import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { quarterLabel } from '../model/engine'
import { useWidth } from './util'

const height = 60
const pad = 5

// REQ: VIS-11, VIS-12. The data and both axes stop at the selected quarter.
export default function TrendChart({ label, values, format, minSpan = 0 }: {
  label: string
  values: number[]
  format: (value: number) => string
  minSpan?: number
}) {
  const [ref, width] = useWidth<SVGSVGElement>(200)
  const [probe, setProbe] = useState<number | null>(null)
  const last = values.length - 1
  const index = probe === null || !last ? null : Math.min(probe, last)
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  // Avoid magnifying negligible deviations or dividing by zero on a flat run.
  const span = Math.max(hi - lo, Math.abs(values[0]) * .005, minSpan, 1e-10)
  const x = (i: number) => pad + (width - 2 * pad) * i / Math.max(1, last)
  const y = (i: number) => height / 2 + ((lo + hi) / 2 - values[i]) / span * (height - 2 * pad)
  const points = values.map((_, i) => `${x(i)},${y(i)}`).join(' ')
  const describe = (i: number) => `${quarterLabel(i)} ${format(values[i])}`

  function inspect(event: PointerEvent<SVGSVGElement>) {
    if (!last) return
    // Keep a tapped quarter visible until focus moves away.
    if (event.pointerType === 'touch' && event.type === 'pointerdown') {
      event.currentTarget.focus({ preventScroll: true })
    }
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left
    const i = Math.round((offset - pad) / (width - 2 * pad) * last)
    setProbe(Math.min(last, Math.max(0, i)))
  }

  function navigate(event: KeyboardEvent<SVGSVGElement>) {
    const i = index ?? last
    switch (event.key) {
      case 'ArrowLeft': setProbe(Math.max(0, i - 1)); break
      case 'ArrowRight': setProbe(Math.min(last, i + 1)); break
      case 'Home': setProbe(0); break
      case 'End': setProbe(last); break
      case 'Escape': setProbe(null); break
      default: return
    }
    event.preventDefault()
  }

  return (
    <>
      <svg ref={ref} width="100%" height={height} viewBox={`0 0 ${width} ${height}`}
        role="img" aria-label={`${label}, ${describe(0)}${last ? ' to ' + describe(last) : ''}`}
        aria-description={last ? 'Use the left and right arrow keys to inspect each quarter.' : undefined}
        tabIndex={last ? 0 : undefined} onKeyDown={navigate}
        onFocus={() => setProbe(i => i ?? last)} onBlur={() => setProbe(null)}
        onPointerMove={inspect} onPointerDown={inspect} onPointerCancel={() => setProbe(null)}
        onPointerLeave={event => { if (event.pointerType !== 'touch') setProbe(null) }}>
        {last > 0 && <>
          <polygon points={`${points} ${x(last)},${y(0)}`} fill="currentColor" fillOpacity=".1" />
          <line x1={x(0)} y1={y(0)} x2={x(last)} y2={y(0)} stroke="var(--muted)" strokeOpacity=".55" strokeDasharray="3 3" />
        </>}
        <polyline points={points} fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
        {last > 0 && <circle cx={x(0)} cy={y(0)} r="3" stroke="currentColor" strokeWidth="2" fill="var(--bg)" />}
        <circle cx={x(last)} cy={y(last)} r="4" fill="currentColor" />
        {index !== null && <>
          <line x1={x(index)} y1="0" x2={x(index)} y2={height} stroke="currentColor" strokeOpacity=".6" />
          <circle cx={x(index)} cy={y(index)} r="4" fill="currentColor" stroke="var(--bg)" strokeWidth="1.5" />
        </>}
      </svg>
      <span className="trend-caption" aria-live={index === null ? 'off' : 'polite'} aria-atomic="true">
        <span>{quarterLabel(index ?? 0)}</span>
        {index !== null ? <strong>{format(values[index])}</strong> : last > 0 && <span>{quarterLabel(last)}</span>}
      </span>
    </>
  )
}
