import ilo from './employment.json' with { type: 'json' }
import us from './usMatrix.json' with { type: 'json' }
import { SECTORS, type SectorId } from './sectors'

// REQ: DATA-7. ILOSTAT ISIC section -> [employed thousands, clerical thousands].
// See EMPLOYMENT.md for survey vintages, suppressed cells and US crosswalk limits.
interface Extract {
  year: number | null
  marginYear?: number
  rows: Record<string, number[]>
}

type Shares = Record<SectorId, number>
const extracts: Record<string, Extract> = ilo
const crosswalk: Record<string, Partial<Shares>> = us.rows

function origin(code: string, record: Extract): string {
  const pattern = !record.year ? 'pooled occupation proxy'
    : (code === 'CAN' || code === 'ZAF') ? record.year + ' broad industry × occupation'
    : record.year + ' industry × occupation'
  const margins = record.marginYear ? ' with ' + record.marginYear + ' modelled totals' : ''
  const tech = code === 'IND' ? ' · Nasscom FY25 tech total' : ''
  return 'ILOSTAT ' + pattern + margins + ' · US proxies for detailed roles' + tech
}

export function employmentFor(code: string, employed: number) {
  if (code === 'USA') {
    return { shares: { ...us.shares }, employmentSource: 'US BLS CPS ' + us.year + ' · industry × occupation, mapped to 15 groups' }
  }
  const record = extracts[code]
  if (!record) throw new Error('Missing employment table for ' + code)
  const shares = Object.fromEntries(SECTORS.map(s => [s.id, 0])) as Shares
  let total = 0
  for (const [section, [workers, clerks]] of Object.entries(record.rows)) {
    const row = crosswalk[section]
    // Within each industry, set aside its local clerical jobs before mapping
    // any other workers. Use US proportions only within each of the two pools.
    const usClerical = (row.admin ?? 0) + (row.bpo ?? 0)
    const bpoFraction = usClerical > 0 ? (row.bpo ?? 0) / usClerical : us.shares.bpo / (us.shares.bpo + us.shares.admin)
    shares.bpo += clerks * bpoFraction
    shares.admin += clerks * (1 - bpoFraction)
    for (const { id } of SECTORS) {
      if (id !== 'admin' && id !== 'bpo') shares[id] += (workers - clerks) * (row[id] ?? 0) / (1 - usClerical)
    }
    total += workers
  }
  for (const { id } of SECTORS) shares[id] /= total

  // REQ: DATA-4. Use the existing 5.8M FY25 industry anchor for India.
  // Keep the clerical pool unchanged and adjust the software/media split in J.
  if (code === 'IND') {
    const software = 5.8 / employed - shares.bpo
    shares.media += shares.sw - software
    shares.sw = software
  }
  if (Object.values(shares).some(n => !(n > 0)) ||
      Math.abs(Object.values(shares).reduce((a, b) => a + b, 0) - 1) > 1e-8) {
    throw new Error('Invalid employment allocation for ' + code)
  }
  return { shares, employmentSource: origin(code, record) }
}
