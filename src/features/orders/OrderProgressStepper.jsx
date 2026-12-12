import { Ban, Check } from 'lucide-react'
import { ORDER_FLOW } from '../../services/index.js'

function stageLabel(order, status) {
  if (order.fulfilment === 'pickup') {
    if (status === 'PACKED') return 'Ready for pickup'
    if (status === 'DELIVERED') return 'Picked up'
  }
  if (status === 'SHIPPED') return order.deliveryMode === 'self' ? 'Out for delivery' : 'Shipped'
  if (status === 'DELIVERED') return order.deliveryMode === 'self' ? 'Self-delivered' : 'Delivered'
  if (status === 'PLACED') return 'Order placed'
  return 'Packed'
}

// Maps strictly to the real backend lifecycle (PLACED/PACKED/SHIPPED/DELIVERED,
// or PLACED/PACKED/DELIVERED for pickup) — no invented production stages.
export default function OrderProgressStepper({ order }) {
  if (order.status === 'CANCELLED') {
    return <section className="card section-body flex items-center gap-2">
      <Ban size={16} className="muted" aria-hidden="true" />
      <span>Order cancelled{order.cancelReason ? ' — ' + order.cancelReason : ''}</span>
    </section>
  }
  const flow = order.fulfilment === 'pickup' ? ['PLACED', 'PACKED', 'DELIVERED'] : ORDER_FLOW
  const currentIndex = flow.indexOf(order.status)
  return <section className="card section-body">
    <div className="stepper">
      {flow.flatMap((status, index) => {
        const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : ''
        const step = <div className={'stepper-step' + (state ? ' ' + state : '')} key={status}>
          <span className="stepper-dot">{index < currentIndex ? <Check size={14} /> : index + 1}</span>
          <span className="stepper-label">{stageLabel(order, status)}</span>
        </div>
        const line = index < flow.length - 1 ? <div className="stepper-line" key={status + '-line'} /> : null
        return line ? [step, line] : [step]
      })}
    </div>
  </section>
}
