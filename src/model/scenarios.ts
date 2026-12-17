import { SECTORS, type SectorId } from './sectors'

// A ceiling describes the assumed share of work automated before demand,
// hiring and productivity responses. Midpoints are curve parameters, not
// country-specific dates. The UI computes the crossing from simulated adoption.

export interface Scenario {
  id: string
  name: string
  blurb: string
  evidence: string
  kind: 'cognitive' | 'physical'
  mid: number
  width: number
  exposure: Partial<Record<SectorId, number>>
  defaultOn: boolean
}

// REQ: MOD-8. At fixed output, time per unit is the inverse of productivity.
export const SOFTWARE_PRODUCTIVITY = 2.5
export const ADOPTION_ACCELERATION = 3

// REQ: G-1, SEC-2, SEC-5
type Def = [SectorId, Scenario['kind'], number, number, number, boolean, string, string]
// sector, kind, automation ceiling, curve midpoint, curve width, on by default, what changes, evidence
const DEFS: Def[] = [
  ['sw', 'cognitive', 1 - 1 / SOFTWARE_PRODUCTIVITY, 2029, 1.6, true, 'Software agents write code, run tests and handle routine fixes.', 'At full adoption, 10 hours of work take 5.5 hours after review. Shorter schedules and demand affect staffing.'],
  ['bpo', 'cognitive', 0.6, 2028, 1.5, true, 'Voice and chat agents handle routine tickets and support calls.', 'Repetitive clerical tasks are highly exposed. Complex cases still need people.'],
  ['admin', 'cognitive', 0.42, 2030, 1.8, true, 'Tools process bookings, forms and routine payroll tasks.', 'Clerical exposure supports a higher ceiling. Disputes and exceptions limit it.'],
  ['fin', 'cognitive', 0.35, 2030, 1.8, true, 'Automation handles claims, reporting and document checks.', 'Document analysis is exposed. Responsibility for lending decisions limits the assumed shift.'],
  ['prof', 'cognitive', 0.35, 2031, 2, false, 'AI drafts contracts, audits and research for expert review.', 'Drafting is exposed, while client advice and sign-off limit substitution.'],
  ['media', 'cognitive', 0.42, 2029, 1.6, false, 'AI generates draft designs, text and translations.', 'Routine content is exposed. Editing and direction still take labour.'],
  ['public', 'cognitive', 0.08, 2032, 2.2, false, 'AI processes forms and drafts responses to applications.', 'A small clerical share is assumed because many public roles require direct service.'],
  ['edu', 'cognitive', 0.12, 2033, 2.2, false, 'AI assists grading, tutoring and preparing class materials.', 'The assumed share is small because classroom supervision continues.'],
  ['health', 'cognitive', 0.07, 2033, 2.2, false, 'Tools assist with records, imaging and triage.', 'Hands-on care keeps the assumed share small even as paperwork changes.'],
  ['retail', 'physical', 0.15, 2035, 2.4, false, 'Automated checkouts and warehouse robots reduce staffing needs.', 'Logistics robots support the warehouse assumption. Customer service limits the shift.'],
  ['trans', 'physical', 0.35, 2034, 2.4, false, 'Robots handle freight and some driving shifts move to automated fleets.', 'Logistics robots inform the scenario. Wider road deployment is speculative.'],
  ['hosp', 'physical', 0.15, 2037, 2.4, false, 'Kiosks and service robots handle orders and cleaning.', 'Service robots cover specific tasks. Many guest interactions still require people.'],
  ['manuf', 'physical', 0.3, 2034, 2.4, false, 'Industrial robots take on assembly, picking and packing.', 'Existing factory robot use motivates a higher ceiling than in construction.'],
  ['constr', 'physical', 0.08, 2037, 2.4, false, 'Robots assist with specific building tasks on site.', 'Construction-specific robots exist. Changing sites and complex trades limit the assumed impact.'],
  ['agri', 'physical', 0.12, 2035, 2.4, false, 'Autonomous machinery takes on part of harvesting and field work.', 'Agricultural robots cover specific crops and tasks. Other work stays manual.'],
]

export const SCENARIOS: Scenario[] = DEFS.map(([id, kind, ex, mid, width, defaultOn, blurb, evidence]) => {
  const sec = SECTORS.find((s) => s.id === id)!
  return { id, name: sec.name, blurb, evidence, kind, mid, width, exposure: { [id]: ex }, defaultOn }
})

// REQ: SEC-7. Update only the selected branch, once, even for mixed groups.
export function setGroupEnabled(current: string[], ids: string[], enabled: boolean) {
  const next = new Set(current)
  for (const id of ids) {
    if (enabled) next.add(id)
    else next.delete(id)
  }
  return next.size === current.length ? current : [...next]
}

export interface Policy {
  id: string
  name: string
  blurb: string
}

// REQ: POL-1
export const POLICIES: Policy[] = [
  { id: 'safetynet', name: 'Stronger safety net', blurb: 'Benefits replace 25 points more of lost wages, plus a basic income that kicks in as unemployment rises.' },
  { id: 'retrain', name: 'Mass retraining', blurb: 'Faster matching into new jobs and an open door into healthcare, education and trades. Costs up to 0.3% of starting GDP.' },
  { id: 'aitax', name: 'AI dividend tax', blurb: '30% of net automation savings goes to households as a dividend.' },
  { id: 'publicworks', name: 'Public works & housing', blurb: 'State-funded building programme that grows when unemployment rises.' },
  { id: 'easing', name: 'Central bank easing', blurb: 'Amplifies the automatic support for spending and house prices when unemployment rises.' },
]
