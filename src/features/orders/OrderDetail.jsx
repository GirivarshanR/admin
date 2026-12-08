import { useCallback, useState } from 'react'
import { flushSync } from 'react-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import DataState, { NotFound } from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import Select from '../../components/Select.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { cancelOrder, canCancel, categories, nextOrderStatus, products, recordOrderPayment, returns, settings, updateOrderStatus } from '../../services/index.js'
import { loadDesignNumbers, orderRequestId, readAdminDetail, writeAdminDetail } from '../../services/adminDetails.js'
import { customOrderActions, customPrintOrder } from '../../services/customOrders.js'
import { customReturnPath, newCustomReturnPath } from '../../services/customReturns.js'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'
import OrderPrint, { OrderTotals } from './OrderPrint.jsx'
import OrderItems from './OrderItems.jsx'
import { adminOrderStatus, orderSource, orderStatusLabel, paymentMethods } from './orderOptions.js'

const actionLabels = { PACKED: 'Mark packed', SHIPPED: 'Mark shipped', DELIVERED: 'Mark delivered' }

export default function OrderDetail() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([returns.options(id), products.list(), settings.get(), categories.list(), loadDesignNumbers()]), [id])
  const query = useQuery(load)
  return <DataState query={query}>{([details, catalogue, store, groups, numbers]) => details
    ? <OrderView key={id} initial={details.order} catalogue={catalogue} store={store} orderReturns={details.cases} groups={groups} numbers={numbers}
      hasReturnableItems={details.availableItems.some(item => item.availableQty > 0)} />
    : <NotFound title="Order not found" back="/orders" label="Back to orders" />
  }</DataState>
}

export function OrderView({ initial, catalogue, store, orderReturns, hasReturnableItems, groups, numbers }) {
  const [order, setOrder] = useState(initial)
  const [courier, setCourier] = useState(initial.courier)
  const [tracking, setTracking] = useState(initial.tracking)
  const [cancel, setCancel] = useState(false)
  const [reason, setReason] = useState('')
  const [paying, setPaying] = useState(false)
  const [method, setMethod] = useState(initial.paymentMethod || '')
  const [printMode, setPrintMode] = useState('')
  const [delivery, setDelivery] = useState(() => initial.local ? {} : readAdminDetail('delivery:' + initial.orderId) ?? {})
  const dispatch = useMutation()
  const cancellation = useMutation()
  const payment = useMutation()
  const selfDelivery = useMutation()
  const pickup = order.fulfilment === 'pickup'
  const selfDispatch = order.local && order.status === 'SHIPPED' && order.deliveryMode === 'self'
  const next = selfDispatch ? undefined : nextOrderStatus(order.status, order.fulfilment)
  const nextLabel = pickup ? (next === 'PACKED' ? 'Mark ready for pickup' : 'Mark picked up') : actionLabels[next]
  const ship = next === 'SHIPPED'
  const guard = useUnsaved((ship && (courier !== order.courier || tracking !== order.tracking)) || (cancel && Boolean(reason)))
  const productsById = Object.fromEntries(catalogue.map(product => [product.id, product]))
  const categoryNames = Object.fromEntries(groups.map(group => [group.slug, group.name]))
  const requestId = order.requestId || orderRequestId(order)
  const updateStatus = order.local ? customOrderActions.updateStatus : updateOrderStatus
  const cancelCurrentOrder = order.local ? customOrderActions.cancel : cancelOrder
  const recordPayment = order.local ? customOrderActions.recordPayment : recordOrderPayment
  const quoteMissing = order.local && order.total == null

  function recordDelivery() {
    if (order.local) {
      selfDelivery.run(() => customOrderActions.selfDeliver(order.orderId, order.status), 'Self-delivery updated.', setOrder)
      return
    }
    const field = delivery.outAt ? 'deliveredAt' : 'outAt'
    selfDelivery.run(() => {
      const nextDelivery = { ...delivery, [field]: new Date().toISOString() }
      writeAdminDetail('delivery:' + order.orderId, nextDelivery)
      return nextDelivery
    }, 'Self-delivery updated.', setDelivery)
  }

  function print(mode) {
    flushSync(() => setPrintMode(mode))
    window.print()
    setPrintMode('')
  }

  return <>
    <div className="detail-heading no-print">
      <div>
        <Link className="inline-flex items-center gap-1 muted" to="/orders"><ArrowLeft size={14} /> Orders</Link>
        <div className="flex items-center gap-3 mt-2"><h2>{order.orderId}</h2><StatusBadge status={adminOrderStatus(order)} /></div>
        {requestId && <p>Custom request <Link className="text-link" to={'/custom-requests/' + encodeURIComponent(requestId)}>{requestId}</Link></p>}
        <p className="muted mt-1">Placed {displayDate(order.placedAt)} · {order.local ? 'Custom request · This browser only' : orderSource(order)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="button" type="button" disabled={quoteMissing} onClick={() => print('invoice')}><Printer size={15} /> Print invoice</button>
        <button className="button" type="button" onClick={() => print('packing')}><Printer size={15} /> Print packing slip</button>
      </div>
    </div>
    <div className="detail-grid no-print">
      <div className="grid gap-4 content-start">
        <section className="card"><div className="card-heading"><h2>Items</h2></div>
          <OrderItems order={order} productsById={productsById} categoryNames={categoryNames} numbers={numbers} />
          {quoteMissing ? <p className="muted mt-3">No valid quote is saved for this order.</p> : <OrderTotals order={order} />}
        </section>
        <FormSection title="Timeline">
          {/* Every entry here already happened (the timeline only logs
              transitions that occurred) — once a later entry exists, an
              earlier one (Placed, Packed, ...) is definitely done, so it's
              shown emphasized regardless of whether its own status word is
              normally treated as a "success" one. Only the most recent entry
              keeps StatusBadge's default word-based colouring. */}
          <ol className="timeline">{order.timeline.map((entry, index) => <li key={index}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusBadge status={entry.label || orderStatusLabel(order, entry.status)} emphasize={index < order.timeline.length - 1} />
              <time className="muted" dateTime={entry.at}>{displayDate(entry.at)}</time>
            </div>
            {entry.detail && <p>{entry.detail}</p>}
          </li>)}
            {[['Out for delivery', delivery.outAt], ['Delivered in person', delivery.deliveredAt]].filter(([, at]) => at).map(([label, at]) => <li key={label}>
              <div className="flex flex-wrap items-center gap-2"><StatusBadge status={label} /><time className="muted" dateTime={at}>{displayDate(at)}</time></div>
              <p>This browser only</p>
            </li>)}
          </ol>
        </FormSection>
      </div>
      <div className="grid gap-4 content-start">
        <FormSection title={pickup ? 'Pickup contact' : 'Shipping address'}>
          <address className="not-italic">
            <p className="font-bold">{order.customer}</p>
            {order.phone && <p>{order.phone}</p>}
            {(!pickup || order.local) && <><p className="whitespace-pre-wrap">{order.address}</p><p>{order.city}</p></>}
          </address>
          {order.orderNote && <p className="mt-3 whitespace-pre-wrap break-words"><strong>Internal order note</strong><br />{order.orderNote}</p>}
        </FormSection>
        <FormSection title="Payment">
          <dl className="detail-values">
            <div><dt>Status</dt><dd>{order.paymentStatus ? <StatusBadge status={order.paymentStatus} /> : 'Not recorded'}</dd></div>
            {order.paymentMethod && <div><dt>Method</dt><dd>{paymentMethods.find(option => option.value === order.paymentMethod)?.label}</dd></div>}
          </dl>
          {order.paymentStatus === 'unpaid' && order.status !== 'CANCELLED' && <div className="form-actions">
            <button type="button" className="button" disabled={quoteMissing} onClick={() => setPaying(true)}>Mark paid</button>
          </div>}
        </FormSection>
        <FormSection title="Fulfilment">
          <form className="grid gap-3" noValidate onSubmit={event => {
            event.preventDefault()
            dispatch.run(() => updateStatus(order.orderId, next, { courier, tracking }), 'Order marked ' + orderStatusLabel(order, next).toLowerCase() + '.', setOrder)
          }}>
            {ship ? <>
              <FormField label="Courier" required error={dispatch.errors.courier}><input value={courier} onChange={event => setCourier(event.target.value)} /></FormField>
              <FormField label="Tracking number" required error={dispatch.errors.tracking}><input value={tracking} onChange={event => setTracking(event.target.value)} /></FormField>
            </> : !pickup && <dl className="detail-values">
              <div><dt>Courier</dt><dd>{order.courier || '—'}</dd></div>
              <div><dt>Tracking number</dt><dd>{order.tracking || '—'}</dd></div>
            </dl>}
            {order.cancelReason && <p><strong>Cancellation reason</strong><br />{order.cancelReason}</p>}
            {(next || canCancel(order.status)) && <div className="flex items-center flex-wrap gap-2">
              {next && <button className="button primary" type="submit" disabled={dispatch.busy || cancellation.busy}>{dispatch.busy ? 'Saving…' : nextLabel}</button>}
              {canCancel(order.status) && <button className="button" type="button" disabled={dispatch.busy} onClick={() => setCancel(true)}>Cancel order</button>}
            </div>}
          </form>
        </FormSection>
        {(ship || selfDispatch) && <FormSection title="Self-delivery">
          <p className="muted">Self-delivery updates are saved in this browser.</p>
          {delivery.deliveredAt ? <p>Delivered in person</p> : <div className="form-actions">
            <button className="button" type="button" onClick={recordDelivery} disabled={selfDelivery.busy || dispatch.busy || cancellation.busy}>
              {selfDispatch || delivery.outAt ? 'Mark delivered in person' : 'Mark out for delivery'}
            </button>
          </div>}
        </FormSection>}
        {order.status === 'DELIVERED' && <FormSection title="Returns &amp; refunds" action={hasReturnableItems &&
          <Link className="button small" to={order.local ? newCustomReturnPath(order.orderId) : '/returns/new?order=' + encodeURIComponent(order.orderId)}>Start return</Link>
        }>
          {orderReturns.length ? <ul className="grid gap-2">{orderReturns.map(record => <li key={record.id}
            className="flex flex-wrap items-center justify-between gap-2">
            <Link className="text-link" to={order.local ? customReturnPath(record.id) : '/returns/' + record.id}>{record.id}</Link>
            {record.refund && <span>{money(record.refund.amountPaise / 100)}</span>}
            <StatusBadge status={record.status} />
          </li>)}</ul> : <p className="muted">No return records for this order.</p>}
        </FormSection>}
      </div>
    </div>
    {cancel && <ConfirmDialog title="Cancel this order?" label="Confirm cancellation" busy={cancellation.busy} form="cancel-order-form"
      onCancel={() => { setCancel(false); setReason(''); cancellation.setErrors({}) }}>
      {order.local ? <p>This will close the custom order in this browser.</p> : <p>Stock for the order items will be restored.</p>}
      <form noValidate id="cancel-order-form" onSubmit={event => {
        event.preventDefault()
        cancellation.run(() => cancelCurrentOrder(order.orderId, reason), order.local ? 'Order cancelled.' : 'Order cancelled and stock restored.', saved => {
          setOrder(saved); setCancel(false); setReason('')
        })
      }}>
        <FormField label="Cancellation reason" required error={cancellation.errors.reason}><textarea value={reason} onChange={event => setReason(event.target.value)} /></FormField>
      </form>
    </ConfirmDialog>}
    {paying && <ConfirmDialog title="Mark this order paid?" label="Confirm payment record" busy={payment.busy}
      form="record-order-payment" onCancel={() => { setPaying(false); payment.setErrors({}) }}>
      <form id="record-order-payment" noValidate onSubmit={event => {
        event.preventDefault()
        payment.run(() => recordPayment(order.orderId, { paymentMethod: method }), 'Payment recorded.', saved => {
          setOrder(saved)
          setPaying(false)
        })
      }}>
        <FormField label="Payment method" required error={payment.errors.paymentMethod}>
          <Select options={pickup ? paymentMethods.filter(option => option.value !== 'cod') : paymentMethods}
            value={method} onChange={event => setMethod(event.target.value)} />
        </FormField>
      </form>
    </ConfirmDialog>}
    <UnsavedDialog blocker={guard.blocker} />
    <OrderPrint mode={printMode || (quoteMissing ? 'packing' : 'invoice')}
      order={order.local && printMode === 'invoice' ? customPrintOrder(order) : order} productsById={productsById} store={store} />
  </>
}
