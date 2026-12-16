import { useEffect, useRef, useState } from 'react'
import { COUNTRY_BY_CODE, type Country } from '../model/countries'
import { SECTORS } from '../model/sectors'
import type { Snap } from '../model/engine'

// REQ: SEC-7, X-4. Always name the area of adoption, even while viewing a spillover.
export function adoptionTarget(scope: string) {
  if (scope === 'all') return 'worldwide'
  const article = ['USA', 'GBR', 'NLD', 'PHL', 'ARE'].includes(scope) ? 'the ' : ''
  return `in ${article}${COUNTRY_BY_CODE[scope].name}`
}

// REQ: SEC-5, TREE-2. Use the same starting value-added weights as the model.
export function gdpShares(c: Country): number[] {
  const raw = SECTORS.map((sec) => c.shares[sec.id] * sec.wage)
  const sum = raw.reduce((a, b) => a + b, 0)
  return raw.map((r) => r / sum)
}

// REQ: TREE-3, OUT-3. Distinguish early adoption from a switch that's off.
export const fmtAutomation = (share: number) => share === 0 ? '0%' : share < 0.001 ? '<0.1%' : `${(share * 100).toFixed(1)}%`

export function useWidth<T extends HTMLElement | SVGSVGElement>(initial = 600) {
  const ref = useRef<T>(null)
  const [w, setW] = useState(initial)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth || initial))
    ro.observe(el)
    setW(el.clientWidth || initial)
    return () => ro.disconnect()
  }, [initial])
  return [ref, w] as const
}

// REQ: OUT-2, OUT-5. Small shocks can affect fewer than a thousand people.
export const PEOPLE_EPSILON = 1e-10 // millions
export const fmtPeople = (m: number) => {
  const a = Math.abs(m)
  if (a >= 1) return `${m.toFixed(a >= 10 ? 0 : 1)}M`
  if (a >= 0.01) return `${Math.round(m * 1000)}k`
  if (a <= PEOPLE_EPSILON) return '0'
  if (a < 0.000001) return '<1'
  return Math.round(m * 1e6).toLocaleString('en-US')
}
// REQ: TIME-3, TIME-4, VIS-10. Net employment includes both cuts and hires.
export function employment(row: Snap) {
  return row.E.reduce((total, sector) => total + sector, 0)
}
export function netJobs(start: Snap, row: Snap) {
  const change = employment(row) - employment(start)
  if (Math.abs(change) <= PEOPLE_EPSILON) return '0'
  return (change < 0 ? '−' : '+') + fmtPeople(Math.abs(change))
}

export const sign = (x: number, d = 1) => {
  const r = Number(Math.abs(x).toFixed(d))
  return `${r === 0 ? '' : x > 0 ? '+' : '−'}${r.toFixed(d)}`
}
export const pct = (x: number, d = 0) => `${sign(x, d)}%`

// Diverging colour for "how bad is this change": 0 neutral, 1 severe, -1 improving.
// Colours come from the theme's CSS variables (REQ: VIS-4).
export function sevColor(v: number): string {
  const x = Math.max(-1, Math.min(1, v))
  const k = Math.round(Math.pow(Math.abs(x), 0.8) * 100)
  return `color-mix(in oklab, var(--sev-neutral), var(${x >= 0 ? '--sev-bad' : '--sev-good'}) ${k}%)`
}
