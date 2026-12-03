import { useRef } from 'react'
import { ChevronDown } from 'lucide-react'

const sections = [
  { label: 'New Arrivals', link: '/shop?tag=new' },
  { label: 'Best Sellers', link: '/shop?tag=bestseller' },
  { label: 'Trending Now' },
  { label: 'Featured Products' },
  { label: 'Collections', link: '/collections' },
  { label: 'Limited Edition' },
  { label: 'Back in Stock' },
  { label: 'Offers' }
]

export default function MenuSectionPicker({ onSelect }) {
  const disclosure = useRef(null)
  const trigger = useRef(null)
  return <details className="menu-section-picker" ref={disclosure} onKeyDown={event => {
    if (event.key !== 'Escape' || !disclosure.current.open) return
    event.preventDefault()
    disclosure.current.open = false
    trigger.current.focus()
  }}>
    <summary className="button small" ref={trigger}>
      Section <ChevronDown size={15} aria-hidden="true" />
    </summary>
    <ul className="menu-section-options" aria-label="Storefront sections">
      {sections.map(section => <li key={section.label}>
        <button type="button" onClick={() => {
          disclosure.current.open = false
          onSelect(section)
        }}>{section.label}</button>
      </li>)}
    </ul>
  </details>
}
