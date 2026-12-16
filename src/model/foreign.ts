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

// REQ: X-1, X-2, X-3, OUT-4
export function foreignDemand(
  c: Country, t: number, autoA: Record<string, number[][]>,
  prevImport: Record<string, number>, prevLow: Record<string, number>,
) {
  const { clients, buyers, senders } = links[c.code]
  function orders(sector: number) {
    let loss = 0
    const named: { code: string; drop: number }[] = []
    for (const [code, weight] of clients) {
      const drop = weight * 1.2 * autoA[code][t][sector]
      loss += drop
      if (drop > 0 && code in c.itClients) named.push({ code, drop })
    }
    // Rank by the actual contribution to this sector's loss. Never infer a
    // named relationship from a GDP weight for an unlisted market.
    const names = named.sort((a, b) => b.drop - a.drop).slice(0, 2).map(({ code }) => {
      const article = ['USA', 'GBR', 'NLD', 'PHL', 'ARE'].includes(code) ? 'the ' : ''
      return article + COUNTRY_BY_CODE[code].name
    })
    return { index: Math.max(0.05, 1 - loss), clients: names.join(' and ') || (loss > 0 ? 'unlisted markets' : '') }
  }
  const it = orders(SECTOR_INDEX.sw)
  const bpo = orders(SECTOR_INDEX.bpo)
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
