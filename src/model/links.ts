import { COUNTRIES, COUNTRY_BY_CODE } from './countries'

// REQ: MAP-3, OUT-6. Rank the same named, positive relationships in both views.
export function linksOf(code: string) {
  const c = COUNTRY_BY_CODE[code]
  return COUNTRIES.filter(other => other.code !== code).map(other => {
    const k = other.code
    const trade = (c.partners[k] ?? 0) + 0.8 * (other.partners[code] ?? 0)
    const orders = (c.itClients[k] ?? 0) * c.itDep + (other.itClients[code] ?? 0) * other.itDep
    const remittances = ((c.remitFrom[k] ?? 0) * c.remit + (other.remitFrom[code] ?? 0) * other.remit) / 10
    return { code: k, w: trade + orders + remittances }
  }).filter(link => link.w > 0).sort((a, b) => b.w - a.w)
}
