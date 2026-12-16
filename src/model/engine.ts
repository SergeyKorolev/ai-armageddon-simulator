import { COUNTRIES, type Country } from './countries'
import { allocateAiPayment, foreignDemand } from './foreign'
import { SECTORS, SECTOR_INDEX, type SectorId } from './sectors'
import { ADOPTION_ACCELERATION, SCENARIOS } from './scenarios'
import { hire, initialLabour, layOff } from './labour'

// REQ: TIME-1, TIME-2
export const START_YEAR = 2026
export const END_YEAR = 2040
export const YEARS = END_YEAR - START_YEAR + 1
export const STEPS = YEARS * 4 // quarters
// The initial slider position is independent of the first observation.
export const DEFAULT_T = (2027 - START_YEAR) * 4
export const BASELINE_LABEL = `Q1 ${START_YEAR}`
export const yearOf = (t: number) => START_YEAR + t / 4
export const quarterLabel = (t: number) => `${START_YEAR + Math.floor(t / 4)} Q${(t % 4) + 1}`

const NS = SECTORS.length
const iSW = SECTOR_INDEX.sw
const iBPO = SECTOR_INDEX.bpo
const iCON = SECTOR_INDEX.constr

export interface SimConfig {
  scenarios: string[]
  policies: string[]
  speed: number // 0.6 slow, 1 base, 1.5 fast
  newsShift?: Record<string, number> // NEWS-2. Positive quarters move a sector’s curve earlier.
  scope: 'all' | string // 'all' or a country code
}

export interface Snap {
  u: number // unemployment rate, %
  du: number // change vs start, percentage points
  gdp: number // real GDP, index start = 100
  cons: number // consumer spending index
  income: number // cash income index (wages, benefits, remittances, policy dividends)
  house: number // house price index
  wage: number // average wage index
  deficit: number // budget deficit, % GDP
  debt: number // public debt, % GDP
  laborShare: number // % of national income
  stress: number // 0..100 composite
  credit: number // mortgage/credit stress 0..1
  exportsI: number
  itI: number
  bpoI: number
  remitI: number
  unemployed: number // millions
  E: number[] // employment by sector, millions
  W: number[] // wage index by sector
  A: number[] // share of baseline work newly automated since the first observation
  lostAuto: number[] // cumulative jobs cut because of automation, millions
  lostDemand: number[] // cumulative jobs cut because demand fell
  hired: number[] // cumulative hires, including workers initially unemployed
  swToConstruction: number // gross construction hires from the software displacement group, millions
  swConstructionLayoffs: number // subsequent construction layoffs in that group, millions
  aiPay: number // USD bn/yr paid to foreign AI providers
  aiRent: number // USD bn/yr received from abroad (AI exporters)
}

export interface SimEvent {
  t: number
  code: string
  sev: 1 | 2 | 3
  kind: 'automation' | 'labour' | 'demand' | 'housing' | 'fiscal' | 'spillover'
  title: string
  text: string
}

export interface SimResult {
  config: SimConfig
  series: Record<string, Snap[]>
  flows: Record<string, number[][]> // origin sector -> destination sector (or NS = still jobless), millions, at final step
  flowsAt: Record<string, number[][][]> // per step
  events: SimEvent[]
}

interface Static {
  c: Country
  E0: number[]
  wageBill0: number[] // USD bn/yr
  Q0: number[] // value added, USD bn/yr
  LF: number
  U0: number
  YL0: number
  K0: number
  R0: number
  tradeX: number // export intensity 0..1
}

function prep(c: Country): Static {
  const LF = c.labor
  const U0 = LF * c.unemp / 100
  const emp = LF - U0
  const E0 = SECTORS.map((s) => emp * c.shares[s.id])
  const wrel = SECTORS.map((s) => s.wage)
  const raw = E0.map((e, i) => e * wrel[i])
  const rawSum = raw.reduce((a, b) => a + b, 0)
  const YL0 = 0.55 * c.gdp
  const wageBill0 = raw.map((r) => (r / rawSum) * YL0)
  const Q0 = raw.map((r) => (r / rawSum) * c.gdp)
  return { c, E0, wageBill0, Q0, LF, U0, YL0, K0: 0.45 * c.gdp, R0: (c.remit / 100) * c.gdp, tradeX: Math.min(1, c.exportsGdp / 60) }
}

const logistic = (x: number) => 1 / (1 + Math.exp(-x))

// REQ: MOD-1
function adoption(year: number, sc: (typeof SCENARIOS)[number], c: Country, speed: number, shift = 0): number {
  // REQ: NEWS-2. Shift the curve before normalising it to the common opening quarter.
  let lag = (1 - c.ready) * 7
  if (sc.kind === 'physical') {
    const wf = Math.max(0.15, Math.min(1, c.wage / 40))
    lag += (1 - wf) * 6
  }
  const x0 = START_YEAR
  // REQ: MOD-8. Compress the whole rollout, including readiness delays.
  // Keep news shifts in Expected quarters and the simulation clock unchanged.
  const mid = (sc.mid - x0 + lag) / ADOPTION_ACCELERATION - shift / 4
  const width = sc.width / ADOPTION_ACCELERATION
  const a = logistic(((year - x0) * speed - mid) / width)
  // REQ: TIME-3. The starting point on this curve is a timing parameter.
  // Only additional automation after the opening observation affects projections.
  const a0 = logistic(-mid / width)
  return Math.max(0, (a - a0) / (1 - a0))
}

// REQ: MOD-4, MOD-6. All inputs are ratios, including excess unemployment.
export function housingStep(house: number, spending: number, excessU: number, debt: number, stimulus: number) {
  const credit = Math.min(0.12, debt * (excessU + 0.3 * Math.max(0, 1 - house)))
  const target = 1 + 1.3 * (spending - 1) - 1.6 * excessU * (0.5 + debt) + 1.5 * stimulus - credit
  return { credit, price: house + 0.12 * (Math.max(0.35, target) - house) }
}

export function simulate(cfg: SimConfig): SimResult {
  const statics = COUNTRIES.map(prep)
  const active = SCENARIOS.filter((s) => cfg.scenarios.includes(s.id))
  const inScope = (code: string) => cfg.scope === 'all' || cfg.scope === code
  const pol = (code: string, id: string) => inScope(code) && cfg.policies.includes(id)

  // Automation shares depend only on time, so compute them for all countries up front.
  const autoA: Record<string, number[][]> = {}
  for (const s of statics) {
    const rows: number[][] = []
    for (let t = 0; t < STEPS; t++) {
      const y = yearOf(t)
      const keep = new Array(NS).fill(1)
      if (inScope(s.c.code)) {
        for (const sc of active) {
          const a = adoption(y, sc, s.c, cfg.speed, cfg.newsShift?.[sc.id])
          for (const [sid, ex] of Object.entries(sc.exposure)) keep[SECTOR_INDEX[sid as SectorId]] *= 1 - (ex ?? 0) * a
        }
      }
      rows.push(keep.map((k) => 1 - k))
    }
    autoA[s.c.code] = rows
  }

  // Mutable state per country
  type Live = ReturnType<typeof initialLabour> & {
    W: number[]; cons: number; house: number; debtBn: number
    lostAuto: number[]; lostDemand: number[]
    aiRentIn: number; importI: number; lowIdx: number; extra: number[]
  }
  const live: Record<string, Live> = {}
  for (const s of statics) {
    live[s.c.code] = {
      ...initialLabour(s.E0, s.U0),
      W: new Array(NS).fill(1),
      cons: 1, house: 1, debtBn: (s.c.govDebt / 100) * s.c.gdp,
      lostAuto: new Array(NS).fill(0), lostDemand: new Array(NS).fill(0),
      aiRentIn: 0, importI: 1, lowIdx: 1, extra: new Array(NS).fill(0),
    }
  }

  const series: Record<string, Snap[]> = Object.fromEntries(statics.map((s) => [s.c.code, []]))
  const flowsAt: Record<string, number[][][]> = Object.fromEntries(statics.map((s) => [s.c.code, []]))
  const events: SimEvent[] = []
  const fired = new Set<string>()
  const fire = (key: string, e: SimEvent) => { if (!fired.has(key)) { fired.add(key); events.push(e) } }

  for (let t = 0; t < STEPS; t++) {
    const prevImport: Record<string, number> = {}
    const prevLow: Record<string, number> = {}
    for (const s of statics) {
      prevImport[s.c.code] = live[s.c.code].importI
      prevLow[s.c.code] = live[s.c.code].lowIdx
    }
    const receipts = { us: 0, china: 0 }

    for (const s of statics) {
      const c = s.c
      const L = live[c.code]
      const A = autoA[c.code][t]
      // REQ: TIME-1, OUT-2. Q1 is an observation, before the first quarter of activity.
      if (t === 0 || !active.length) {
        const zeroes = () => new Array<number>(NS).fill(0)
        series[c.code].push({
          u: c.unemp, du: 0, gdp: 100, cons: 100, income: 100, house: 100, wage: 100,
          deficit: 3, debt: c.govDebt + t * 3 / 4, laborShare: 55, stress: 0, credit: 0,
          exportsI: 100, itI: 100, bpoI: 100, remitI: 100, unemployed: s.U0,
          E: [...s.E0], W: [...L.W], A: [...A], lostAuto: zeroes(), lostDemand: zeroes(), hired: zeroes(),
          swToConstruction: 0, swConstructionLayoffs: 0, aiPay: 0, aiRent: 0,
        })
        flowsAt[c.code].push(Array.from({ length: NS }, () => new Array<number>(NS + 1).fill(0)))
        continue
      }
      const prevSnap = series[c.code][t - 1]
      const du0 = prevSnap ? Math.max(0, prevSnap.du / 100) : 0

      // REQ: X-1, X-2, X-3
      // Foreign channels (one-quarter lag for trade and remittances)
      const { itI, bpoI, exportsI, remitI, itClients, bpoClients } = foreignDemand(c, t, autoA, prevImport, prevLow)

      // REQ: POL-1
      // Policy levers
      const sn = pol(c.code, 'safetynet'), rt = pol(c.code, 'retrain'), tx = pol(c.code, 'aitax'), pw = pol(c.code, 'publicworks'), ez = pol(c.code, 'easing')
      const pwBoost = pw ? Math.min(0.18, 2.2 * du0) : 0

      // Sector demand and labour demand
      const N: number[] = []
      const dem: number[] = []
      let gdp = 0
      let replaced = 0
      for (let i = 0; i < NS; i++) {
        const sec = SECTORS[i]
        const xs = sec.trade * s.tradeX
        let d = 1 + sec.cons * (1 - xs) * (L.cons - 1) + xs * (exportsI - 1) + sec.house * (L.house - 1)
        if (i === iSW) d += c.itDep * (itI - 1)
        if (i === iBPO) d += c.itDep * (bpoI - 1)
        if (i === iCON) d += pwBoost
        d = Math.max(0.25, d)
        dem.push(d)
        const out = d * (1 + sec.rebound * A[i])
        gdp += s.Q0[i] * out
        replaced += s.wageBill0[i] * A[i] * out
        const wageResp = 1 + 0.35 * (1 - L.W[i])
        N.push(s.E0[i] * (1 - A[i]) * out * wageResp + L.extra[i])
      }

      // REQ: MOD-2, MOD-3
      // Layoffs: split between automation and falling demand
      for (let i = 0; i < NS; i++) {
        if (L.E[i] > N[i]) {
          const cut = 0.3 * (L.E[i] - N[i])
          const sec = SECTORS[i]
          const autoGap = s.E0[i] * (1 - (1 - A[i]) * (1 + sec.rebound * A[i]))
          const demGap = Math.max(0, s.E0[i] * (1 - A[i]) * (1 + sec.rebound * A[i]) * (1 - dem[i]))
          const fa = autoGap + demGap > 0 ? autoGap / (autoGap + demGap) : 0
          layOff(L, i, cut)
          L.lostAuto[i] += cut * fa
          L.lostDemand[i] += cut * (1 - fa)
        }
      }

      // REQ: MOD-2
      // Job search: displaced people flow towards easy-entry sectors
      const U = L.unemployed
      const bar = SECTORS.map((sec) => sec.barrier + (rt && ['health', 'edu', 'constr', 'trans'].includes(sec.id) ? 0.3 : 0))
      const tw = s.E0.map((e, i) => e * bar[i])
      const twSum = tw.reduce((a, b) => a + b, 0)
      const match = rt ? 0.55 : 0.32
      const excess = Math.max(0, U - s.U0)
      for (let i = 0; i < NS; i++) {
        const vac = Math.max(0, N[i] - L.E[i])
        const seekers = (excess * tw[i]) / twSum
        // wages: vacancies push up, crowds of applicants push down
        const press = seekers / Math.max(1e-6, L.E[i])
        L.W[i] = Math.max(0.7, Math.min(1.3, L.W[i] + 0.04 * (vac / L.E[i]) - 0.045 * press * (rt ? 0.7 : 1)))
        if (vac <= 0 || U <= 0) continue
        hire(L, i, Math.min(vac, U * 0.5, vac * match * (0.5 + bar[i])))
      }
      // REQ: MOD-6
      // New kinds of work: cheaper services, new businesses and AI-related tasks slowly
      // re-employ part of the jobless, mostly in easy-entry sectors and at lower pay.
      const newWork = Math.max(0, L.unemployed - s.U0) * (rt ? 0.045 : 0.025)
      if (newWork > 0) {
        for (let i = 0; i < NS; i++) L.extra[i] += hire(L, i, (newWork * tw[i]) / twSum)
      }
      const Unem = L.unemployed
      const u = (Unem / s.LF) * 100
      const du = u - c.unemp

      // REQ: MOD-3
      // Incomes
      let YL = 0
      for (let i = 0; i < NS; i++) YL += (s.wageBill0[i] / s.E0[i]) * L.E[i] * L.W[i]
      const avgWage = s.YL0 / (s.LF - s.U0)
      const rr = Math.min(0.9, c.rr + (sn ? 0.25 : 0))
      const dB = Math.max(0, Unem - s.U0) * avgWage * rr
      const ubi = sn ? 0.07 * s.YL0 * Math.min(1, Math.max(0, du) / 3) : 0
      const aiCost = 0.3 * replaced
      const aiPay = aiCost * (1 - c.domAI)
      // REQ: MOD-7. Allocate each payment before pooling so an importer cannot pay itself.
      const payment = allocateAiPayment(c.code, aiPay)
      receipts.us += payment.us
      receipts.china += payment.china
      const profit = replaced - aiCost
      const tax = tx ? 0.3 * profit : 0
      const R = s.R0 * remitI
      const HI0 = s.YL0 + s.R0
      const HI = YL + dB + ubi + R + tax
      const priceSavings = 0.4 * profit
      const K = s.K0 + profit - priceSavings - tax + L.aiRentIn
      // REQ: MOD-3, MOD-6
      // Spending: wages and transfers, plus part of the automation savings passed on as lower prices
      const realInc = (HI + priceSavings) / HI0
      const capInc = K / s.K0
      // Central banks cut rates automatically as unemployment rises; the easing policy goes further.
      const stim = Math.min(0.05, 0.6 * Math.max(0, du / 100)) * (ez ? 1.8 : 1)
      const consTarget = 1 + 0.65 * (realInc - 1) + 0.12 * (capInc - 1) - 0.5 * Math.max(0, du / 100) + 0.4 * stim
      L.cons += 0.35 * (consTarget - L.cons)

      // REQ: MOD-4, MOD-5
      const { credit, price } = housingStep(L.house, L.cons, Math.max(0, du / 100), c.hhDebt / 100, stim)
      L.house = price

      // REQ: MOD-5
      // GDP, government
      gdp += L.aiRentIn - aiPay
      const gdpI = gdp / c.gdp
      const dRev = 0.3 * (YL - s.YL0) + 0.22 * (K - s.K0) + tax
      const programs = (rt ? 0.003 * c.gdp * Math.min(1, Math.max(0, du) / 2) : 0) + (pw ? pwBoost * s.Q0[iCON] : 0)
      const dSpend = dB + ubi + tax + programs
      const deficit = 3 + ((dSpend - dRev) / gdp) * 100
      L.debtBn += (deficit / 100) * gdp / 4
      const debt = (L.debtBn / gdp) * 100

      // Indexes other countries read next quarter
      L.importI = Math.pow(Math.max(0.3, L.cons), 1.2) * Math.pow(Math.max(0.3, gdpI), 0.3)
      let lowNow = 0, low0 = 0
      SECTORS.forEach((sec, i) => { if (sec.lowSkill) { lowNow += L.E[i] * L.W[i]; low0 += s.E0[i] } })
      L.lowIdx = lowNow / low0

      // REQ: OUT-1, OUT-2. Moving into lower-paid work changes mean earnings too.
      const wage = YL / L.E.reduce((a, b) => a + b, 0) / avgWage
      const laborShare = (YL / (YL + K)) * 100
      // REQ: OUT-7
      const stress = Math.max(0, Math.min(100,
        6 * Math.max(0, du) + 0.8 * Math.max(0, (1 - wage) * 100) + 0.4 * Math.max(0, (1 - L.house) * 100) +
        0.8 * Math.max(0, 55 - laborShare) + 0.4 * Math.max(0, (1 - L.cons) * 100)))

      const snap: Snap = {
        u, du, gdp: gdpI * 100, cons: L.cons * 100, income: (HI / HI0) * 100, house: L.house * 100, wage: wage * 100, deficit, debt, laborShare, stress, credit,
        exportsI: exportsI * 100, itI: itI * 100, bpoI: bpoI * 100, remitI: remitI * 100,
        unemployed: Unem, E: [...L.E], W: [...L.W], A: [...A],
        lostAuto: [...L.lostAuto], lostDemand: [...L.lostDemand], hired: [...L.hired], aiPay, aiRent: L.aiRentIn,
        swToConstruction: L.swToConstruction, swConstructionLayoffs: L.swConstructionLayoffs,
      }
      series[c.code].push(snap)
      flowsAt[c.code].push(L.flows.map(row => [...row]))
      detect(t, s, snap, prevSnap, fire, itClients, bpoClients)
    }

    // REQ: MOD-7
    // AI services are sold mostly by US and Chinese firms: their revenue arrives next quarter.
    live.USA.aiRentIn = receipts.us
    live.CHN.aiRentIn = receipts.china
  }

  const flows: Record<string, number[][]> = {}
  for (const code of Object.keys(flowsAt)) flows[code] = flowsAt[code][STEPS - 1]
  events.sort((a, b) => a.t - b.t || b.sev - a.sev)
  return { config: cfg, series, flows, flowsAt, events }
}

const fmtM = (m: number) => m >= 1 ? `${m.toFixed(1)}M` : m >= 0.01 ? `${Math.round(m * 1000)}k` : Math.round(m * 1e6).toLocaleString('en-US')

// REQ: OUT-4
function detect(t: number, s: Static, n: Snap, p: Snap | undefined, fire: (k: string, e: SimEvent) => void, itClients: string, bpoClients: string) {
  const c = s.c
  const code = c.code
  const sev = (x: number, a: number, b: number): 1 | 2 | 3 => (x >= b ? 3 : x >= a ? 2 : 1)

  // 1. Direct automation losses per sector
  SECTORS.forEach((sec, i) => {
    const drop = 1 - n.E[i] / s.E0[i]
    for (const th of [0.1, 0.25, 0.4]) {
      if (drop >= th && n.lostAuto[i] > n.lostDemand[i] && s.E0[i] > 0.05) {
        fire(`${code}-auto-${sec.id}-${th}`, {
          t, code, sev: sev(th, 0.25, 0.4), kind: 'automation',
          title: `${sec.name} jobs down ${Math.round(drop * 100)}%`,
          text: `The model attributes ${fmtM(n.lostAuto[i])} job cuts in this sector to automation so far. New hires also affect the net change.`,
        })
      }
    }
  })

  // REQ: G-2. These are moves, so repeated job changes are possible.
  if (n.swToConstruction >= 0.001) fire(`${code}-switch`, {
    t, code, sev: 1, kind: 'labour', title: 'From software to construction',
    text: `Construction has recorded ${fmtM(n.swToConstruction)} hires from people first displaced in software. New openings and layoffs can happen in the same quarter.`,
  })
  if (n.swConstructionLayoffs >= 0.0001) fire(`${code}-repeat`, {
    t, code, sev: 2, kind: 'labour', title: 'A second job loss in construction',
    text: `Construction has recorded ${fmtM(n.swConstructionLayoffs)} layoffs among people first displaced in software. They return to the job search pool.`,
  })

  // 2. Career switchers crowd into easy-entry sectors and push wages down
  for (const id of ['constr', 'hosp', 'retail', 'trans'] as SectorId[]) {
    const i = SECTOR_INDEX[id]
    const wd = 1 - n.W[i]
    for (const th of [0.04, 0.1, 0.18]) {
      if (wd >= th) {
        fire(`${code}-wage-${id}-${th}`, {
          t, code, sev: sev(th, 0.1, 0.18), kind: 'labour',
          title: `${SECTORS[i].name} wages fall ${Math.round(wd * 100)}%`,
          text: `More applicants compete for openings in this sector. The model lowers pay when that pressure outweighs demand for staff.`,
        })
      }
    }
  }

  // 3. Spending falls and second-round layoffs hit
  const cd = 1 - n.cons / 100
  for (const th of [0.03, 0.07, 0.12]) {
    if (cd >= th) fire(`${code}-cons-${th}`, {
      t, code, sev: sev(th, 0.07, 0.12), kind: 'demand',
      title: `Consumer spending down ${Math.round(cd * 100)}%`,
      text: `Lower spending reduces demand for shops, restaurants and other services in the following quarter.`,
    })
  }
  for (const id of ['hosp', 'retail', 'constr', 'media'] as SectorId[]) {
    const i = SECTOR_INDEX[id]
    for (const th of [0.05, 0.12, 0.2]) {
      if (n.lostDemand[i] / s.E0[i] >= th) fire(`${code}-dem-${id}-${th}`, {
        t, code, sev: sev(th, 0.12, 0.2), kind: 'demand',
        title: `${SECTORS[i].short}: ${fmtM(n.lostDemand[i])} jobs lost to falling demand`,
        text: id === 'constr'
          ? 'The model links demand for builders to housing prices and spending. These cuts count layoffs, including repeat job losses.'
          : `These cuts reflect weaker demand for ${SECTORS[i].short.toLowerCase()} work. Direct automation cuts are counted separately.`,
      })
    }
  }

  // 4. Housing
  const hd = 1 - n.house / 100
  for (const th of [0.05, 0.12, 0.2, 0.3]) {
    if (hd >= th) fire(`${code}-house-${th}`, {
      t, code, sev: sev(th, 0.12, 0.2), kind: 'housing',
      title: `House prices down ${Math.round(hd * 100)}%`,
      text: `Spending and employment affect how much buyers can afford. Household debt (${c.hhDebt}% of GDP) amplifies the effect of job losses on prices.`,
    })
  }
  if (n.credit > 0.06 && (!p || p.credit <= 0.06)) fire(`${code}-credit`, {
    t, code, sev: 2, kind: 'housing', title: 'Housing credit stress rises',
    text: 'The model’s credit stress indicator exceeds 0.06, adding downward pressure to house prices.',
  })

  // 5. Government
  for (const th of [6, 9, 12]) {
    if (n.deficit >= th) fire(`${code}-def-${th}`, {
      t, code, sev: sev(th, 9, 12), kind: 'fiscal',
      title: `Budget deficit reaches ${n.deficit.toFixed(1)}% of GDP`,
      text: 'The deficit reflects changes in tax receipts, benefits and policy spending relative to GDP.',
    })
  }
  for (const th of [2, 5, 8]) {
    if (n.du >= th) fire(`${code}-u-${th}`, {
      t, code, sev: sev(th, 5, 8), kind: 'labour',
      title: `Unemployment hits ${n.u.toFixed(1)}%`,
      text: `${fmtM(n.unemployed)} people are seeking work. The rate is ${n.du.toFixed(1)} points above ${BASELINE_LABEL}.`,
    })
  }

  // 6. Cross-border spillovers
  if (c.itDep >= 0.3) {
    for (const th of [0.1, 0.25, 0.4]) {
      if (1 - n.itI / 100 >= th) fire(`${code}-it-${th}`, {
        t, code, sev: sev(th, 0.25, 0.4), kind: 'spillover',
        title: `Outsourced IT orders down ${Math.round(100 - n.itI)}%`,
        text: `Clients in ${itClients} automate software work. The model assigns ${Math.round(c.itDep * 100)}% of local IT work to all foreign clients combined.`,
      })
      if (1 - n.bpoI / 100 >= th && c.shares.bpo > 0.012) fire(`${code}-bpo-${th}`, {
        t, code, sev: sev(th, 0.25, 0.4), kind: 'spillover',
        title: `Call-centre contracts down ${Math.round(100 - n.bpoI)}%`,
        text: `Clients in ${bpoClients} automate support work, reducing orders for outsourced services.`,
      })
    }
  }
  for (const th of [0.03, 0.07, 0.12]) {
    if (1 - n.exportsI / 100 >= th && c.exportsGdp > 20) fire(`${code}-x-${th}`, {
      t, code, sev: sev(th, 0.07, 0.12), kind: 'spillover',
      title: `Export demand down ${Math.round(100 - n.exportsI)}%`,
      text: 'Foreign buyers reduced their combined demand for imports last quarter. Their shares determine the change in export orders.',
    })
  }
  if (c.remit >= 2) for (const th of [0.04, 0.1]) {
    if (1 - n.remitI / 100 >= th) fire(`${code}-rem-${th}`, {
      t, code, sev: sev(th, 0.04, 0.1) as 1 | 2 | 3, kind: 'spillover',
      title: `Remittances down ${Math.round(100 - n.remitI)}%`,
      text: `Remittances follow pay and employment in sending countries. They start at ${c.remit}% of local GDP.`,
    })
  }
}
