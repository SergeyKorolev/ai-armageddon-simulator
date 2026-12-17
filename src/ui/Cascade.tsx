import { Cpu, Globe, UserMinus, Users, Wallet, HandCoins, ShoppingBag, Layers, House, HardHat, Landmark, type LucideIcon } from 'lucide-react'
import type { Country } from '../model/countries'
import { START_YEAR, type Snap } from '../model/engine'
import { SECTOR_INDEX } from '../model/sectors'
import { fmtAutomation, fmtPeople, sevColor, sign } from './util'
import { CYCLE } from './icons'

interface N { id: string; x: number; y: number; label: string; value: string; sev: number; note: string; I: LucideIcon }

const BW = 152, BH = 74

// REQ: MOD-16, X-6, OUT-3, G-2, X-1, X-2, X-3
export default function Cascade({ c, s, E0 }: { c: Country; s: Snap; E0: number[] }) {
  const tot0 = E0.reduce((a, b) => a + b, 0)
  const autoShare = s.A.reduce((a, v, i) => a + v * E0[i], 0) / tot0
  const replaced = s.lostAuto.reduce((a, b) => a + b, 0)
  const second = s.lostDemand.reduce((a, b) => a + b, 0)
  const easy = [SECTOR_INDEX.constr, SECTOR_INDEX.hosp, SECTOR_INDEX.retail, SECTOR_INDEX.trans]
  const easyW = easy.reduce((a, i) => a + s.W[i] * s.hours[i] * E0[i], 0) / easy.reduce((a, i) => a + E0[i], 0)
  const ci = SECTOR_INDEX.constr
  const conR = s.E[ci] / E0[ci]
  const ordersSev = (100 - (Math.abs(s.itI - 100) >= Math.abs(s.bpoI - 100) ? s.itI : s.bpoI)) * c.itDep / 25
  const exportsSev = (100 - s.exportsI) / 10
  const remitSev = ((100 - s.remitI) / 10) * Math.min(1, c.remit / 4)
  const construction = [
    { label: 'Construction hires', count: s.swToConstruction },
    { label: 'Later layoffs', count: s.swConstructionLayoffs },
    { label: 'Working there now', count: s.swToConstruction - s.swConstructionLayoffs - s.swConstructionQuits },
  ]

  const nodes: N[] = [
    // REQ: TIME-3
    { id: 'adopt', x: 0, y: 30, label: 'New automation', value: `${fmtAutomation(autoShare)} of work`, sev: autoShare / 0.08, note: `local since Q1 ${START_YEAR}`, I: Cpu },
    { id: 'orders', x: 0, y: 120, label: 'Foreign orders', value: `IT ${sign(s.itI - 100)}%`, sev: ordersSev, note: `Call centres ${sign(s.bpoI - 100)}%`, I: Globe },
    { id: 'abroad', x: 0, y: 210, label: 'Export demand', value: `${sign(s.exportsI - 100)}%`, sev: Math.max(exportsSev, remitSev), note: c.remit ? `Remittances ${sign(s.remitI - 100)}%` : 'No remittances', I: Globe },
    { id: 'replaced', x: 170, y: 30, label: 'Automation cuts', value: fmtPeople(replaced), sev: replaced / c.labor / 0.05, note: 'jobs lost to date', I: UserMinus },
    { id: 'seekers', x: 340, y: 30, label: 'Unemployment', value: `${sign(s.du)} pts`, sev: s.du / 6, note: `${s.u.toFixed(1)}% out of work`, I: Users },
    { id: 'income', x: 340, y: 210, label: 'Household income', value: `${sign(s.income - 100)}%`, sev: (100 - s.income) / 10, note: 'pay and transfers', I: Wallet },
    { id: 'wages', x: 510, y: 30, label: 'Easy-entry pay', value: `${sign((easyW - 1) * 100)}%`, sev: (1 - easyW) / 0.12, note: 'fixed mix of jobs', I: HandCoins },
    { id: 'spend', x: 510, y: 210, label: 'Consumer spending', value: `${sign(s.cons - 100)}%`, sev: (100 - s.cons) / 10, note: `vs Q1 ${START_YEAR}`, I: ShoppingBag },
    { id: 'second', x: 680, y: 30, label: 'Weaker demand', value: fmtPeople(second), sev: second / c.labor / 0.03, note: 'jobs lost to date', I: Layers },
    { id: 'house', x: 680, y: 210, label: 'House prices', value: `${sign(s.house - 100)}%`, sev: (100 - s.house) / 25, note: `vs Q1 ${START_YEAR}`, I: House },
    { id: 'constr', x: 850, y: 120, label: 'Construction jobs', value: `${sign((conR - 1) * 100)}%`, sev: (1 - conR) / 0.25, note: `${fmtPeople(s.E[ci])} employed`, I: HardHat },
    { id: 'banks', x: 850, y: 300, label: 'Budget deficit', value: `${s.deficit.toFixed(1)}% of GDP`, sev: Math.max((s.deficit - 3) / 8, s.credit / 0.08), note: `Credit stress ${(s.credit * 100).toFixed(1)}%`, I: Landmark },
  ]
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]))
  const edges: [string, string, boolean?][] = [
    ['adopt', 'replaced'], ['replaced', 'seekers'], ['replaced', 'income'], ['seekers', 'wages'], ['wages', 'income'],
    ['income', 'spend'], ['seekers', 'house'], ['spend', 'second'], ['spend', 'house'], ['house', 'constr'],
    ['house', 'banks'], ['seekers', 'banks'], ['abroad', 'income'], ['abroad', 'second'], ['orders', 'second'],
    ['second', 'seekers', true],
  ]
  const W = 1010, H = 460
  const clamp = (v: number) => Math.max(0, Math.min(1, v))

  return (
    <div className="cascade scroll">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Cause and effect chain of the AI shock">
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
          </marker>
        </defs>
        <g transform="translate(0,40)">
        {edges.map(([a, b, back]) => {
          const A = byId[a], B = byId[b]
          if (a === 'abroad' && b === 'income' && !c.remit) return null
          const sev = clamp(a === 'abroad' ? (b === 'income' ? remitSev : exportsSev) : A.sev)
          let d: string
          if (back) {
            const x1 = A.x + BW / 2, x2 = B.x + BW / 2 + 30
            const y1 = A.y, y2 = B.y
            d = `M${x1},${y1} C${x1},${y1 - 34} ${x2},${y2 - 34} ${x2},${y2 - 2}`
          } else if (a === 'seekers' && b === 'banks') {
            // Route around the house-price and construction boxes.
            d = 'M470,104 C470,150 840,100 840,190 S890,235 890,296'
          } else if (a === 'wages' || (a === 'seekers' && b === 'house')) {
            const x1 = A.x + BW / 2, x2 = B.x + BW / 2
            d = `M${x1},${A.y + BH} C${x1},152 ${x2},160 ${x2},${B.y - 4}`
          } else if (a === 'orders' || (a === 'abroad' && b === 'second')) {
            const x = B.x + (a === 'orders' ? 45 : 105)
            d = `M${A.x + BW},${A.y + BH / 2} C${A.x + BW + 95},150 ${x},205 ${x},${B.y + BH + 4}`
          } else {
            const x1 = A.x + BW, y1 = A.y + BH / 2, x2 = B.x - 4, y2 = B.y + BH / 2
            const mx = (x1 + x2) / 2
            d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`
          }
          return (
            <path key={a + b} d={d} className="edge" markerEnd="url(#arr)"
              stroke={sev > 0.05 ? sevColor(Math.max(0.35, sev)) : 'var(--line)'}
              strokeWidth={1.2 + 4 * sev} strokeOpacity={0.75} strokeDasharray={back ? '5 4' : undefined}>
              <title>{`${a === 'abroad' && b === 'income' ? 'Remittances' : A.label} → ${B.label}`}</title>
            </path>
          )
        })}
        {nodes.map((n, ni) => {
          // REQ: VIS-5 icon colours cycle through the category palette
          const sv = Math.max(-1, Math.min(1, n.sev))
          return (
            <g key={n.id} className="node" transform={`translate(${n.x},${n.y})`}>
              <rect width={BW} height={BH} rx={10} fill="var(--bg)" stroke={Math.abs(sv) > 0.05 ? sevColor(sv) : 'var(--line)'} />
              <n.I x={14} y={9} width={16} height={16} color={CYCLE[ni % CYCLE.length]} strokeWidth={2} />
              <text x={36} y={22} fontSize={n.label.length > 17 ? 11 : 12} fill="var(--muted)">{n.label}</text>
              <text x={14} y={46} fontSize={n.id === 'orders' ? 13 : n.value.length > 12 ? 15 : 18} fontWeight={600} fill="var(--ink)">{n.value}</text>
              <text x={14} y={65} fontSize={n.id === 'orders' ? 13 : 11} fill={n.id === 'orders' ? 'var(--ink)' : 'var(--muted)'}>{n.note}</text>
            </g>
          )
        })}
        {/* REQ: G-2. Gross transitions include repeat moves, their difference is a headcount. */}
        <g transform="translate(0,300)" className="node">
          <rect width={760} height={BH} rx={10} fill="var(--bg)" stroke="var(--line)" />
          <HardHat x={14} y={12} width={16} height={16} color={CYCLE[0]} />
          <text x={38} y={25} fontSize={14} fontWeight={600} fill="var(--ink)">Software &amp; IT → Construction</text>
          <text x={14} y={44} fontSize={11} fill="var(--muted)">Workers first displaced from software &amp; IT.</text>
          <text x={14} y={60} fontSize={11} fill="var(--muted)">Current jobs also exclude later quits.</text>
          {construction.map(({ label, count }, i) => (
            <g key={label} transform={`translate(${280 + i * 160},0)`}>
              <line x1={0} x2={0} y1={14} y2={60} stroke="var(--line)" />
              <text x={80} y={27} textAnchor="middle" fontSize={12} fill="var(--muted)">{label}</text>
              <text x={80} y={52} textAnchor="middle" fontSize={18} fontWeight={600} fill="var(--ink)">{fmtPeople(count)}</text>
            </g>
          ))}
        </g>
        </g>
        <text x={510} y={H - 8} fontSize={11} fill="var(--muted)" textAnchor="middle">The dashed arrow shows how layoffs from weaker demand can add to unemployment.</text>
      </svg>
    </div>
  )
}
