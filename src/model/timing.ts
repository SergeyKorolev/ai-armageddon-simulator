import { SECTOR_INDEX } from './sectors'

// REQ: NEWS-2. Positive values advance the midpoint before speed and
// normalisation. Opposite reports cancel before the two-quarter cap.
export type NewsTiming = { newsDate: string; newsShift: Record<string, number> }

export function timingFrom(items: { sector: string; direction: number }[]) {
  const sums: Record<string, number> = {}
  for (const { sector, direction } of items) {
    if (Object.hasOwn(SECTOR_INDEX, sector) && (direction === 1 || direction === -1)) {
      sums[sector] = (sums[sector] ?? 0) + direction
    }
  }
  return Object.fromEntries(Object.entries(sums).filter(([, n]) => n !== 0)
    .map(([id, n]) => [id, Math.max(-2, Math.min(2, n))]))
}
