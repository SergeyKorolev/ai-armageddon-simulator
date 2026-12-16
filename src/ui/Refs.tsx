import { SRC } from '../model/sources'

// Small numbered links like [1][4] that jump to the source list at the bottom of the page.
// REQ: DATA-1
export default function Refs({ ids }: { ids: string[] }) {
  return (
    <span className="refs">
      {ids.map((id) => {
        const s = SRC[id]
        if (!s) return null
        return (
          <a key={id} href={`#src-${s.n}`} title={`${s.label}: ${s.what}`} onClick={(e) => e.stopPropagation()}>{s.n}</a>
        )
      })}
    </span>
  )
}
