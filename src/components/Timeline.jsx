import { Ban, CheckCircle2, CreditCard, MessageSquare, Package, Palette, PackageCheck, Truck } from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'
import { displayDate } from '../utils/date.js'

const icons = {
  PLACED: Package, PACKED: PackageCheck, SHIPPED: Truck, DELIVERED: CheckCircle2, CANCELLED: Ban,
  PAYMENT_RECORDED: CreditCard, NOTE: MessageSquare
}

function iconFor(entry) {
  return icons[entry.icon || entry.status] || Palette
}

// A single reusable activity feed: each entry needs at minimum a `status`
// (used for both the label and the default icon/colour) and an `at`
// timestamp; `detail` and `actor` are optional. Shared by order and return
// detail pages so both get the same look instead of hand-rolled markup.
export default function Timeline({ entries }) {
  return <ol className="timeline">{entries.map((entry, index) => {
    const Icon = iconFor(entry)
    return <li key={index}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Icon size={14} className="muted" aria-hidden="true" />
        <StatusBadge status={entry.label || entry.status} emphasize={entry.emphasize} tone={entry.tone} />
        <time className="muted" dateTime={entry.at}>{displayDate(entry.at)}</time>
        {entry.actor && <span className="muted">· {entry.actor}</span>}
      </div>
      {entry.detail && <p>{entry.detail}</p>}
    </li>
  })}</ol>
}
