// Fifteen employment sectors. Values are model parameters, not measurements:
// wage = sector wage relative to the national average,
// cons = how strongly demand follows domestic consumer spending,
// trade = share of demand that is exposed to export markets,
// house = sensitivity to the housing market,
// barrier = how easily a displaced worker can switch into this sector (0 hard, 1 easy),
// rebound = how much cheaper output (from automation) raises demand for the sector.

export type SectorId =
  | 'sw' | 'bpo' | 'fin' | 'prof' | 'admin' | 'media' | 'retail' | 'trans'
  | 'manuf' | 'constr' | 'health' | 'edu' | 'hosp' | 'agri' | 'public'

export interface Sector {
  id: SectorId
  name: string
  short: string
  code: string // ISIC / NACE section
  group: 'agri' | 'industry' | 'services'
  sub: string
  wage: number
  cons: number
  trade: number
  house: number
  barrier: number
  rebound: number
  lowSkill: boolean
}

// REQ: SEC-2, SEC-3, DATA-7
export const SECTORS: Sector[] = [
  { id: 'sw', name: 'Software & IT services', short: 'Software & IT', code: 'J58.2, J62–63', group: 'services', sub: 'Business & digital', wage: 1.9, cons: 0.25, trade: 0.15, house: 0, barrier: 0.05, rebound: 0.3, lowSkill: false },
  { id: 'bpo', name: 'Call centres & business support', short: 'Customer support', code: 'ISCO 4', group: 'services', sub: 'Business & digital', wage: 0.85, cons: 0.25, trade: 0.1, house: 0, barrier: 0.25, rebound: 0.05, lowSkill: false },
  { id: 'fin', name: 'Finance & insurance', short: 'Finance', code: 'K', group: 'services', sub: 'Finance', wage: 1.6, cons: 0.45, trade: 0.1, house: 0.25, barrier: 0.05, rebound: 0.1, lowSkill: false },
  { id: 'prof', name: 'Legal, accounting & consulting', short: 'Legal & accounting', code: 'M except advertising', group: 'services', sub: 'Business & digital', wage: 1.5, cons: 0.35, trade: 0.1, house: 0.1, barrier: 0.08, rebound: 0.15, lowSkill: false },
  { id: 'admin', name: 'Office & administrative services', short: 'Office admin', code: 'ISCO 4', group: 'services', sub: 'Business & digital', wage: 0.9, cons: 0.4, trade: 0.05, house: 0.05, barrier: 0.35, rebound: 0.05, lowSkill: false },
  { id: 'media', name: 'Media, publishing & advertising', short: 'Media & ads', code: 'J excluding IT, M73', group: 'services', sub: 'Business & digital', wage: 1.15, cons: 0.8, trade: 0.1, house: 0, barrier: 0.15, rebound: 0.2, lowSkill: false },
  { id: 'retail', name: 'Wholesale & retail trade', short: 'Retail', code: 'G', group: 'services', sub: 'Trade, transport & hospitality', wage: 0.75, cons: 1.0, trade: 0.1, house: 0.05, barrier: 0.9, rebound: 0.05, lowSkill: true },
  { id: 'trans', name: 'Transport & storage', short: 'Transport', code: 'H', group: 'services', sub: 'Trade, transport & hospitality', wage: 0.95, cons: 0.6, trade: 0.35, house: 0.05, barrier: 0.6, rebound: 0.1, lowSkill: true },
  { id: 'manuf', name: 'Manufacturing', short: 'Manufacturing', code: 'B–E', group: 'industry', sub: 'Industry', wage: 1.05, cons: 0.45, trade: 0.8, house: 0.05, barrier: 0.45, rebound: 0.15, lowSkill: true },
  { id: 'constr', name: 'Construction', short: 'Construction', code: 'F', group: 'industry', sub: 'Industry', wage: 0.95, cons: 0.2, trade: 0, house: 1.1, barrier: 0.8, rebound: 0.05, lowSkill: true },
  { id: 'health', name: 'Health & social work', short: 'Health', code: 'Q', group: 'services', sub: 'Public & social', wage: 1.0, cons: 0.2, trade: 0, house: 0, barrier: 0.3, rebound: 0.15, lowSkill: false },
  { id: 'edu', name: 'Education', short: 'Education', code: 'P', group: 'services', sub: 'Public & social', wage: 0.95, cons: 0.15, trade: 0, house: 0, barrier: 0.15, rebound: 0.1, lowSkill: false },
  { id: 'hosp', name: 'Accommodation & food services', short: 'Hospitality', code: 'I', group: 'services', sub: 'Trade, transport & hospitality', wage: 0.6, cons: 1.4, trade: 0.15, house: 0, barrier: 0.95, rebound: 0.05, lowSkill: true },
  { id: 'agri', name: 'Agriculture, forestry & fishing', short: 'Agriculture', code: 'A', group: 'agri', sub: 'Agriculture', wage: 0.55, cons: 0.2, trade: 0.4, house: 0, barrier: 0.5, rebound: 0.05, lowSkill: true },
  { id: 'public', name: 'Public administration & other', short: 'Public admin', code: 'L, N, O, R–U', group: 'services', sub: 'Public & social', wage: 1.05, cons: 0.1, trade: 0, house: 0, barrier: 0.2, rebound: 0, lowSkill: false },
]

export const SECTOR_INDEX: Record<SectorId, number> = Object.fromEntries(
  SECTORS.map((s, i) => [s.id, i]),
) as Record<SectorId, number>
