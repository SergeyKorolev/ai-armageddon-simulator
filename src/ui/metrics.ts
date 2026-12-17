import type { Snap } from '../model/engine'
import { sign } from './util'

// REQ: MAP-2. IT and call-centre customers may automate independently.
export type MetricId = 'du' | 'gdp' | 'house' | 'stress' | 'it' | 'bpo'
export const METRICS: { id: MetricId; label: string; unit: (s: Snap) => string; sev: (s: Snap) => number; legend: [string, string] }[] = [
  { id: 'du', label: 'Unemployment', unit: (s) => `${s.u.toFixed(1)}% (${sign(s.du)} pts)`, sev: (s) => s.du / 8, legend: ['falls', '+8 pts'] },
  { id: 'gdp', label: 'GDP', unit: (s) => `${sign(s.gdp - 100)}%`, sev: (s) => (100 - s.gdp) / 12, legend: ['+12%', '−12%'] },
  { id: 'house', label: 'House prices', unit: (s) => `${sign(s.house - 100)}%`, sev: (s) => (100 - s.house) / 30, legend: ['+30%', '−30%'] },
  // REQ: X-6. Use the same signed scale for both kinds of outsourced work.
  { id: 'it', label: 'IT orders', unit: (s) => `${sign(s.itI - 100)}%`, sev: (s) => (100 - s.itI) / 30, legend: ['+30%', '−30%'] },
  { id: 'bpo', label: 'Call-centre orders', unit: (s) => `${sign(s.bpoI - 100)}%`, sev: (s) => (100 - s.bpoI) / 30, legend: ['+30%', '−30%'] },
  { id: 'stress', label: 'Social stress', unit: (s) => `${Math.round(s.stress)} / 100`, sev: (s) => s.stress / 70, legend: ['calm', 'severe'] },
]
