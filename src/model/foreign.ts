import { COUNTRIES, COUNTRY_BY_CODE, type Country } from './countries'
import { SECTOR_INDEX } from './sectors'

// REQ: X-1, X-2. Allocate only the unlisted share by GDP. A named partner
// already has its full weight, and domestic demand cannot enter the estimate.
function weights(home: string, shares: Record<string, number>) {
  const named = Object.entries(shares)
  const remaining = Math.max(0, 1 - named.reduce((total, [, w]) => total + w, 0))
  const unlisted = COUNTRIES.filter(c => c.code !== home && !(c.code in shares))
  const gdp = unlisted.reduce((total, c) => total + c.gdp, 0)
  const result = [...named]
  if (remaining > 0 && gdp > 0) {
    for (const c of unlisted) result.push([c.code, remaining * c.gdp / gdp])
  }
  return result
}

// Shares and GDP weights are the same in every quarter and scenario.
const links = Object.fromEntries(COUNTRIES.map(c => [c.code, {
  clients: weights(c.code, c.itClients),
  buyers: weights(c.code, c.partners),
  senders: Object.entries(c.remitFrom),
}]))

// REQ: MOD-19. Reuse seller-side trade weights for bilateral new orders.
export const tradeDestinations = (code: string) => links[code].buyers

// REQ: X-6. All fractions below are scenario assumptions. A client can
// substitute for routine outsourced work and commission additional projects
// as its cost of undertaking them falls. Both changes use initial volume.
export const ORDER_RESPONSES = ['shrink', 'flat', 'grow'] as const
export type OrderResponse = typeof ORDER_RESPONSES[number]
export const DEFAULT_ORDER_RESPONSE: OrderResponse = 'shrink'
export const AI_COST_SHARE = 0.3
const SUBSTITUTION = { sw: 0.4, bpo: 0.6 }
type Service = keyof typeof SUBSTITUTION

// Signed fractional change in one client's orders. The numeric override
// reproduces the original linear sensitivity sweep for offline comparisons.
export function orderChange(service: Service, automated: number, response: OrderResponse | number = DEFAULT_ORDER_RESPONSE) {
  if (typeof response === 'number') return -response * automated
  const displaced = SUBSTITUTION[service] * automated
  const costReduction = (1 - AI_COST_SHARE) * automated
  // Flat replaces exactly the volume displaced. Expansion is measured at
  // baseline prices and enters the supplier's demand once.
  const expansion = response === 'flat' ? displaced : costReduction * (response === 'grow' ? 1 : 0.2)
  return expansion - displaced
}

// REQ: X-1, X-2, X-3, X-6, OUT-4
export function foreignDemand(
  c: Country, t: number, autoA: Record<string, number[][]>,
  prevImport: Record<string, number>, prevLow: Record<string, number>,
  response: OrderResponse | number = DEFAULT_ORDER_RESPONSE,
) {
  const { clients, buyers, senders } = links[c.code]
  function orders(service: Service) {
    const sector = SECTOR_INDEX[service]
    let change = 0
    const named: { code: string; magnitude: number }[] = []
    for (const [code, weight] of clients) {
      const contribution = weight * orderChange(service, autoA[code][t][sector], response)
      change += contribution
      if (contribution && code in c.itClients) named.push({ code, magnitude: Math.abs(contribution) })
    }
    // Rank by the actual contribution to this sector's change. Never infer a
    // named relationship from a GDP weight for an unlisted market.
    const names = named.sort((a, b) => b.magnitude - a.magnitude).slice(0, 2).map(({ code }) => {
      const article = ['USA', 'GBR', 'NLD', 'PHL', 'ARE'].includes(code) ? 'the ' : ''
      return article + COUNTRY_BY_CODE[code].name
    })
    return { index: Math.max(0.05, 1 + change), clients: names.join(' and ') || (change ? 'unlisted markets' : '') }
  }
  const it = orders('sw')
  const bpo = orders('bpo')
  // Apply changes relative to baseline. Unlisted remittance sources stay flat.
  const exportsI = buyers.reduce((index, [code, w]) => index + w * (prevImport[code] - 1), 1)
  const remitI = senders.reduce((index, [code, w]) => index + w * (prevLow[code] - 1), 1)
  return { itI: it.index, bpoI: bpo.index, exportsI, remitI, itClients: it.clients, bpoClients: bpo.clients }
}

// REQ: MOD-7. The buyer has already paid domestic providers separately.
// Redistribute its foreign bill only among eligible exporters.
export function allocateAiPayment(buyer: string, payment: number) {
  const us = buyer === 'USA' ? 0 : 75
  const china = buyer === 'CHN' ? 0 : 20
  const other = 5
  const unit = payment / (us + china + other)
  return { us: unit * us, china: unit * china, other: unit * other }
}
