// REQ: QA-2, QA-3, QA-4, QA-5. Usage: node scripts/compare-models.mjs [--csv] [current.json]
// Archived aggregates, units and limitations are documented in benchmarks/README.md.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import original from './benchmarks/original.json' with { type: 'json' }
import p0 from './benchmarks/p0.json' with { type: 'json' }
import p1 from './benchmarks/p1.json' with { type: 'json' }
import p2 from './benchmarks/p2.json' with { type: 'json' }
import p3 from './benchmarks/p3.json' with { type: 'json' }

const { values, positionals } = parseArgs({ options: { csv: { type: 'boolean' } }, allowPositionals: true })
assert.ok(positionals.length <= 1, 'Expected at most one current stress JSON path')
const current = JSON.parse(positionals.length
  ? readFileSync(positionals[0], 'utf8')
  : execFileSync(process.execPath, [fileURLToPath(new URL('./stress-model.mjs', import.meta.url)), '--json'],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }))
const runs = { original, p0, p1, p2, p3, p4: current }
const versions = Object.values(runs)
const names = Object.keys(runs)
const keys = objects => [...new Set(objects.flatMap(obj => Object.keys(obj ?? {})))]
const codes = Object.keys(original.countries).sort()
assert.equal(codes.length, 45)
assert.equal(original.cases.Default.u, 5.16604)
assert.equal(p0.cases.Default.u, 14.43603)
assert.equal(p1.cases.Default.u, 11.29853)
assert.equal(p2.cases.Default.u, 10.04471)
assert.equal(p3.cases.Default.u, 9.45691)
for (const result of versions) {
  assert.deepEqual(result.cfg, original.cfg, 'Different sectors, speed, policies, scope or news shifts')
  assert.deepEqual(Object.keys(result.countries).sort(), codes, 'Country sets differ')
  assert.equal(result.usa.length, 60)
  result.usa.forEach((s, i) => assert.equal(s.period, (2026 + Math.floor(i / 4)) + ' Q' + (i % 4 + 1)))
  assert.equal(result.cases['All off'].jobsM, 0)
  assert.equal(result.cases['All off'].gdp, 0)
  for (const k of ['u', 'gdp', 'pay', 'jobsM']) {
    assert.equal(result.cases.Default[k], result.countries.USA[k])
    assert.equal(result.cases.Default[k], result.usa.at(-1)[k])
  }
}

// The original runner inserted a placeholder zero for a mechanism that did not
// exist. Its accumulated positions also differ from current new-product staffing.
function historical(row) {
  const { newJobsM, unfilledM, ...rest } = row
  assert.equal(unfilledM, 0)
  return { ...rest, accumulatedPositionsM: newJobsM }
}
const delta = (a, b) => Number.isFinite(a) && Number.isFinite(b) ? +(a - b).toFixed(5) : null
function unitOf(group, metric) {
  if (group === 'mae') return 'pp'
  if (metric === 'when') return 'quarter'
  if (metric === 'below') return 'economies'
  if (metric.endsWith('M')) return 'million jobs'
  if (metric.endsWith('Bn')) return 'USD bn/year'
  if (metric.endsWith('Firms')) return 'startup equivalents'
  return '%'
}
const entries = []
function compare(group, test, iso, records, period = '') {
  for (const metric of keys(records)) {
    if (metric === 'period') continue
    const readings = records.map(record => record?.[metric])
    for (const value of readings) {
      if (value !== undefined && metric !== 'when') assert.ok(Number.isFinite(value), test + ' ' + metric)
    }
    const unit = unitOf(group, metric)
    const row = {
      group, test, iso, period, metric, unit, delta_unit: unit === '%' ? 'pp' : unit === 'quarter' ? '' : unit,
    }
    // Include all pairs, newest version first, retaining blank cells
    // when an earlier runner did not provide the metric or profile.
    for (const [i, name] of names.entries()) row[name] = readings[i]
    for (let i = names.length - 1; i > 0; i--) {
      for (let j = 0; j < i; j++) row[names[i] + '_minus_' + names[j]] = delta(readings[i], readings[j])
    }
    entries.push(row)
  }
}
function summary(group, test, code, rows) {
  if (rows[0]) rows[0] = historical(rows[0])
  // Original output multipliers changed GDP mechanically. P0 and later change
  // production requirements and can close lines, so these are separate tests.
  if (group === 'cases' && ['No new output', 'Half new productivity'].includes(test)) {
    compare(group, test + ' (original output multiplier)', code, [rows[0]])
    rows[0] = undefined
  }
  compare(group, test, code, rows)
}
// REQ: QA-4. P1 paths are archived in the P2 capture. P3 adds two
// explicit P2 cutoff replays. Only keep measures the replayed engine had.
const noFunds = 'No opening reserves'
const withFunds = 'With P2 opening reserves'
const stop = 'Stop all launch support in 2035'
const fundedStop = 'With P2 opening reserves stop all launch support in 2035'
function replay(path, version) {
  if (!path) return
  const fields = version.cases.Default
  return Object.fromEntries(Object.entries(path).map(([date, row]) => [
    date, Object.fromEntries(Object.entries(row).filter(([key]) => Object.hasOwn(fields, key))),
  ]))
}
const p1Paths = {
  Default: replay(p2.longRun['P1 default'], p1),
  [noFunds]: replay(p2.longRun['P1 no opening reserves'], p1),
}
const profiles = v => Object.fromEntries(Object.entries(v.longRun ?? {}).filter(([name]) => !/^P[123] /.test(name)))
const p2Paths = profiles(p2)
const p3Paths = profiles(p3)
const p4Paths = profiles(current)
for (const [label, source, baseline] of [
  [stop, 'P2 no reserves stop all launch support in 2035', noFunds],
  [fundedStop, 'P2 stop all launch support in 2035', 'Default'],
]) {
  const path = replay(p3.longRun[source], p2)
  assert.deepEqual(path['2034 Q4'], p2Paths[baseline]['2034 Q4'], source + ' did not match before cutoff')
  p2Paths[label] = path
}
for (const result of [p3, current]) {
  // Default rows retain each engine's own stocks. The other two rows
  // isolate the change of convention from changes to the model.
  assert.deepEqual(result.cases[noFunds], result.cases.Default, 'P3 and P4 must use zero opening reserves')
}
p1Paths[withFunds] = p1Paths.Default
p2Paths[withFunds] = p2Paths.Default
// REQ: QA-5. The P4 runner can also provide an explicit P3 control.
const noP4 = 'No P4 channels'
if (current.cases[noP4]) {
  for (const [field, expected] of Object.entries(p3.cases.Default)) {
    assert.equal(current.cases[noP4][field], expected, 'P3 default replay mismatch for ' + field)
  }
}
for (const name of keys(versions.map(v => v.cases))) {
  const rows = versions.map(v => v.cases[name])
  if (name === noP4) rows[4] = p3.cases.Default
  if (name === noFunds) rows[2] = p1Paths[noFunds]['2040 Q4']
  if (name === withFunds) {
    rows[2] = p1.cases.Default
    rows[3] = p2.cases.Default
  }
  if (name === stop || name === fundedStop) rows[3] = p2Paths[name]?.['2040 Q4']
  summary('cases', name, 'USA', rows)
}
for (const code of codes) summary('countries', 'Default', code, versions.map(v => v.countries[code]))
for (const name of keys(versions.map(v => v.international))) {
  const countries = versions.map(v => v.international[name])
  if (name === noP4) countries[4] = p3.international.Default
  if (name === withFunds) {
    countries[2] = p1.international.Default
    countries[3] = p2.international.Default
  }
  for (const code of keys(countries)) summary('international', name, code, countries.map(c => c?.[code]))
}
original.usa.forEach(({ period }, t) => compare('usa', 'Default', 'USA', versions.map(v => v.usa[t]), period))
compare('mae', '2026 Q2–Q4 (partial)', 'USA', versions.map(v => v.mae))

if (p4Paths[noP4]) p3Paths[noP4] = p3Paths.Default
const extensions = [p1Paths, p2Paths, p3Paths, p4Paths]
for (const name of keys(extensions)) {
  const paths = extensions.map(set => set[name])
  for (const date of keys(paths)) {
    const snapshots = paths.map(path => path?.[date])
    compare('longRun', name, 'USA', [undefined, undefined, ...snapshots], date)
  }
}

function cell(value) {
  const text = String(value ?? '')
  return /[",\n\r]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
}
if (values.csv) {
  const headers = Object.keys(entries[0])
  console.log(headers.join(','))
  for (const row of entries) console.log(headers.map(k => cell(row[k])).join(','))
} else {
  const format = n => Number.isFinite(n) ? +n.toFixed(3) : '—'
  function show(subset) {
    console.table(subset.map(r => ({
      test: r.group === 'international' ? r.iso : r.test, metric: r.metric,
      original: format(r.original), P0: format(r.p0), P1: format(r.p1),
      P2: format(r.p2), P3: format(r.p3), P4: format(r.p4), 'P4 vs P3': format(r.p4_minus_p3),
    })))
  }
  console.log('Worldwide adoption · Q4 2040 US unemployment (%) and changes in GDP and annual pay since Q1 2026 (%).')
  const selected = ['Default', noFunds, withFunds, 'No repeat market', stop, 'Retraining', 'All sectors and policies']
  show(entries.filter(r => r.group === 'cases' && selected.includes(r.test) && ['u', 'gdp', 'pay'].includes(r.metric))
    .sort((a, b) => selected.indexOf(a.test) - selected.indexOf(b.test)))

  console.log('US outcomes · differences from the P4 default in percentage points')
  const tests = ['Default', 'No wage bargaining', 'No productivity link', 'Persistent labour pressure', 'No independent entry', 'No export entry',
    'No repeat market', 'No acquisition', 'No dedicated equipment', 'No productivity pay',
    'No entrants', noP4, stop, 'Without admin', 'All sectors']
  console.table(tests.filter(name => current.cases[name]).map(test => {
    const row = current.cases[test]
    const base = current.cases.Default
    return {
      test, u: format(row.u), GDP: format(row.gdp), pay: format(row.pay),
      'Δ u': format(row.u - base.u), 'Δ GDP': format(row.gdp - base.gdp), 'Δ pay': format(row.pay - base.pay),
    }
  }))
  console.log('US-only adoption · net jobs in millions by Q4 2040')
  show(entries.filter(r => r.group === 'international' && r.test === 'Default' && r.metric === 'jobsM' && r.original !== undefined))
  console.log('P3 and P4 start without reserves. Compare the matched reserve rows for P1 and P2.')
  console.log('Use --csv for all 15 pairwise differences, tests, economies, US quarters and extended runs.')
}
