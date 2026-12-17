// REQ: SHARE-1, NEWS-2. Run with Node 24, as for review-model.mjs.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { extname } from 'node:path'

registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith('./') && !extname(specifier) ? specifier + '.ts' : specifier, context)
  },
})

const { encodeRun, readRun } = await import('../src/model/share.ts')
const { simulate, STEPS, quarterLabel } = await import('../src/model/engine.ts')
const { COUNTRIES } = await import('../src/model/countries.ts')
const { SCENARIOS, POLICIES } = await import('../src/model/scenarios.ts')
const { orderChange } = await import('../src/model/foreign.ts')
const { SECTOR_INDEX } = await import('../src/model/sectors.ts')

const initial = { selected: 'USA', scope: 'all', t: 0, speed: 1, scenarios: [], policies: [], metric: 'du', profits: 'invest', orders: 'shrink', recovery: 'moderate', growth: true, market: true, enterprise: true }
const shock = {
  selected: 'POL', scope: 'USA', t: 19, speed: 1.5, metric: 'bpo', profits: 'hoard', orders: 'grow', recovery: 'strong', growth: false, market: false, enterprise: false,
  scenarios: ['bpo', 'sw'], policies: ['retrain', 'safetynet'],
  newsDate: '2026-12-16', newsShift: { sw: 2, bpo: -1 },
}
const all = {
  ...initial, speed: 0.6, t: STEPS - 1, profits: 'share', orders: 'flat', recovery: 'switch',
  scenarios: SCENARIOS.map(s => s.id).sort(), policies: POLICIES.map(p => p.id).sort(),
  newsDate: '2028-02-29', newsShift: Object.fromEntries(SCENARIOS.map((s, i) => [s.id, [-2, -1, 1, 2][i % 4]])),
}
const metrics = ['du', 'gdp', 'house', 'it', 'bpo', 'stress']
for (const run of [initial, shock, all, ...COUNTRIES.map(({ code }, i) => ({
  ...initial, selected: code, scope: code, t: i % STEPS, metric: metrics[i % metrics.length],
}))]) {
  const search = encodeRun(run)
  assert.ok(search.startsWith('?run=2&') && !search.includes('#'))
  assert.deepEqual(readRun(search), run)
}
const link = encodeRun(shock)
assert.equal(encodeRun({ ...shock, scenarios: ['sw', 'bpo'], policies: ['safetynet', 'retrain'], newsShift: { bpo: -1, sw: 2 } }), link)
assert.throws(() => encodeRun({ ...shock, newsDate: undefined }), /news date/)
console.log('PASS SHARE-1 · Stable links for the baseline, all countries, all map metrics, all switches and both timeline ends')

// REQ: SHARE-1, TIME-1, TIME-2. Legacy links retain the calendar date and
// all settings when opened and shared again on the extended timeline.
assert.equal(STEPS, 60)
for (const [version, year, length] of [['1', 2027, 56], ['2', 2026, 60]]) {
  const params = new URLSearchParams(link)
  params.set('run', version)
  for (let t = 0; t < length; t++) {
    params.set('t', String(t))
    const decoded = readRun(params.toString())
    assert.deepEqual(decoded, { ...shock, t: version === '1' ? t + 4 : t })
    assert.equal(quarterLabel(decoded.t), `${year + Math.floor(t / 4)} Q${t % 4 + 1}`)
    assert.deepEqual(readRun(encodeRun(decoded)), decoded)
  }
  for (const invalid of ['-1', '0.5', '01', '', String(length)]) {
    params.set('t', invalid)
    assert.equal(readRun(params.toString()), null)
  }
}
console.log('PASS SHARE-1 · All 56 legacy dates and 60 current dates keep their calendar quarters')

const restored = readRun(link)
assert.deepEqual(simulate(restored).series.POL, simulate(shock).series.POL)
restored.scenarios.push('agri')
assert.notEqual(encodeRun(restored), link)
assert.deepEqual(readRun(link), shock)
console.log('PASS NEWS-2 · A dated US shock reproduces the Polish timeline and can be remixed independently')

// REQ: OUT-12, SHARE-1. Pin new runs, retain the previous behaviour for a
// pre-recovery URL, and never accept duplicate or unknown choices.
{
  assert.equal(new URLSearchParams(encodeRun({ ...initial, recovery: undefined })).get('recovery'), 'moderate')
  const params = new URLSearchParams(link)
  params.delete('recovery')
  const legacy = readRun(params.toString())
  assert.deepEqual(legacy, { ...shock, recovery: 'switch' })
  assert.equal(new URLSearchParams(encodeRun(legacy)).get('recovery'), 'switch')
  assert.equal(readRun(link + '&recovery=moderate'), null)
  for (const invalid of ['', '0', 'Strong', '__proto__']) {
    params.set('recovery', invalid)
    assert.equal(readRun(params.toString()), null)
  }
  for (const recovery of ['switch', 'moderate', 'strong']) {
    const config = { ...shock, recovery }
    const replay = readRun(encodeRun(config))
    assert.deepEqual(replay, config)
    assert.deepEqual(simulate(replay).series.USA, simulate(config).series.USA)
  }
}
console.log('PASS OUT-12 · New links pin recovery and older links retain Switch only')

// REQ: OUT-13, OUT-14, OUT-15, SHARE-1. Pin default switches on new URLs,
// reject duplicate or malformed settings, and keep old runs unchanged.
for (const key of ['growth', 'market', 'enterprise']) {
  assert.equal(new URLSearchParams(encodeRun({ ...initial, [key]: undefined })).get(key), '1')
  assert.equal(new URLSearchParams(link).get(key), '0')
  assert.equal(readRun(link + '&' + key + '=1'), null)
  const params = new URLSearchParams(link)
  for (const invalid of ['', 'true', 'false', '2', '01', ' 0', '__proto__']) {
    params.set(key, invalid)
    assert.equal(readRun(params.toString()), null, `${key} = ${invalid}`)
  }
}

// REQ: OUT-13, SHARE-1. Pre-growth links can be remixed and restored
// without switching on worker purchases or startup investment.
{
  const params = new URLSearchParams(link)
  params.delete('growth')
  params.delete('market')
  params.delete('enterprise')
  for (const recovery of ['strong', 'moderate', 'switch']) {
    if (recovery === 'switch') params.delete('recovery')
    else params.set('recovery', recovery)
    const saved = readRun(params.toString())
    assert.deepEqual(saved, { ...shock, recovery, growth: false })
    const original = encodeRun(saved)
    assert.equal(new URLSearchParams(original).get('growth'), '0')
    const remix = encodeRun({ ...saved, growth: true })
    assert.deepEqual(readRun(remix), { ...saved, growth: true })
    assert.deepEqual(readRun(original), saved)
  }
}
console.log('PASS OUT-13 · Recovery links keep growth off and remixes pin their own switch')

// REQ: OUT-14, SHARE-1. Retain the reserve-funded setting of every earlier
// link, even when startup entry is on. A remix can toggle either switch.
{
  const params = new URLSearchParams(link)
  params.delete('market')
  params.delete('enterprise')
  for (const growth of [true, false]) {
    params.set('growth', growth ? '1' : '0')
    const saved = readRun(params.toString())
    assert.deepEqual(saved, { ...shock, growth, market: false })
    const original = encodeRun(saved)
    assert.equal(new URLSearchParams(original).get('market'), '0')
    const remix = encodeRun({ ...saved, market: true })
    assert.deepEqual(readRun(remix), { ...saved, market: true })
    assert.deepEqual(readRun(original), saved)
  }
}
console.log('PASS OUT-14 · Repeat customers and business growth can be remixed independently of startup entry')

// REQ: OUT-15, SHARE-1. An existing run keeps its wage, entry and trade
// rules even if both earlier switches were on. Exercise all eight combinations.
for (const growth of [true, false]) {
  for (const market of [true, false]) {
    const config = { ...shock, growth, market }
    const params = new URLSearchParams(encodeRun(config))
    params.delete('enterprise')
    const saved = readRun(params.toString())
    assert.deepEqual(saved, config)
    const original = encodeRun(saved)
    assert.equal(new URLSearchParams(original).get('enterprise'), '0')
    const remix = encodeRun({ ...saved, enterprise: true })
    assert.deepEqual(readRun(remix), { ...config, enterprise: true })
    assert.deepEqual(readRun(original), config)
  }
}
console.log('PASS OUT-15 · Wage, entry and export rules replay with all combinations of earlier switches')

// REQ: X-6, SHARE-1. Compare the selected response against hand-calculated
// changes. Keeping the same adopter isolates demand from domestic automation.
{
  const params = new URLSearchParams(link)
  params.delete('orders')
  assert.equal(readRun(params.toString()).orders, 'shrink')
  assert.equal(readRun(link + '&orders=flat'), null)
  for (const invalid of ['', '1', 'Grow', '__proto__']) {
    params.set('orders', invalid)
    assert.equal(readRun(params.toString()), null)
  }
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)
  for (const [orders, sw, bpo] of [['shrink', -0.26, -0.46], ['flat', 0, 0], ['grow', 0.30, 0.10]]) {
    params.set('orders', orders)
    const restored = readRun(params.toString())
    assert.deepEqual(restored, { ...shock, orders })
    const { USA, POL } = simulate(restored).series
    const usShare = COUNTRIES.find(c => c.code === 'POL').itClients.USA
    for (const [t, s] of POL.entries()) {
      near(s.itI, 100 * (1 + sw * usShare * USA[t].A[SECTOR_INDEX.sw]))
      near(s.bpoI, 100 * (1 + bpo * usShare * USA[t].A[SECTOR_INDEX.bpo]))
      assert.ok(s.A.every(a => a === 0))
      near(USA[t].itI, 100)
      near(USA[t].bpoI, 100)
    }
    const softwareOnly = simulate({ ...restored, scenarios: ['sw'] }).series.POL
    assert.ok(softwareOnly.every(s => s.bpoI === 100))
    near(softwareOnly.at(-1).itI, POL.at(-1).itI)
  }
  for (const multiplier of [1, 0.5, 0, -0.25]) {
    near(orderChange('sw', 0.6, multiplier), -0.6 * multiplier)
    near(orderChange('bpo', 0.3, multiplier), -0.3 * multiplier)
  }
}
console.log('PASS X-6 · Shared foreign orders can shrink, hold steady or grow separately for IT and support')

// REQ: NEWS-2. A saved zero adjustment must survive a later feed refresh.
const zero = { ...shock, newsShift: {} }
const zeroLink = encodeRun(zero)
assert.deepEqual(readRun(zeroLink), zero)
assert.deepEqual(readRun(encodeRun({ ...readRun(zeroLink), t: 30 })), { ...zero, t: 30 })
assert.equal(readRun(encodeRun(initial) + '&shift=none'), null)
assert.equal(readRun(zeroLink.replace(zero.newsDate, '2026-02-29')), null)
console.log('PASS NEWS-2 · A dated zero adjustment survives sharing and editing')

for (const invalid of ['', '?run=1', link + '&country=UKR', link + '&t=0', link + '&padding=' + 'x'.repeat(2048)]) {
  assert.equal(readRun(invalid), null)
}
const malformed = {
  run: ['0', '3', '02'], country: ['XYZ', 'constructor'], scope: ['usa', '__proto__'],
  speed: ['1e0', '1.1', 'Infinity'], t: ['-1', '1.7', String(STEPS), 'NaN', ' 0'],
  metric: ['unknown'], sectors: ['sw,sw', 'sw,', 'missing'], policies: ['sw', 'aitax,aitax'],
  date: ['2026-02-29', '2026-13-01', '2026-12-16T00:00:00Z'],
  shift: ['', 'none,sw:1', 'sw:0', 'bpo:-3', 'sw:1.5', 'sw:1:2', 'sw:1,sw:2', 'bad:1', '__proto__:1'],
}
for (const [key, values] of Object.entries(malformed)) {
  for (const value of [...values, null]) {
    const params = new URLSearchParams(link)
    if (value === null) params.delete(key)
    else params.set(key, value)
    assert.equal(readRun(params.toString()), null, `${key} = ${value}`)
  }
}
// REQ: MOD-15. A link without the choice opens as Invested; unknown values are rejected.
{
  const params = new URLSearchParams(link)
  params.delete('profits')
  assert.equal(readRun(params.toString()).profits, 'invest')
  assert.ok(!encodeRun(initial).includes('profits'))
  for (const value of ['', 'Hoard', 'invested', '__proto__']) {
    params.set('profits', value)
    assert.equal(readRun(params.toString()), null, `profits = ${value}`)
  }
}
console.log('PASS SHARE-1 · Invalid links, duplicate settings and malformed timing changes fall back safely')

// REQ: SHARE-1, X-4. Adopters and viewers are independent.
let pairs = 0
for (const { code: scope } of COUNTRIES) {
  for (const { code: selected } of COUNTRIES) {
    if (scope === selected) continue
    const config = { ...initial, scope, selected, t: 16, scenarios: ['sw'] }
    assert.deepEqual(readRun(encodeRun(config)), config)
    pairs++
  }
}
assert.equal(pairs, 45 * 44)
console.log('PASS X-4 · All ' + pairs + ' cross-border pairs survive sharing')
