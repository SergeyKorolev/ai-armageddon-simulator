import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { COUNTRIES, COUNTRY_BY_CODE } from './model/countries'
import { SECTORS } from './model/sectors'
import { SCENARIOS, POLICIES, SOFTWARE_PRODUCTIVITY, setGroupEnabled } from './model/scenarios'
import { simulate, BASELINE_LABEL, DEFAULT_PROFIT_USE, type ProfitUse, DEFAULT_T, END_YEAR, STEPS, quarterLabel, type SimConfig, type Snap, type SimEvent } from './model/engine'
import { linksOf } from './model/links'
import WorkBreakdown from './ui/WorkBreakdown'
import { DEFAULT_ORDER_RESPONSE, ORDER_RESPONSES, type OrderResponse } from './model/foreign'
import { DEFAULT_RECOVERY, RECOVERIES, RECOVERY_RULES, type Recovery } from './model/recovery'
import { GROWTH } from './model/growth'
import { marketShareFor } from './model/market'
import { ENTERPRISE } from './model/enterprise'
import type { MetricId } from './ui/metrics'
import { readRun } from './model/share'
import { timingFor } from './model/news'
import Share from './ui/Share'
import News from './ui/News'
import LineChart from './ui/LineChart'
import Cascade from './ui/Cascade'
import Flows from './ui/Flows'
import { adoptionTarget, fmtPeople, gdpShares, sign } from './ui/util'
import EconomyTree from './ui/EconomyTree'
import GroupControls from './ui/GroupControls'
import Toggle from './ui/Toggle'
import Flag from './ui/Flag'
import Refs from './ui/Refs'
import { SOURCES, SECTOR_EVIDENCE } from './model/sources'
import { SECTOR_ICON, GROUP_ICON, GROUP_COLOR } from './ui/icons'
import type { SectorId } from './model/sectors'
import CountryFigures from './ui/CountryFigures'
import OpeningProjection, { Changes } from './ui/OpeningProjection'

const WorldMap = lazy(() => import('./ui/WorldMap'))

// REQ: SEC-3, SEC-4
const SIDE_GROUPS: { label: string; icon: string; ids: SectorId[] }[] = [
  { label: 'Services · business & digital', icon: 'Business & digital', ids: ['sw', 'bpo', 'admin', 'prof', 'media'] },
  { label: 'Services · finance', icon: 'Finance', ids: ['fin'] },
  { label: 'Services · trade, transport & hospitality', icon: 'Trade, transport & hospitality', ids: ['retail', 'trans', 'hosp'] },
  { label: 'Services · public & social', icon: 'Public & social', ids: ['public', 'edu', 'health'] },
  { label: 'Industry', icon: 'industry', ids: ['manuf', 'constr'] },
  { label: 'Agriculture', icon: 'agri', ids: ['agri'] },
]

const DEFAULT_SCEN = SCENARIOS.filter((s) => s.defaultOn).map((s) => s.id)
const ALL_SECTORS = SCENARIOS.map(s => s.id)
// REQ: CTRL-2. Even the middle option is faster than published forecasts.
const SPEEDS = [[0.6, 'Cautious'], [1, 'Aggressive'], [1.5, 'Extreme']] as const
// REQ: MOD-15. What owners do with the savings they keep.
const PROFIT_CHOICES: [ProfitUse, string, string][] = [
  ['hoard', 'Hoarded', 'Owners keep most of the savings. They invest none of their AI profits and pass on 15% of savings as lower prices.'],
  ['invest', 'Invested', 'Default. Half of what owners keep is invested in building, equipment and software, and 40% of savings reach households as lower prices.'],
  ['share', 'Shared', 'Half of what owners keep is paid out to households and a quarter is invested.'],
]
// REQ: OUT-12. These scenarios vary extra spending and equipment finance.
const RECOVERY_LABEL: Record<Recovery, string> = { switch: 'Switch only', moderate: 'Moderate', strong: 'Strong' }
function recoveryHint(recovery: Recovery, market: boolean) {
  if (recovery === 'switch') return 'Buyers switch spending from existing products to new ones. They place no additional orders.'
  const { householdReserve, drawRate, businessReserve, incomeShare } = RECOVERY_RULES[recovery]
  // REQ: OUT-14. The same choice now scales customer demand with zero reserves.
  if (market) return `Repeat customers and buyers they attract can spend up to ${marketShareFor(recovery) * 100}% of regular pay. Owners can spend up to ${incomeShare * 100}% of eligible extra income.`
  return `Buyers can use up to ${incomeShare * 100}% of eligible extra owner income and ${drawRate * 100 / 4}% of remaining savings each quarter. Household savings start at ${householdReserve * 100}% of annual payroll. Firms have ${businessReserve * 100}% of GDP in reserves for equipment to fill profitable local and export orders.`
}
const countryOptions = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name)).map(x => <option key={x.code} value={x.code}>{x.name}</option>)
const BASE = simulate({ scenarios: [], policies: [], speed: 1, scope: 'all' })

interface Preset { id: string; name: string; apply: () => Partial<SimConfig> & { selected?: string } }
// REQ: CTRL-1, SEC-6. New visits and Quick start use the same settings.
const CURRENT_TRAJECTORY: SimConfig = { scenarios: DEFAULT_SCEN, policies: [], speed: 1, scope: 'all' }
const PRESETS: Preset[] = [
  { id: 'now', name: 'Current trajectory', apply: () => CURRENT_TRAJECTORY },
  { id: 'all', name: 'Everything plausible', apply: () => ({ scenarios: SCENARIOS.map((s) => s.id), policies: [], speed: 1, scope: 'all' }) },
  { id: 'us', name: 'US shock, seen from Poland', apply: () => ({ scenarios: DEFAULT_SCEN, policies: [], speed: 1, scope: 'USA', selected: 'POL' }) },
  { id: 'soft', name: 'Soft landing', apply: () => ({ scenarios: SCENARIOS.map((s) => s.id), policies: POLICIES.map((p) => p.id), speed: 1, scope: 'all' }) },
]

const KIND_LABEL: Record<SimEvent['kind'], string> = {
  automation: 'Automation', labour: 'Jobs', demand: 'Spending', housing: 'Housing', fiscal: 'Budget', spillover: 'Abroad',
}

function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}

export default function App() {
  // REQ: SEC-6, SHARE-1. Respect shared runs even when all sectors are off.
  const [shared] = useState(() => readRun(window.location.search))
  const initial = shared ?? CURRENT_TRAJECTORY
  const [scenarios, setScenarios] = useState(initial.scenarios)
  const [policies, setPolicies] = useState(initial.policies)
  const [speed, setSpeed] = useState(initial.speed)
  const [scope, setScope] = useState(initial.scope)
  // REQ: MOD-15
  const [profits, setProfits] = useState<ProfitUse>(initial.profits ?? DEFAULT_PROFIT_USE)
  // REQ: X-6, SHARE-1
  const [orders, setOrders] = useState<OrderResponse>(initial.orders ?? DEFAULT_ORDER_RESPONSE)
  // REQ: OUT-12, SHARE-1
  const [recovery, setRecovery] = useState<Recovery>(initial.recovery ?? DEFAULT_RECOVERY)
  // REQ: OUT-13, SHARE-1
  const [growth, setGrowth] = useState(initial.growth ?? true)
  // REQ: OUT-14, SHARE-1
  const [market, setMarket] = useState(initial.market ?? true)
  // REQ: OUT-15, SHARE-1
  const [enterprise, setEnterprise] = useState(initial.enterprise ?? true)
  const [selected, setSelected] = useState(shared?.selected ?? 'USA')
  // REQ: TIME-1, SHARE-1. Q1 2026 is also a valid saved date (index zero).
  const [t, setT] = useState(shared?.t ?? DEFAULT_T)
  const [timing] = useState(() => timingFor(shared))
  const [playing, setPlaying] = useState(false)
  const [metric, setMetric] = useState<MetricId>(shared?.metric ?? 'du')
  const [feedScope, setFeedScope] = useState<'country' | 'world'>('country')

  // REQ: G-4, DATA-1. Anchors must clear the actual header after font or width changes.
  const header = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const strip = header.current!
    const measure = () => document.documentElement.style.setProperty('--header-height', strip.offsetHeight + 'px')
    const observer = new ResizeObserver(measure)
    measure()
    observer.observe(strip)
    return () => observer.disconnect()
  }, [])

  // REQ: NEWS-2, SHARE-1. All projections use one dated set of timing assumptions.
  const result = useMemo(() => simulate({ scenarios, policies, speed, scope, profits, orders, recovery, growth, market, enterprise, newsShift: timing.newsShift }),
    [scenarios, policies, speed, scope, profits, orders, recovery, growth, market, enterprise, timing])
  const run = { ...result.config, selected, t, metric, newsDate: timing.newsDate }
  const restore = () => {
    if (!shared) return
    setPlaying(false)
    setT(shared.t)
    setSelected(shared.selected)
    setScope(shared.scope)
    setSpeed(shared.speed)
    setOrders(shared.orders ?? DEFAULT_ORDER_RESPONSE)
    setRecovery(shared.recovery ?? DEFAULT_RECOVERY)
    setGrowth(shared.growth ?? false)
    setMarket(shared.market ?? false)
    setEnterprise(shared.enterprise ?? false)
    setProfits(shared.profits ?? DEFAULT_PROFIT_USE)
    setMetric(shared.metric)
    setScenarios(shared.scenarios)
    setPolicies(shared.policies)
  }
  const goToControls = () => {
    const controls = document.getElementById('controls')!
    controls.scrollTop = 0
    controls.scrollIntoView({ block: 'start' })
    controls.querySelector('button')?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      setT((x) => {
        if (x >= STEPS - 1) { setPlaying(false); return x }
        return x + 1
      })
    }, 140)
    return () => window.clearInterval(id)
  }, [playing])

  const c = COUNTRY_BY_CODE[selected]
  const adopter = scope === 'all' ? c : COUNTRY_BY_CODE[scope]
  // REQ: SEC-7. Group actions share the same selection as individual switches.
  const onGroup = (ids: string[], enabled: boolean) =>
    setScenarios(current => setGroupEnabled(current, ids, enabled))
  const target = adoptionTarget(scope)
  const S = result.series[selected]
  const B = BASE.series[selected]
  const s = S[t]
  const E0 = S[0].E
  const activePreset = PRESETS.find(p => {
    const a = p.apply()
    return JSON.stringify([...(a.scenarios ?? [])].sort()) === JSON.stringify([...scenarios].sort()) &&
      JSON.stringify([...(a.policies ?? [])].sort()) === JSON.stringify([...policies].sort()) &&
      a.speed === speed && a.scope === scope && profits === DEFAULT_PROFIT_USE && orders === DEFAULT_ORDER_RESPONSE &&
      recovery === DEFAULT_RECOVERY && growth && market && enterprise && (!a.selected || a.selected === selected)
  })
  // REQ: TIME-3, TIME-4. Keep date changes independent of scenario choices.
  const seek = (quarter: number) => {
    setPlaying(false)
    setT(quarter)
  }
  // REQ: VIS-11. The country and quarter already have their own headings.
  const headline = (() => {
    if (!scenarios.length) return `All sectors are off. Jobs, pay and GDP stay at their ${BASELINE_LABEL} levels.`
    if (!t) return `AI was already in use before ${BASELINE_LABEL}. The model measures changes from here.`
    const parts: string[] = []
    parts.push(`Unemployment ${Math.abs(s.du) >= 0.05 ? `${s.du > 0 ? 'rises' : 'falls'} to ${s.u.toFixed(1)}%` : `stays near ${s.u.toFixed(1)}%`}`)
    if (Math.abs(s.house - 100) >= 2) parts.push(`house prices ${s.house < 100 ? 'fall' : 'rise'} ${Math.abs(s.house - 100).toFixed(0)}%`)
    if (Math.abs(s.gdp - 100) >= 1) parts.push(`GDP is ${Math.abs(s.gdp - 100).toFixed(1)}% ${s.gdp < 100 ? 'lower' : 'higher'}`)
    return new Intl.ListFormat('en').format(parts) + '.'
  })()

  const feed = result.events.filter((e) => e.t <= t && (feedScope === 'world' || e.code === selected)).slice().reverse()
  const spill = linksOf(selected).slice(0, 10).map(({ code, w }) => ({ code, w, s: result.series[code][t] }))

  // REQ: OUT-1
  const chartDefs: { key: keyof Snap; title: string; sub: string; fmt: (v: number) => string; badUp?: boolean }[] = [
    { key: 'u', title: 'Unemployment rate', sub: '% of the labour force', fmt: (v) => `${v.toFixed(1)}%`, badUp: true },
    { key: 'gdp', title: 'Real GDP', sub: `index, ${BASELINE_LABEL} = 100`, fmt: (v) => v.toFixed(1) },
    { key: 'cons', title: 'Consumer spending', sub: `index, ${BASELINE_LABEL} = 100`, fmt: (v) => v.toFixed(1) },
    { key: 'house', title: 'House prices', sub: `index, ${BASELINE_LABEL} = 100`, fmt: (v) => v.toFixed(0) },
    { key: 'wage', title: 'Average pay', sub: `index, ${BASELINE_LABEL} = 100`, fmt: (v) => v.toFixed(1) },
    { key: 'deficit', title: 'Budget deficit', sub: '% of GDP', fmt: (v) => `${v.toFixed(1)}%`, badUp: true },
  ]

  return (
    <>
      <header ref={header} className="strip">
        <div className="strip-in">
          <div className="brand">
            {/* REQ: BRAND-1 */}
            <h1>AI Armageddon Simulator</h1>
            <span>Explore how AI could affect jobs, pay and housing in 45 economies</span>
          </div>
          <a className="jump" href="#controls">Sectors ({scenarios.length} on)</a>
          <div className="time-controls">
            <div className="timeline">
              <button className="play" aria-label={playing ? 'Pause' : 'Play'} onClick={() => { if (t >= STEPS - 1) setT(0); setPlaying(!playing) }}>
                {playing
                  ? <svg viewBox="0 0 20 20"><rect x="4" y="3" width="4" height="14" rx="1" fill="currentColor" /><rect x="12" y="3" width="4" height="14" rx="1" fill="currentColor" /></svg>
                  : <svg viewBox="0 0 20 20"><path d="M5 3 L17 10 L5 17 Z" fill="currentColor" /></svg>}
              </button>
              <div className="year">{quarterLabel(t).split(' ')[0]}<small>{quarterLabel(t).split(' ')[1]} · drag to scrub</small></div>
              <input type="range" min={0} max={STEPS - 1} value={t} onChange={(e) => seek(Number(e.target.value))} aria-label="Simulation date" aria-valuetext={quarterLabel(t)} aria-describedby="timeline-impact" />
            </div>
            {/* REQ: TIME-3, TIME-4. Keep live changes in sight while scrubbing above the map. */}
            <div className={scenarios.length ? 'timeline-impact active' : 'timeline-impact'} id="timeline-impact">
              {!scenarios.length ? <>
                <span>All sectors off · No change</span>
                <button type="button" className="timeline-action" title="Use the Current trajectory sectors at this date"
                  onClick={() => { setPlaying(false); setScenarios(DEFAULT_SCEN) }}>Enable {DEFAULT_SCEN.length} sectors</button>
              </> : <>
                <strong>{c.name}</strong>
                {t === 0 ? <OpeningProjection series={S} onJump={seek} /> : <>
                  <span className="compare-date">vs {BASELINE_LABEL}</span>
                  <Changes series={S} t={t} />
                </>}
              </>}
            </div>
          </div>
        </div>
      </header>

      <div className="shell" id="results">
        <aside className="side" id="controls">
          <div>
            <div className="group-title">Quick start <a className="mobile-back" href="#results">View results ↑</a></div>
            <div className="presets">
              {PRESETS.map((p) => (
                <button key={p.id} aria-pressed={p === activePreset} className={`chip${p === activePreset ? ' on' : ''}`} onClick={() => {
                  const a = p.apply()
                  setScenarios(a.scenarios ?? []); setPolicies(a.policies ?? []); setSpeed(a.speed ?? 1); setScope(a.scope ?? 'all'); setProfits(DEFAULT_PROFIT_USE)
                  setOrders(DEFAULT_ORDER_RESPONSE)
                  setRecovery(DEFAULT_RECOVERY)
                  setGrowth(true)
                  setMarket(true)
                  setEnterprise(true)
                  if (a.selected) setSelected(a.selected)
                }}>{p.name}</button>
              ))}
            </div>
          </div>

          <div>
            {/* REQ: CTRL-2 */}
            <div className="group-title" id="speed-label">Adoption speed</div>
            <div className="seg speed" role="group" aria-labelledby="speed-label" aria-describedby="speed-hint">
              {SPEEDS.map(([v, label]) => (
                <button key={label} aria-pressed={speed === v} className={speed === v ? 'on' : ''} onClick={() => setSpeed(v)}>
                  {label}<span>{v}×</span>
                </button>
              ))}
            </div>
            <p className="speed-hint muted" id="speed-hint">A 12-month rollout at Aggressive takes 20 months at Cautious or 8 at Extreme. All three are faster than published forecasts. Only adoption timing changes.</p>
            {/* REQ: MOD-8 */}
            <p className="speed-hint muted"><b>Software &amp; IT</b> has a technical ceiling of {SOFTWARE_PRODUCTIVITY}×. Review and rework reduce this to 1.82× per paid hour at full adoption.</p>
          </div>

          <div>
            {/* REQ: MOD-15 */}
            <div className="group-title" id="profits-label">Where AI profits go</div>
            <div className="seg speed" role="group" aria-labelledby="profits-label" aria-describedby="profits-hint">
              {PROFIT_CHOICES.map(([v, label]) => (
                <button key={v} aria-pressed={profits === v} className={profits === v ? 'on' : ''} onClick={() => setProfits(v)}>
                  {label}
                </button>
              ))}
            </div>
            <p className="speed-hint muted" id="profits-hint">{PROFIT_CHOICES.find(([v]) => v === profits)![2]}</p>
          </div>

          <div>
            {/* REQ: X-6 */}
            <div className="group-title" id="orders-label">Outsourced orders</div>
            <div className="seg speed" role="group" aria-labelledby="orders-label" aria-describedby="orders-hint">
              {ORDER_RESPONSES.map(value => (
                <button key={value} aria-pressed={orders === value} className={orders === value ? 'on' : ''} onClick={() => setOrders(value)}>
                  {value === 'shrink' ? 'Shrink' : value === 'flat' ? 'Flat' : 'Grow'}
                </button>
              ))}
            </div>
            <p className="speed-hint muted" id="orders-hint">When a client automates 10% of its work, {orders === 'shrink'
              ? 'its IT orders fall 2.6% and support orders fall 4.6%.'
              : orders === 'flat' ? 'new orders replace all the work it brings in-house.'
                : 'its IT orders rise 3% and support orders rise 1%.'} <Refs ids={['outsourcing']} /></p>
          </div>

          <div>
            {/* REQ: OUT-12 */}
            <div className="group-title" id="recovery-label">Recovery through new demand</div>
            <div className="seg speed" role="group" aria-labelledby="recovery-label" aria-describedby="recovery-hint">
              {RECOVERIES.map(value => (
                <button key={value} aria-pressed={recovery === value} className={recovery === value ? 'on' : ''} onClick={() => setRecovery(value)}>
                  {RECOVERY_LABEL[value]}
                </button>
              ))}
            </div>
            <p className="speed-hint muted" id="recovery-hint">{recoveryHint(recovery, market)} <Refs ids={[market ? 'market' : 'recovery']} /></p>
          </div>

          <div>
            {/* REQ: OUT-14 */}
            <Toggle className="tog" checked={market} onChange={setMarket} label="Repeat customers and business growth" descriptionId="market-hint">
              <b>Repeat customers and business growth</b>
            </Toggle>
            <p className="speed-hint muted" id="market-hint">
              {market ? 'Households and firms start with no reserves for new products. Under Moderate or Strong recovery, past sales can bring customers back and firms can use profits from extra sales to buy equipment.'
                : 'Moderate and Strong recovery give households and firms limited opening funds. Regular pay cannot fund extra purchases.'}{' '}
              <Refs ids={[market ? 'market' : 'recovery']} />
            </p>
          </div>

          <div>
            {/* REQ: OUT-13 */}
            <Toggle className="tog" checked={growth} onChange={setGrowth} label="Productivity pay and startups" descriptionId="growth-hint">
              <b>Productivity pay and startups</b>
            </Toggle>
            <p className="speed-hint muted" id="growth-hint">
              {growth ? <>
                {profits === 'hoard' ? 'Hoarded profits leave no AI savings for worker bonuses.'
                  : `Workers can receive ${GROWTH.payShare * 100}% of AI savings left after other commitments.`}{' '}
                {recovery === 'switch' ? 'Switch only rules out extra purchases.' : `Up to ${GROWTH.workerShare * 100}% of eligible extra earnings can fund new purchases.`}{' '}
                Startups need profitable orders and installed equipment. They can reinvest or close.
              </> : enterprise ? 'Worker bonuses are off. Only independently funded startups can enter.'
                : 'Worker bonuses and startup entry are off.'}{' '}
              <Refs ids={['growth']} />
            </p>
          </div>

          <div>
            {/* REQ: OUT-15 */}
            <Toggle className="tog" checked={enterprise} onChange={setEnterprise} label="Wages, new firms and exports" descriptionId="enterprise-hint">
              <b>Wages, new firms and exports</b>
            </Toggle>
            <p className="speed-hint muted" id="enterprise-hint">
              {enterprise ? `Hourly pay can rise or fall with last quarter’s net output per paid hour, hiring pressure and what firms can afford. Owners can invest up to ${ENTERPRISE.equityShare * 100}% of eligible current income in new firms with profitable orders, including from abroad.`
                : 'Hourly pay responds to hiring pressure alone. Independent startup funding is off, and past deliveries have no effect on a supplier’s share of foreign orders.'}{' '}
              <Refs ids={['enterprise']} />
            </p>
          </div>

          <div>
            {/* REQ: X-4 */}
            <div className="group-title">Where AI is adopted</div>
            <div className="seg scope">
              <button className={scope === 'all' ? 'on' : ''} onClick={() => setScope('all')}>Everywhere</button>
              <button className={scope !== 'all' ? 'on' : ''} onClick={() => setScope(adopter.code)}>
                Only {adopter.name}
              </button>
            </div>
            {scope !== 'all' && scope !== selected && (
              <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>
                Viewing {c.name}. Additional automation and policies apply only {target}. Choose any pair above the map.
                {' '}<button className="text-button" onClick={() => setScope(selected)}>Switch adoption to {c.name}</button>
              </p>
            )}
          </div>

          <div>
            <div className="group-title">Further automation by sector</div>
            <GroupControls label="Whole economy" ids={ALL_SECTORS} scenarios={scenarios} target={target} onGroup={onGroup} />
            <p className="muted" style={{ fontSize: 13, margin: '8px 0 6px' }}>Shares are for {c.name}. Dates show when {adopter.name} reaches half each sector’s assumed automation ceiling. <Refs ids={['assumptions']} /></p>
            <div className="toggles">
              {SIDE_GROUPS.map((g) => {
                const GIcon = GROUP_ICON[g.icon]
                const shares = gdpShares(c)
                const gi = g.ids.map((id) => SECTORS.findIndex((x) => x.id === id))
                const gGdp = gi.reduce((a, i) => a + shares[i], 0)
                const gJobs = gi.reduce((a, i) => a + E0[i], 0)
                return (
                  <div key={g.label} className="sgroup" style={{ '--cat': GROUP_COLOR[g.icon] } as CSSProperties}>{/* REQ: VIS-5 */}
                    <div className="snode">
                      <span className="ticon"><GIcon size={18} /></span>
                      <div className="snode-main">
                        <b>{g.label}</b>
                        <span className="muted">{fmtPeople(gJobs)} workers · {((gJobs / E0.reduce((a, b) => a + b, 0)) * 100).toFixed(1)}% of jobs <Refs ids={['lf', 'ilo', 'cps']} /></span>
                      </div>
                      <div className="snode-share">
                        <span className="big num">{(gGdp * 100).toFixed(1)}%</span>
                        <span className="muted">of GDP <Refs ids={['gdp', 'wage']} /></span>
                      </div>
                      <GroupControls label={g.label} ids={g.ids} scenarios={scenarios} target={target} onGroup={onGroup} />
                    </div>
                    <div className="schildren">
                    {g.ids.map((id) => {
                      const sc = SCENARIOS.find((x) => x.id === id)!
                      const on = scenarios.includes(sc.id)
                      const Icon = SECTOR_ICON[sc.id as SectorId]
                      const i = SECTORS.findIndex((x) => x.id === sc.id)
                      const ex = Object.values(sc.exposure)[0] ?? 0
                      const half = on ? result.series[adopter.code].findIndex(x => x.A[i] >= ex / 2) : -1
                      return (
                        <div key={sc.id} className={`tog sector${on ? ' on' : ''}`}>
                          <Toggle className="sector-control" checked={on} label={sc.name} onChange={() => setScenarios(toggle(scenarios, sc.id))}>
                          <b><span className="ticon2"><Icon size={16} /></span>{sc.name}</b>
                          <span className="tstat">{(shares[i] * 100).toFixed(1)}% of GDP · {fmtPeople(E0[i])} workers</span>
                          {on && <>
                            <span className="desc">{sc.blurb}</span>
                            <span className="meta">
                              {id === 'sw' && <span className="tag">Capacity per hour · {result.series[adopter.code][t].productivity[i].toFixed(2)}×</span>}
                              <span className="tag">Assumed ceiling · {Math.round(ex * 100)}% of work</span>
                              <span className="tag">Half in {adopter.name} · {half >= 0 ? quarterLabel(half) : `after ${END_YEAR}`}</span>
                            </span>
                          </>}
                          </Toggle>
                          {on && <span className="evid">{sc.evidence} <Refs ids={SECTOR_EVIDENCE[sc.id] ?? []} /></span>}
                        </div>
                      )
                    })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div>
            <div className="group-title"><span>Policy responses</span><span>{policies.length} on</span></div>
            <p className="muted note">Policies apply {scope === 'all' ? 'worldwide' : 'only in ' + adopter.name} when sectors are enabled.</p>
            <div className="toggles">
              {POLICIES.map((p) => {
                const on = policies.includes(p.id)
                return (
                  <Toggle key={p.id} className="tog" checked={on} label={p.name} onChange={() => setPolicies(toggle(policies, p.id))}>
                    <b>{p.name}</b>
                    <span className="desc">{p.blurb}</span>
                  </Toggle>
                )
              })}
            </div>
          </div>
        </aside>

        <main className="main">
          <section className="run">
            {/* REQ: X-4, SHARE-1. Compare any adopter and destination on the same timeline. */}
            <div className="country-pair">
              <label>Country
                <select value={selected} onChange={(e) => setSelected(e.target.value)}>{countryOptions}</select>
              </label>
              <label>Where AI is adopted
                <select value={scope} onChange={(e) => setScope(e.target.value)}>
                  <option value="all">Everywhere</option>
                  {countryOptions}
                </select>
              </label>
            </div>
            <Share run={run} snapshot={s} />
            {shared ? <div className="shared-info">
              <span>Shared run · {scenarios.length} sectors · {policies.length} policies · {speed}× · profits {PROFIT_CHOICES.find(([v]) => v === profits)![1].toLowerCase()} · orders {orders} · recovery {RECOVERY_LABEL[recovery].toLowerCase()} · productivity pay and startups {growth ? 'on' : 'off'} · repeat customers and business growth {market ? 'on' : 'off'} · wages, new firms and exports {enterprise ? 'on' : 'off'} · {scope === 'all' ? 'Worldwide' : 'Adoption only in ' + adopter.name}</span>
              <button className="text-button" onClick={goToControls}>Remix this run</button>
              <button className="text-button" onClick={restore}>Restore original</button>
            </div> : new URLSearchParams(location.search).has('run') && <p role="status">This link could not be read. The simulator opened with Current trajectory.</p>}
            <Suspense fallback={<div className="mapcard" style={{ aspectRatio: '2 / 1' }}>Loading the world map…</div>}>
              <WorldMap result={result} t={t} metric={metric} setMetric={setMetric} selected={selected} onSelect={setSelected} />
            </Suspense>
            <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>
              Select a country to view it. Lines show its strongest trade, outsourcing and remittance links.
            </p>
          </section>

          <section className="country-results">
            <div className="chead">
              <div>
                <h2 className="ctitle"><Flag code={c.code} size={36} />{c.name}</h2>
                <p className="headline">{headline}</p>
              </div>
            </div>
            {/* REQ: TIME-3. Business surveys measure use, not employment effects. */}
            <details className="prior-ai">
              <summary>Earlier AI use and the model baseline</summary>
              <p>In September 2023, 3.7% of US firms reported using AI to produce goods or services in the previous two weeks. <Refs ids={['us-use']} /></p>
              <p>In a separate EU survey, 13.5% of businesses with at least 10 employees used AI in 2024. That rose to 32.5% in 2026. <Refs ids={['eu-use']} /></p>
              <p>The surveys ask different questions. Neither measures jobs lost. The model estimates changes from {BASELINE_LABEL} onward. The 2026 results are simulated.</p>
            </details>
            {/* REQ: VIS-10, VIS-12, OUT-2 */}
            <CountryFigures c={c} series={S} t={t} />
            <WorkBreakdown s={s} t={t} country={c.name} growth={growth} market={market} enterprise={enterprise} />
            {/* REQ: VIS-8, DATA-1. Fixed inputs stay separate from the live results. */}
            <h3 className="inputs-title">Fixed country inputs</h3>
            <dl className="facts" aria-label={`${c.name} fixed inputs`}>
              <div>
                <dt>Labour force</dt>
                <dd>{fmtPeople(c.labor)}<Refs ids={['lf']} /></dd>
              </div>
              <div>
                <dt>AI readiness</dt>
                <dd><span>{Math.round(c.ready * 100)}<small>/100</small></span><Refs ids={['aipi']} /></dd>
              </div>
              <div>
                <dt>Exports as a share of GDP</dt>
                <dd>{c.exportsGdp}%<Refs ids={['exp', 'comtrade']} /></dd>
              </div>
              <div>
                <dt>IT work for foreign clients</dt>
                <dd>{Math.round(c.itDep * 100)}%<Refs ids={['outsourcing']} /></dd>
              </div>
              {c.remit >= 1 && <div>
                <dt>Remittances as a share of GDP</dt>
                <dd>{c.remit}%<Refs ids={['remit']} /></dd>
              </div>}
            </dl>
          </section>

          <section>
            <div className="sec-title">
              <h2>Economy breakdown</h2>
              <p className="muted">Jobs in <span className="caption-date">{quarterLabel(t)}.</span> Shares and changes use {BASELINE_LABEL} as the baseline. Select a branch for details.</p>
            </div>
            {/* REQ: DATA-7 */}
            <p className="muted note">{c.employmentSource} <Refs ids={c.code === 'USA' ? ['cps', 'cps-role', 'cps-detail'] : ['ilo', 'cps', 'cps-role', ...(c.code === 'IND' ? ['nasscom'] : [])]} /></p>
            <EconomyTree scope={scope} c={c} s={s} E0={E0} scenarios={scenarios} onGroup={onGroup} onToggle={(id) => setScenarios(toggle(scenarios, id))} />
          </section>

          <section>
            <div className="sec-title">
              <h2>How the shock travels</h2>
              <p className="muted">Each box is one link in the chain at <span className="caption-date">{quarterLabel(t)}.</span> Thicker arrows show larger changes.</p>
            </div>
            <Cascade c={c} s={s} E0={E0} />
          </section>

          <section>
            <div className="sec-title">
              <h2>Further automation vs baseline</h2>
              <p className="muted">Hover a chart to read any quarter. The dashed line holds automation at its {BASELINE_LABEL} level.</p>
            </div>
            <div className="charts">
              {chartDefs.map((d) => (
                <LineChart key={d.key} title={d.title} sub={d.sub} values={S.map((x) => x[d.key] as number)} base={B.map((x) => x[d.key] as number)} t={t} fmt={d.fmt} badUp={d.badUp} />
              ))}
            </div>
          </section>

          <section>
            <div>
              <div className="sec-title"><h2>Where displaced workers went</h2></div>
              <p className="muted" style={{ fontSize: 13, marginBottom: 8 }}>Each person appears once, from their first job loss to their current job or search. Total cuts above include repeat layoffs.</p>
              <Flows m={result.flowsAt[selected][t]} />
            </div>
          </section>

          <section className="two">
            <div>
              <div className="sec-title">
                <h2>Chain of events</h2>
                <div className="seg" style={{ width: 240 }}>
                  <button className={feedScope === 'country' ? 'on' : ''} onClick={() => setFeedScope('country')}>{c.name.length > 14 ? 'This country' : c.name}</button>
                  <button className={feedScope === 'world' ? 'on' : ''} onClick={() => setFeedScope('world')}>World</button>
                </div>
              </div>
              <div className="feed">
                {feed.length === 0 && <p className="empty">No event thresholds crossed by {quarterLabel(t)}. Smaller changes still appear in the charts.</p>}
                {feed.slice(0, 200).map((e, i) => (
                  <div key={i} className={`ev s${e.sev}`}>
                    <span className="when">{quarterLabel(e.t)}</span>
                    <div className="what">
                      <span className="k">{KIND_LABEL[e.kind]}</span>
                      {feedScope === 'world' && <button className="cty" onClick={() => setSelected(e.code)}><Flag code={e.code} size={12} />{COUNTRY_BY_CODE[e.code].name}</button>}
                      <b>{e.title}</b>
                      <p>{e.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="sec-title"><h2>Linked economies</h2><p className="muted">Click a row to open it</p></div>
              <div className="scroll">
                <table>
                  <thead><tr><th>Country</th><th>Link</th><th className="r">Unemployment</th><th className="r">GDP</th></tr></thead>
                  <tbody>
                    {spill.map((r) => (
                      <tr key={r.code} className="click" onClick={() => setSelected(r.code)}>
                        <td><button className="fl text-button"><Flag code={r.code} size={14} />{COUNTRY_BY_CODE[r.code].name}</button></td>
                        <td><span className="minibar" style={{ width: Math.max(3, (r.w / spill[0].w) * 60), background: 'var(--accent)' }} /></td>
                        <td className={`r ${r.s.du > 0.5 ? 'bad' : ''}`}>{sign(r.s.du)} pts</td>
                        <td className={`r ${r.s.gdp < 99 ? 'bad' : ''}`}>{sign(r.s.gdp - 100)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section>
            <div className="sec-title"><h2>How the model works</h2></div>
            <div className="method">
              <div>
                <h3>1. Automation waves</h3>
                <p>Each switch sets a ceiling on how much of the work still done by people in {BASELINE_LABEL} could be automated. Adoption follows an S-curve. Lower readiness delays it, and lower wages also delay physical automation. Extra demand can offset some lost jobs. <Refs ids={['assumptions']} /></p>
              </div>
              <div>
                <h3>2. Labour market</h3>
                <p>Review and rework absorb a quarter of automated time. Firms shorten paid hours, leave some departures unfilled and lay off a share of remaining surplus staff. Retraining helps fill vacancies. New products require investment, paying customers and an expected profit. The labour force stays fixed. <Refs ids={['staffing', 'new-work', 'ui-cover']} /></p>
              </div>
              <div>
                <h3>3. Spending and housing</h3>
                <p>Under Invested, households receive 40% of net automation savings as lower prices, and owners invest half of what they keep. Pay, transfers and capital income affect spending. Spending, unemployment and debt influence house prices, which affect construction. Extra public debt raises borrowing costs. Individual mortgages are outside the model. {/* REQ: MOD-9, MOD-12 */}<Refs ids={['bis', 'housing', 'supply']} /></p>
              </div>
              <div>
                <h3>4. Links between countries</h3>
                <p>Client automation can replace outsourced work or make more projects affordable. The orders control sets the net effect. Exports, remittances and foreign AI receipts respond one quarter later. Countries cannot be their own foreign clients or suppliers. <Refs ids={['outsourcing', 'assumptions']} /></p>
                {/* REQ: OUT-15, X-7 */}
                {enterprise && <p>Overseas orders can support a firm’s first sale even where local AI adoption stays flat. Deliveries influence future orders from abroad. <Refs ids={['enterprise']} /></p>}
              </div>
              <div>
                <h3>Data</h3>
                <p>Employment shares combine industry and occupation counts with proxy splits for detailed roles. Customer support includes service representatives across industries. The economy breakdown identifies the data used for each country. GDP and pay use rounded starting estimates and simulated percentage changes. <Refs ids={['ilo', 'cps', 'cps-role', 'cps-detail', 'rents']} /></p>
              </div>
              <div>
                <h3>Read it as a what-if</h3>
                <p>Compare the same 15 sectors across 45 economies under different assumptions. The baseline holds existing automation, output and jobs constant. The model does not estimate job losses before {BASELINE_LABEL}. These scenarios omit inflation, population growth and other economic shocks. The coefficients are illustrative.</p>
              </div>
            </div>
          </section>

          {/* REQ: DATA-1 */}
          <section id="sources">
            <div className="sec-title"><h2>Data sources</h2></div>
            <ol className="srclist">
              {SOURCES.map((x) => (
                <li key={x.id} id={`src-${x.n}`}>
                  {x.url ? <a href={x.url} target="_blank" rel="noreferrer">{x.label}</a> : <b>{x.label}</b>}
                  <span className="muted"> · {x.what}</span>
                  {x.url && <span className="url">{x.url}</span>}
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>
      <News timing={timing} scenarios={scenarios} />
      <footer>What-if simulation · Rounded 2023–24 starting estimates · Open source under MIT</footer>
    </>
  )
}
