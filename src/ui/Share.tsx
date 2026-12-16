import { useState } from 'react'
import { Check, Link2, Share2 } from 'lucide-react'
import { COUNTRY_BY_CODE } from '../model/countries'
import { METRICS } from './metrics'
import { quarterLabel, type Snap } from '../model/engine'
import { encodeRun, type Run } from '../model/share'
import './share.css'

// REQ: SHARE-1. Keep file paths private and leave source-reference hashes
// and unrelated query parameters out of links.
export default function Share({ run, snapshot }: { run: Run; snapshot: Snap }) {
  const { protocol, origin, pathname } = window.location
  const hosted = protocol === 'https:' || protocol === 'http:'
  const link = (hosted ? origin + pathname : '') + encodeRun(run)
  const metric = METRICS.find(m => m.id === run.metric)!
  const placeAndDate = `${COUNTRY_BY_CODE[run.selected].name} · ${quarterLabel(run.t)}`
  const value = metric.unit(snapshot)
  const summary = `${placeAndDate} · ${metric.label} ${value}`
  const [feedback, setFeedback] = useState<{ link: string; manual: boolean } | null>(null)
  const current = feedback?.link === link ? feedback : null
  const copied = current && !current.manual
  const Icon = copied ? Check : Link2

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setFeedback({ link, manual: false })
    } catch {
      setFeedback({ link, manual: true })
    }
  }

  async function share() {
    try {
      await navigator.share({ title: document.title, text: `My AI simulation · ${summary}. Change the assumptions and try your own run.`, url: link })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setFeedback({ link, manual: true })
    }
  }

  return (
    <div className="share-run" role="group" aria-label="Share this run">
      <div className="share-summary">
        {/* REQ: VIS-11. Break at the same boundaries throughout playback. */}
        <b>
          <span>{placeAndDate}</span><span className="share-divider"> · </span>
          <span className="share-result">{metric.label} <span className="share-value">{value}</span></span>
        </b>
        {!hosted && <p>Local preview. Paste the copied settings after the hosted simulator URL to share this run.</p>}
      </div>
      <div className="share-actions">
        <button type="button" className="chip on" onClick={copy}>
          <Icon size={16} aria-hidden="true" />
          <span aria-live="polite">{copied ? 'Copied' : hosted ? 'Copy link' : 'Copy settings'}</span>
        </button>
        {hosted && typeof navigator.share === 'function' && (
          <button type="button" className="chip" onClick={share}><Share2 size={16} aria-hidden="true" />Share</button>
        )}
      </div>
      {copied && hosted && <a className="share-preview" href={link}>Open saved run</a>}
      {current?.manual && (
        <label className="share-manual">
          <span role="status">Copy {hosted ? 'this link' : 'these settings'} manually.</span>
          <input type="text" readOnly value={link} onFocus={e => e.currentTarget.select()} />
        </label>
      )}
    </div>
  )
}
