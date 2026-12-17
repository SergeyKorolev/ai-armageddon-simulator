// REQ: DATA-7. Run with Node 24 to regenerate the offline US crosswalk.
// Source counts are thousands of employed people, BLS Current Population Survey,
// 2025 annual averages (11 months, October missing). See US-MATRIX.md.
// This is a simulator crosswalk. BLS does not publish these 15 categories.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

// Table 17 https://www.bls.gov/cps/cpsaat17.htm
// Each pair gives total employment and office & administrative support employment.
// Only mutually exclusive rows in the TOTAL panel are used.
const industries = {
  agriculture: [2225, 108],
  mining: [531, 38],
  construction: [12121, 594],
  manufacturing: [15134, 1060],
  trade: [19616, 1954],
  transportUtilities: [10209, 2312],
  information: [2786, 327],
  financial: [11187, 1815],
  professionalBusiness: [22075, 2183],
  educationHealth: [37955, 3428],
  leisureHospitality: [13950, 748],
  otherServices: [7180, 582],
  privateHouseholds: [580, 1],
  government: [7944, 1294],
}
// Table 11 https://www.bls.gov/cps/cpsaat11.htm
const employed = 163493, office = 16444, customerService = 2600

// Tables 16 and 18, https://www.bls.gov/cps/cpsaat16.htm and cpsaat18.htm.
// Detailed CPS industries within broader rows, grouped into approximate
// ISIC sections and non-clerical simulator destinations. Retain the published
// parent total when independently rounded child counts differ.
const splits = {
  agriculture: [['A', 'agri']],
  mining: [['B', 'manuf']],
  construction: [['F', 'constr']],
  manufacturing: [['C', 'manuf']],
  trade: [['G', 'retail']],
  transportUtilities: [
    ['H', 'trans', 8619],
    ['D', 'manuf', 1591 - 316 - 99], // energy and unspecified utilities
    ['E', 'manuf', 316 + 99], // water and sewage
  ],
  information: [
    ['J', 'sw', 145 + 272], // software publishing, computing infrastructure
    ['J', 'media', 2786 - 145 - 272],
  ],
  financial: [['K', 'fin', 7997], ['L', 'public', 3190]],
  professionalBusiness: [
    ['J', 'sw', 4410], // computer systems design and related services
    ['M', 'media', 589], // advertising and public relations
    ['M', 'prof', 14554 - 4410 - 589 + 180], // includes company management
    ['N', 'public', 6800], // including security, cleaning and landscaping
    ['E', 'manuf', 541], // waste management
  ],
  educationHealth: [['P', 'edu', 14435], ['Q', 'health', 23520]],
  leisureHospitality: [['R', 'public', 3468], ['I', 'hosp', 10482]],
  otherServices: [['S', 'public']],
  privateHouseholds: [['T', 'public']],
  government: [['O', 'public']],
}

const sum = values => values.reduce((a, b) => a + b, 0)
const normalize = counts => {
  const total = sum(Object.values(counts))
  assert.ok(total > 0)
  return Object.fromEntries(Object.entries(counts).map(([id, n]) => [id, n / total]))
}
const counts = {}, national = {}, totals = {}
for (const [industry, [size, clerical]] of Object.entries(industries)) {
  const parts = splits[industry]
  const detail = sum(parts.map(([, , n = size]) => n))
  assert.ok(Math.abs(detail - size) <= 1, industry)
  for (const [section, sector, n = size] of parts) {
    const row = counts[section] ??= {}
    const support = clerical * customerService / office
    const allocation = { [sector]: size - clerical, admin: clerical - support, bpo: support }
    for (const [id, value] of Object.entries(allocation)) {
      const amount = value * n / detail
      row[id] = (row[id] ?? 0) + amount
      national[id] = (national[id] ?? 0) + amount
    }
    totals[section] = (totals[section] ?? 0) + size * n / detail
  }
}
assert.ok(Math.abs(sum(Object.values(national)) - employed) < 1e-8)
assert.ok(Math.abs(national.admin + national.bpo - office) < 1e-8)
assert.equal(Object.keys(national).length, 15)
assert.equal(Object.keys(totals).length, 20)
const rows = Object.fromEntries(Object.keys(counts).sort().map(key => [key, normalize(counts[key])]))
// No separate CPS row for extraterritorial organisations. Use government staffing for international proxies only.
rows.U = rows.O
const matrix = {
  year: 2025,
  source: 'https://www.bls.gov/cps/cpsaat17.htm',
  shares: normalize(national),
  rows,
  industryShares: { ...normalize(totals), U: 0 },
}
for (const row of [matrix.shares, matrix.industryShares, ...Object.values(rows)]) {
  assert.ok(Object.values(row).every(n => Number.isFinite(n) && n >= 0))
  assert.ok(Math.abs(sum(Object.values(row)) - 1) < 1e-12)
}
for (const [id, share] of Object.entries(matrix.shares)) {
  const reconstructed = sum(Object.entries(matrix.industryShares).map(([key, weight]) => weight * (rows[key][id] ?? 0)))
  assert.ok(Math.abs(share - reconstructed) < 1e-12, id)
}
writeFileSync(new URL('../src/model/usMatrix.json', import.meta.url), JSON.stringify(matrix, null, 2) + '\n')
