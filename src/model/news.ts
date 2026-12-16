import snapshot from './news.json'
import { timingFrom, type NewsTiming } from './timing'

// REQ: NEWS-1, NEWS-2, SHARE-1. A shared run can pin the timing from a previous build.
// A dated empty shift also matters when reports cancelled each other out.
export const reports = snapshot.items
export const latest: NewsTiming = { newsDate: snapshot.asOf, newsShift: timingFrom(reports) }

export function timingFor(shared: Partial<NewsTiming> | null): NewsTiming {
  if (!shared?.newsDate || !shared.newsShift) return latest
  const { newsDate, newsShift } = shared
  const shifts = Object.entries(newsShift)
  if (newsDate === latest.newsDate && shifts.length === Object.keys(latest.newsShift).length &&
      shifts.every(([id, n]) => latest.newsShift[id] === n)) return latest
  return { newsDate, newsShift }
}
