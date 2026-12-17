import { useId, useState, type CSSProperties } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Country } from '../model/countries'
import { START_YEAR, type Snap } from '../model/engine'
import { SECTORS, type Sector } from '../model/sectors'
import { SECTOR_ICON, GROUP_ICON, GROUP_COLOR } from './icons'
import GroupControls from './GroupControls'
import Toggle from './Toggle'
import Refs from './Refs'
import { adoptionTarget, fmtAutomation, fmtPeople, gdpShares, sign } from './util'
import './economy-tree.css'

const GROUPS: { id: Sector['group']; name: string; code: string }[] = [
  { id: 'agri', name: 'Agriculture', code: 'Primary sector' },
  { id: 'industry', name: 'Industry', code: 'Secondary sector' },
  { id: 'services', name: 'Services', code: 'Tertiary sector' },
]

interface Props {
  c: Country
  s: Snap
  E0: number[]
  scenarios: string[]
  scope: string
  onToggle: (id: string) => void
  onGroup: (ids: string[], enabled: boolean) => void
}

// REQ: TREE-1, TREE-2, TREE-3, TREE-4, X-4, SEC-7
export default function EconomyTree({ c, s, E0, scenarios, scope, onToggle, onGroup }: Props) {
  const [open, setOpen] = useState<Sector['group']>('services')
  const drillId = useId()
  const target = adoptionTarget(scope)
  const gdp = gdpShares(c)
  const jobs0 = E0.reduce((a, b) => a + b, 0)
  const idx = (pred: (x: Sector) => boolean) => SECTORS.map((x, i) => (pred(x) ? i : -1)).filter((i) => i >= 0)
  const agg = (ids: number[]) => {
    const g = ids.reduce((a, i) => a + gdp[i], 0)
    const e0 = ids.reduce((a, i) => a + E0[i], 0)
    const employed = ids.reduce((a, i) => a + s.E[i], 0)
    const auto = ids.reduce((a, i) => a + s.A[i] * E0[i], 0) / Math.max(1e-9, e0)
    const lost = ids.reduce((a, i) => a + s.lostAuto[i] + s.lostDemand[i], 0)
    const unfilled = ids.reduce((a, i) => a + s.unfilled[i], 0)
    const hired = ids.reduce((a, i) => a + s.hired[i], 0)
    return { g, jobShare: e0 / jobs0, employed, initial: e0, auto, lost, hired, unfilled }
  }
  const allIds = SECTORS.map((_, i) => i)
  const total = agg(allIds)
  const groups = GROUPS.map((g) => ({ ...g, ids: idx((x) => x.group === g.id) })).map((g) => ({ ...g, a: agg(g.ids) }))
  const openG = groups.find((g) => g.id === open)!
  const subs = [...new Set(openG.ids.map((i) => SECTORS[i].sub))].map((name) => ({ name, ids: openG.ids.filter((i) => SECTORS[i].sub === name) }))
    .map((sb) => ({ ...sb, a: agg(sb.ids) })).sort((a, b) => b.a.g - a.a.g)
  const EconIcon = GROUP_ICON.economy
  // REQ: SEC-7. The controls affect exactly the sectors in the displayed totals.
  const controls = (label: string, ids: number[]) => (
    <GroupControls label={label} ids={ids.map(i => SECTORS[i].id)} scenarios={scenarios} target={target} onGroup={onGroup} />
  )

  return (
    <div className="tree">
      <div className="tnode root">
        <span className="ticon"><EconIcon size={20} /></span>
        <div className="tmain">
          <b>{c.name} economy</b>
          <span className="muted">Starting GDP ${c.gdp >= 1000 ? `${(c.gdp / 1000).toFixed(1)}T` : `${c.gdp}B`} <Refs ids={['gdp', 'lf', 'unemp', 'ilo', 'cps', 'wage']} /></span>
        </div>
        <Share {...total} />
        <Change {...total} />
        {controls('Whole economy', allIds)}
      </div>

      <div className="tlevel" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {groups.map((g) => {
          const Icon = GROUP_ICON[g.id]
          const on = g.id === open
          return (
            <div className="tbranch" key={g.id}>
              <button type="button" className={`tnode group${on ? ' open' : ''}`} onClick={() => setOpen(g.id)}
                aria-controls={drillId} aria-expanded={on} style={{ '--cat': GROUP_COLOR[g.id] } as CSSProperties}>{/* REQ: VIS-5 */}
                <span className="ticon"><Icon size={20} /></span>
                <div className="tmain">
                  <b>{g.name}</b>
                  <span className="muted">{g.code}</span>
                </div>
                <Share {...g.a} />
                <Change {...g.a} />
                <ChevronDown size={16} className="chev" />
              </button>
              {controls(g.name, g.ids)}
            </div>
          )
        })}
      </div>

      <div className="tdrill" id={drillId}>
        {subs.map((sb) => {
          const Icon = GROUP_ICON[sb.name] ?? GROUP_ICON[open]
          return (
            <div key={sb.name} className="tsub" style={{ '--cat': GROUP_COLOR[sb.name] ?? GROUP_COLOR[open] } as CSSProperties}>
              {subs.length > 1 && (
                <div className="tnode subgroup">
                  <span className="ticon"><Icon size={18} /></span>
                  <div className="tmain"><b>{sb.name}</b></div>
                  <Share {...sb.a} />
                  <Change {...sb.a} />
                  {controls(sb.name, sb.ids)}
                </div>
              )}
              {sb.ids.sort((a, b) => gdp[b] - gdp[a]).map((i) => {
                const sec = SECTORS[i]
                const Icon2 = SECTOR_ICON[sec.id]
                const values = agg([i])
                const enabled = scenarios.includes(sec.id)
                return (
                  <div key={sec.id} className="tnode leaf">
                    <span className="ticon"><Icon2 size={18} /></span>
                    <div className="tmain">
                      <b>{sec.name}</b>
                      <span className="muted">{sec.id === 'admin' || sec.id === 'bpo' ? 'Clerical roles across industries' : 'Approx. ISIC ' + sec.code}</span>
                    </div>
                    <Share {...values} />
                    <Change {...values} />
                    <Toggle className="mini" checked={enabled} label={`${sec.name} automation ${target}`} onChange={() => onToggle(sec.id)}>
                      <span>{enabled ? 'On' : 'Off'} {target}</span>
                    </Toggle>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Share({ g, jobShare }: { g: number; jobShare: number }) {
  return (
    <div className="tshare">
      <span className="big num">{(g * 100).toFixed(g < 0.1 ? 1 : 0)}%</span>
      <span className="muted">of GDP · {(jobShare * 100).toFixed(jobShare < 0.1 ? 1 : 0)}% of jobs</span>
      <span className="sbar"><i style={{ width: `${Math.min(100, g * 100)}%` }} /></span>
    </div>
  )
}

// REQ: MOD-16, TREE-3, VIS-11. Employment in the snapshot is in millions. Compare headcounts
// at the precision shown, then label the percentage separately from the level.
function Change({ employed, initial, auto, lost, hired, unfilled }: {
  employed: number; initial: number; auto: number; lost: number; hired: number; unfilled: number
}) {
  const jobs = Math.round(employed * 1_000_000)
  const before = Math.round(initial * 1_000_000)
  const ch = (jobs / before - 1) * 100
  const change = Math.abs(ch) < 0.1 ? (ch < 0 ? 'Down <0.1%' : 'Up <0.1%') : `${sign(ch)}%`
  return (
    <div className="tchange">
      <strong className="num">{jobs.toLocaleString('en-US')} jobs</strong>
      <span className={`num ${ch < -0.5 ? 'bad' : ch > 0.5 ? 'good' : 'muted'}`}>
        {jobs === before ? 'Unchanged' : `${change} since Q1 ${START_YEAR}`}
      </span>
      <span className="tactivity muted num">
        {/* REQ: TIME-3 */}{fmtAutomation(auto)} newly automated
        <span className="activity-counts">{fmtPeople(lost)} laid off · {fmtPeople(unfilled)} unfilled · {fmtPeople(hired)} hired</span>
      </span>
    </div>
  )
}
