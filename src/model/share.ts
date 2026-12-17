import { COUNTRIES } from './countries'
import { DEFAULT_PROFIT_USE, PROFIT_USES, START_YEAR, STEPS, type ProfitUse, type SimConfig } from './engine'
import { DEFAULT_ORDER_RESPONSE, ORDER_RESPONSES } from './foreign'
import { DEFAULT_RECOVERY, RECOVERIES } from './recovery'
import { POLICIES, SCENARIOS } from './scenarios'
import type { MetricId } from '../ui/metrics'

// REQ: SHARE-1, NEWS-2. The URL holds the inputs, including any dated timing
// adjustments, so opening it never depends on the latest news snapshot.
export type Run = SimConfig & { selected: string; t: number; metric: MetricId; newsDate?: string }

const countries = new Set(COUNTRIES.map(c => c.code))
const sectors = new Set(SCENARIOS.map(s => s.id))
const policies = new Set(POLICIES.map(p => p.id))
const metrics: MetricId[] = ['du', 'gdp', 'house', 'it', 'bpo', 'stress']

export function encodeRun(run: Run): string {
  const params = new URLSearchParams({
    run: '2',
    country: run.selected,
    scope: run.scope,
    t: String(run.t),
    speed: String(run.speed),
    sectors: [...run.scenarios].sort().join(','),
    policies: [...run.policies].sort().join(','),
    metric: run.metric,
  })
  // REQ: MOD-15, SHARE-1. Links made before the choice existed open as Invested.
  if ((run.profits ?? DEFAULT_PROFIT_USE) !== DEFAULT_PROFIT_USE) params.set('profits', run.profits!)
  // REQ: X-6, SHARE-1. Pin the response even when it matches today's default.
  params.set('orders', run.orders ?? DEFAULT_ORDER_RESPONSE)
  // REQ: OUT-12, SHARE-1. A new link always records its recovery scenario.
  params.set('recovery', run.recovery ?? DEFAULT_RECOVERY)
  // REQ: OUT-13, SHARE-1. New runs opt in unless the switch was turned off.
  params.set('growth', run.growth === false ? '0' : '1')
  // REQ: OUT-14, SHARE-1. Pin the funding rules independently of startup entry.
  params.set('market', run.market === false ? '0' : '1')
  // REQ: OUT-15, SHARE-1. Record regular wage and independent supplier rules.
  params.set('enterprise', run.enterprise === false ? '0' : '1')
  const shifts = Object.entries(run.newsShift ?? {}).map(([id, n]) => `${id}:${n}`).sort()
  if (shifts.length || (run.newsDate !== undefined && run.newsShift !== undefined)) {
    if (!run.newsDate || !validDate(run.newsDate)) throw new TypeError('An adjusted run requires a valid news date.')
    params.set('date', run.newsDate)
    // REQ: NEWS-2. A dated snapshot can have zero net shifts. Undated links follow the latest news.
    params.set('shift', shifts.join(',') || 'none')
  }
  return '?' + params.toString().replaceAll('%2C', ',').replaceAll('%3A', ':')
}

function choices(value: string | null, valid: Set<string>) {
  if (value === null) return null
  const ids = value ? value.split(',') : []
  return new Set(ids).size === ids.length && ids.every(id => valid.has(id)) ? ids : null
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// REQ: SHARE-1. Reject malformed or ambiguous inputs as a whole. Only
// explicitly supported settings can enter the simulation.
export function readRun(search: string): Run | null {
  if (search.length > 2048) return null
  const p = new URLSearchParams(search)
  const version = p.get('run')
  if ((version !== '1' && version !== '2') || new Set(p.keys()).size !== p.size) return null
  const selected = p.get('country')
  const scope = p.get('scope')
  const quarter = p.get('t')
  const speed = p.get('speed')
  const metric = metrics.find(id => id === p.get('metric'))
  const scenarios = choices(p.get('sectors'), sectors)
  const enabledPolicies = choices(p.get('policies'), policies)
  if (!selected || !countries.has(selected) || !scope || (scope !== 'all' && !countries.has(scope))) return null
  if (!quarter || !/^(0|[1-9]\d*)$/.test(quarter)) return null
  // REQ: SHARE-1, TIME-1, TIME-2. Version 1 counted quarters from Q1 2027.
  const t = Number(quarter) + (version === '1' ? (2027 - START_YEAR) * 4 : 0)
  if (t < 0 || t >= STEPS) return null
  if (!speed || !['0.6', '1', '1.5'].includes(speed) || !metric || !scenarios || !enabledPolicies) return null
  const profitParam = p.get('profits')
  const profits = profitParam === null ? DEFAULT_PROFIT_USE : PROFIT_USES.find(id => id === profitParam)
  if (!profits) return null
  // REQ: X-6, SHARE-1. Older links use the revised model's contraction case.
  const orderParam = p.get('orders') ?? DEFAULT_ORDER_RESPONSE
  const orders = ORDER_RESPONSES.find(id => id === orderParam)
  if (!orders) return null
  // REQ: OUT-12, SHARE-1. Older runs financed new products only by switching purchases.
  const recoveryParam = p.get('recovery') ?? 'switch'
  const recovery = RECOVERIES.find(id => id === recoveryParam)
  if (!recovery) return null
  // REQ: OUT-13…15, SHARE-1. A link predating a switch keeps that feature off.
  const flag = (key: string) => {
    const value = p.get(key) ?? '0'
    return value === '0' ? false : value === '1' ? true : null
  }
  const growth = flag('growth')
  const market = flag('market')
  const enterprise = flag('enterprise')
  if (growth === null || market === null || enterprise === null) return null
  const run: Run = {
    selected, scope, t, speed: Number(speed), metric, scenarios, policies: enabledPolicies,
    profits: profits as ProfitUse, orders, recovery, growth, market, enterprise,
  }

  const newsDate = p.get('date')
  const shifts = p.get('shift')
  if (newsDate === null && shifts === null) return run
  if (!newsDate || !validDate(newsDate) || !shifts) return null
  if (shifts === 'none') return { ...run, newsDate, newsShift: {} }
  const newsShift: Record<string, number> = {}
  for (const entry of shifts.split(',')) {
    const [id, value, ...extra] = entry.split(':')
    if (!sectors.has(id) || Object.hasOwn(newsShift, id) || extra.length || !/^-?[12]$/.test(value)) return null
    newsShift[id] = Number(value)
  }
  return { ...run, newsDate, newsShift }
}
