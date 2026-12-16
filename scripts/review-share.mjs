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

const initial = { selected: 'USA', scope: 'all', t: 0, speed: 1, scenarios: [], policies: [], metric: 'du' }
const shock = {
  selected: 'POL', scope: 'USA', t: 19, speed: 1.5, metric: 'bpo',
  scenarios: ['bpo', 'sw'], policies: ['retrain', 'safetynet'],
  newsDate: '2026-12-16', newsShift: { sw: 2, bpo: -1 },
}
const all = {
  ...initial, speed: 0.6, t: STEPS - 1,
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
