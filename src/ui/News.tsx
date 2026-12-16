import { Newspaper } from 'lucide-react'
import { latest, reports } from '../model/news'
import type { NewsTiming } from '../model/timing'
import { SECTORS, SECTOR_INDEX, type SectorId } from '../model/sectors'

const label = (id: string) => SECTORS[SECTOR_INDEX[id as SectorId]].short
const change = (n: number) => `${Math.abs(n)} ${Math.abs(n) === 1 ? 'quarter' : 'quarters'} ${n > 0 ? 'earlier' : 'later'}`

// REQ: NEWS-1, NEWS-2. The log describes the bundled evidence even if a link
// supplied different timing. Reading it never changes the run.
export default function News({ timing, scenarios }: { timing: NewsTiming; scenarios: string[] }) {
  const active = Object.entries(timing.newsShift).filter(([id]) => scenarios.includes(id))
  return (
    <section className="news" aria-labelledby="news-title">
      <div className="news-head">
        <h2 id="news-title"><Newspaper size={20} aria-hidden="true" /> AI news log</h2>
        <span className="muted">{reports.length} reports · Updated {latest.newsDate}</span>
      </div>
      {timing !== latest && <p><b>This shared run uses saved timing from {timing.newsDate}.</b> The reports below cover the latest update and may differ from the saved evidence.</p>}
      <p>News automatically adjusts the adoption dates of enabled sectors. Each matching report moves a sector’s timing one quarter earlier or later, up to two quarters in total. The model also accounts for your adoption speed.</p>
      <p className="news-impact">{active.length
        ? 'Applied in this run · ' + active.map(([id, n]) => label(id) + ' ' + change(n)).join(' · ')
        : 'No timing changes apply to the current sector selection.'}</p>
      <p className="muted">The log covers 90 days of provider reports. Providers may favour success stories. The timing rule is experimental and cannot establish how many jobs were lost.</p>
      <ul>
        {reports.map(item => (
          <li className="story" key={item.url}>
            <span className="muted"><time dateTime={item.date}>{item.date}</time> · {item.source}</span>
            <a href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
            <span>{label(item.sector)} · {change(item.direction)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
