// REQ: DATA-7. Check the source tables independently of the national totals.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { extname } from 'node:path'
import ilo from '../src/model/employment.json' with { type: 'json' }
import us from '../src/model/usMatrix.json' with { type: 'json' }

registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith('./') && !extname(specifier) ? specifier + '.ts' : specifier, context)
  },
})
const { COUNTRIES } = await import('../src/model/countries.ts')
const { SECTORS } = await import('../src/model/sectors.ts')
const sum = values => values.reduce((a, b) => a + b, 0)
const checkShare = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-10, label)
const sections = Object.entries(us.rows)
assert.equal(sections.length, 21)
for (const [section, row] of sections) {
  checkShare(sum(Object.values(row)), 1, section)
  assert.ok(row.admin + row.bpo < 1)
}
for (const { id } of SECTORS) {
  const aggregate = sum(sections.map(([key, row]) => us.industryShares[key] * (row[id] ?? 0)))
  checkShare(aggregate, us.shares[id], id)
}
console.log('PASS DATA-7 · US occupation rows recombine to the national employment shares')

assert.deepEqual(new Set(COUNTRIES.map(c => c.code)), new Set(['USA', ...Object.keys(ilo)]))
for (const { code, shares, employmentSource } of COUNTRIES) {
  const percentages = SECTORS.map(s => shares[s.id])
  assert.ok(percentages.every(v => Number.isFinite(v) && v > 0), code)
  checkShare(sum(percentages), 1, code)
  if (code === 'USA') continue
  const record = ilo[code]
  assert.ok(employmentSource.includes(String(record.marginYear ?? record.year)))
  if (!record.year) assert.match(employmentSource, /pooled/)
  if (record.marginYear) assert.match(employmentSource, /modelled/)
  const rows = Object.values(record.rows)
  for (const [workers, clerks] of rows) assert.ok(workers > 0 && clerks >= 0 && clerks <= workers, code)
  const total = sum(rows.map(([workers]) => workers))
  const clerical = sum(rows.map(([, clerks]) => clerks))
  checkShare(shares.admin + shares.bpo, clerical / total, code)
  // Hospitals and schools have one non-clerical destination each.
  for (const [section, id] of [['Q', 'health'], ['P', 'edu']]) {
    const [workers, clerks] = record.rows[section]
    checkShare(shares[id], (workers - clerks) / total, code + ' ' + id)
  }
}
console.log('PASS DATA-7 · All 45 economies have positive sector shares, with clerks excluded from education and health totals')
