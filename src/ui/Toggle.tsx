import type { ReactNode } from 'react'

interface Props {
  label: string
  checked: boolean
  onChange: (enabled: boolean) => void
  className: string
  children: ReactNode
  descriptionId?: string
}

// REQ: VIS-7. The entire label is clickable, with native Space and Enter support.
export default function Toggle({ label, checked, onChange, className, children, descriptionId }: Props) {
  return (
    <button type="button" className={`${className}${checked ? ' on' : ''}`}
      role="switch" aria-checked={checked} aria-label={label} aria-describedby={descriptionId}
      onClick={() => onChange(!checked)}>
      {children}
      <span className="sw" aria-hidden="true" />
    </button>
  )
}
