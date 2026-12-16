import { useId } from 'react'
import Toggle from './Toggle'

interface Props {
  label: string
  ids: string[]
  scenarios: string[]
  target: string
  onGroup: (ids: string[], enabled: boolean) => void
}

// REQ: SEC-7, VIS-7. A partial selection keeps its count and switches on as a group.
export default function GroupControls({ label, ids, scenarios, target, onGroup }: Props) {
  const countId = useId()
  const count = ids.filter(id => scenarios.includes(id)).length
  return (
    <Toggle className="group-controls" label={`${label} automation ${target}`} descriptionId={countId}
      checked={count === ids.length} onChange={enabled => onGroup(ids, enabled)}>
      <span className="group-count muted num" id={countId}>{count} of {ids.length} active {target}</span>
    </Toggle>
  )
}
