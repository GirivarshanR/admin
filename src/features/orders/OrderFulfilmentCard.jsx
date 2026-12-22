import { useState } from 'react'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useUnsaved } from '../../components/useScreen.js'
import { nextOrderStatus, recordSelfDelivery, setEstimatedDelivery, updateOrderStatus } from '../../services/index.js'
import { orderStatusLabel } from './orderOptions.js'

const actionLabels = { PACKED: 'Mark packed', SHIPPED: 'Mark shipped', DELIVERED: 'Mark delivered' }

// One status-aware card replacing the old separate Fulfilment + Self-delivery
// panels, which could show conflicting actions. Self-delivery now calls the
// real backend (recordSelfDelivery) instead of saving only to this browser.
export default function OrderFulfilmentCard({ order, onUpdated }) {
  const [courier, setCourier] = useState(order.courier)
  const [tracking, setTracking] = useState(order.tracking)
  const [trackingUrl, setTrackingUrl] = useState(order.trackingUrl ?? '')
  const [estimatedDeliveryAt, setEstimatedDeliveryAt] = useState(order.estimatedDeliveryAt ?? '')
  const [offerSelfDelivery, setOfferSelfDelivery] = useState(false)
  const dispatch = useMutation()
  const selfDelivery = useMutation()
  const etaMutation = useMutation()
  const pickup = order.fulfilment === 'pickup'
  const next = nextOrderStatus(order.status, order.fulfilment)
  const ship = next === 'SHIPPED'
  const nextLabel = pickup ? (next === 'PACKED' ? 'Mark ready for pickup' : 'Mark picked up') : actionLabels[next]
  const guard = useUnsaved(ship && !offerSelfDelivery && (courier !== order.courier || tracking !== order.tracking || trackingUrl !== (order.trackingUrl ?? '')))

  let body
  if (order.status === 'DELIVERED') {
    body = <FormSection title="Fulfilment & Delivery">
      <p>{order.deliveryMode === 'self' ? 'Delivered in person (self-delivery).' : pickup ? 'Picked up.' : 'Delivered.'}
        {order.courier && order.deliveryMode !== 'self' && !pickup && <> Shipped via {order.courier}{order.tracking && ' · ' + order.tracking}.</>}
      </p>
    </FormSection>
  } else if (order.status === 'CANCELLED') {
    body = <FormSection title="Fulfilment & Delivery"><p className="muted">This order was cancelled — no further fulfilment action is needed.</p></FormSection>
  } else if (ship) {
    body = <FormSection title="Fulfilment & Delivery">
      {!offerSelfDelivery ? <form className="grid gap-3" noValidate onSubmit={event => {
        event.preventDefault()
        dispatch.run(() => updateOrderStatus(order.orderId, next, { courier, tracking, trackingUrl }),
          'Order marked ' + orderStatusLabel(order, next).toLowerCase() + '.', onUpdated)
      }}>
        <FormField label="Courier" required error={dispatch.errors.courier}><input value={courier} onChange={event => setCourier(event.target.value)} /></FormField>
        <FormField label="Tracking number" required error={dispatch.errors.tracking}><input value={tracking} onChange={event => setTracking(event.target.value)} /></FormField>
        <FormField label="Tracking URL (optional)" error={dispatch.errors.trackingUrl}><input value={trackingUrl} onChange={event => setTrackingUrl(event.target.value)} placeholder="https://…" /></FormField>
        <div className="form-actions" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="button small" disabled={dispatch.busy} onClick={() => setOfferSelfDelivery(true)}>Deliver myself instead</button>
          <button className="button primary" type="submit" disabled={dispatch.busy}>{dispatch.busy ? 'Saving…' : 'Mark shipped'}</button>
        </div>
      </form> : <>
        <p className="muted mb-3">Self-delivery doesn't need a courier or tracking number.</p>
        <div className="form-actions" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="button small" disabled={selfDelivery.busy} onClick={() => setOfferSelfDelivery(false)}>Use a courier instead</button>
          <button className="button primary" type="button" disabled={selfDelivery.busy}
            onClick={() => selfDelivery.run(() => recordSelfDelivery(order.orderId, 'out'), 'Marked out for delivery.', onUpdated)}>
            {selfDelivery.busy ? 'Saving…' : 'Mark out for delivery'}
          </button>
        </div>
      </>}
    </FormSection>
  } else if (order.status === 'SHIPPED' && order.deliveryMode === 'self') {
    body = <FormSection title="Fulfilment & Delivery">
      <p className="muted mb-3">Out for delivery (self-delivery).</p>
      <div className="form-actions">
        <button className="button primary" type="button" disabled={selfDelivery.busy}
          onClick={() => selfDelivery.run(() => recordSelfDelivery(order.orderId, 'delivered'), 'Marked delivered.', onUpdated)}>
          {selfDelivery.busy ? 'Saving…' : 'Mark delivered in person'}
        </button>
      </div>
    </FormSection>
  } else {
    body = <FormSection title="Fulfilment & Delivery">
      {!pickup && (order.courier || order.tracking) && <dl className="detail-values mb-3">
        <div><dt>Courier</dt><dd>{order.courier || '—'}</dd></div>
        <div><dt>Tracking number</dt><dd>{order.tracking || '—'}</dd></div>
      </dl>}
      {next && <div className="form-actions">
        <button className="button primary" type="button" disabled={dispatch.busy}
          onClick={() => dispatch.run(() => updateOrderStatus(order.orderId, next, {}), 'Order marked ' + orderStatusLabel(order, next).toLowerCase() + '.', onUpdated)}>
          {dispatch.busy ? 'Saving…' : nextLabel}
        </button>
      </div>}
    </FormSection>
  }

  const eta = order.status !== 'CANCELLED' && <FormSection title="Estimated delivery">
    <form className="grid gap-3" noValidate onSubmit={event => {
      event.preventDefault()
      etaMutation.run(() => setEstimatedDelivery(order.orderId, estimatedDeliveryAt), 'Estimated delivery date saved.', onUpdated)
    }}>
      <FormField label="Estimated delivery date (shown to the customer when set)" error={etaMutation.errors.date}>
        <input type="date" value={estimatedDeliveryAt ? estimatedDeliveryAt.slice(0, 10) : ''}
          onChange={event => setEstimatedDeliveryAt(event.target.value)} />
      </FormField>
      <div className="form-actions">
        <button className="button primary" type="submit" disabled={etaMutation.busy || estimatedDeliveryAt === (order.estimatedDeliveryAt ?? '')}>
          {etaMutation.busy ? 'Saving…' : 'Save estimate'}
        </button>
      </div>
    </form>
  </FormSection>

  return <>{eta}{body}<UnsavedDialog blocker={guard.blocker} /></>
}
