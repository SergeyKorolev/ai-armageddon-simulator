import { useMemo, useState } from 'react'
import { geoEqualEarth, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import world from 'world-atlas/countries-110m.json'
import { COUNTRIES, COUNTRY_BY_CODE, COUNTRY_BY_ISO } from '../model/countries'
import type { SimResult } from '../model/engine'
import { linksOf } from '../model/links'
import { sevColor, useWidth } from './util'
import Flag from './Flag'

import { METRICS, type MetricId } from './metrics'

const topo = world as unknown as Topology<{ countries: GeometryCollection }>
const FEATURES = (feature(topo, topo.objects.countries) as unknown as FeatureCollection).features.filter(
  (f) => f.id !== '010',
) as Feature<Geometry, { name: string }>[]
const HAS_SHAPE = new Set(FEATURES.map((f) => String(f.id)))

interface Props {
  result: SimResult
  t: number
  metric: MetricId
  setMetric: (m: MetricId) => void
  selected: string
  onSelect: (code: string) => void
}

// REQ: MAP-1, MAP-2, MAP-3
export default function WorldMap({ result, t, metric, setMetric, selected, onSelect }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>(900)
  const height = Math.round(width * 0.47)
  const [hover, setHover] = useState<{ code: string; x: number; y: number } | null>(null)
  const M = METRICS.find((m) => m.id === metric)!

  const { path, proj } = useMemo(() => {
    const proj = geoEqualEarth().fitExtent([[4, 4], [width - 4, height - 4]], { type: 'FeatureCollection', features: FEATURES } as FeatureCollection)
    return { path: geoPath(proj), proj }
  }, [width, height])
  // REQ: G-4. Keep unnumbered map features distinct when a run is recomputed.
  const shapes = useMemo(() => FEATURES.map((f) => ({ id: String(f.id ?? f.properties.name), d: path(f) ?? '' })), [path])

  const arcs = useMemo(() => {
    const c = COUNTRY_BY_CODE[selected]
    return linksOf(selected).slice(0, 8).map(({ code, w }) => {
      const o = COUNTRY_BY_CODE[code]
      // straight in lon/lat so no arc wraps around the map edge
      const pts = Array.from({ length: 33 }, (_, i) => proj([c.lon + ((o.lon - c.lon) * i) / 32, c.lat + ((o.lat - c.lat) * i) / 32]))
      // lift the middle of the arc a little so links are readable
      const d = pts.map((p, i) => {
        if (!p) return ''
        const lift = Math.sin((Math.PI * i) / 32) * Math.min(40, width * 0.03)
        return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${(p[1] - lift).toFixed(1)}`
      }).join('')
      return { code, d, w }
    })
  }, [selected, proj, width])
  const maxW = arcs[0]?.w ?? 1

  const snap = (code: string) => result.series[code]?.[t]
  const fill = (code: string) => { const s = snap(code); return s ? sevColor(M.sev(s)) : undefined }
  const dots = COUNTRIES.filter((c) => !HAS_SHAPE.has(c.iso))
  const hs = hover ? snap(hover.code) : undefined

  return (
    <div className="mapcard">
      <div className="mapbar">
        <div className="seg" role="tablist" aria-label="Map colour">
          {METRICS.map((m) => (
            <button key={m.id} className={m.id === metric ? 'on' : ''} onClick={() => setMetric(m.id)} role="tab" aria-selected={m.id === metric}>{m.label}</button>
          ))}
        </div>
        <div className="legend">
          <span>{M.legend[0]}</span>
          <span className="bar" style={{ background: `linear-gradient(90deg, ${sevColor(-1)}, ${sevColor(0)} 33%, ${sevColor(0.5)} 66%, ${sevColor(1)})` }} />
          <span>{M.legend[1]}</span>
          <span>· pale land outside model</span>
        </div>
      </div>
      <div className="map" ref={ref} onMouseLeave={() => setHover(null)} style={{ position: 'relative' }}>
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`World map coloured by ${M.label.toLowerCase()}`}>
          {shapes.map((s) => {
            const c = COUNTRY_BY_ISO[s.id]
            if (!c) return <path key={s.id} d={s.d} className="off" />
            return (
              <path
                key={s.id}
                d={s.d}
                className={`c${c.code === selected ? ' sel' : ''}`}
                style={{ fill: fill(c.code) }}
                onClick={() => onSelect(c.code)}
                onMouseLeave={() => setHover(null)}
                onMouseMove={(e) => {
                  const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
                  setHover({ code: c.code, x: e.clientX - r.left, y: e.clientY - r.top })
                }}
              >
                <title>{c.name}</title>
              </path>
            )
          })}
          {arcs.map((a) => (
            <path key={a.code} d={a.d} className="arc" style={{ strokeWidth: 0.8 + 2.6 * (a.w / maxW) }} />
          ))}
          {dots.map((c) => {
            const p = proj([c.lon, c.lat])
            if (!p) return null
            return (
              <circle key={c.code} cx={p[0]} cy={p[1]} r={5} className={`c${c.code === selected ? ' sel' : ''}`}
                style={{ fill: fill(c.code), stroke: 'var(--ink)', strokeWidth: c.code === selected ? 2 : 0.8, cursor: 'pointer' }}
                onClick={() => onSelect(c.code)}
                onMouseLeave={() => setHover(null)}
                onMouseMove={(e) => {
                  const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
                  setHover({ code: c.code, x: e.clientX - r.left, y: e.clientY - r.top })
                }}
              ><title>{c.name}</title></circle>
            )
          })}
        </svg>
        {hover && hs && (
          <div className="tip" style={{ left: Math.max(0, Math.min(hover.x + 16, width - 230)), top: Math.max(0, Math.min(hover.y + 12, height - 165)) }}>
            <b className="fl"><Flag code={hover.code} size={14} />{COUNTRY_BY_CODE[hover.code].name}</b>
            {METRICS.map(m => (
              <div key={m.id} style={m.id === metric ? { fontWeight: 600 } : undefined}>
                <span className={m.id === metric ? '' : 'muted'}>{m.label}</span>
                <span className="num">{m.unit(hs)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
