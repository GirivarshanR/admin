import { useCallback, useState } from 'react'
import { flushSync } from 'react-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import DataState, { NotFound } from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { cancelOrder, canCancel, nextOrderStatus, products, returns, settings, updateOrderStatus } from '../../services/index.js'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'
import OrderPrint, { OrderLines, OrderTotals } from './OrderPrint.jsx'

const actionLabels = { PACKED: 'Mark packed', SHIPPED: 'Mark shipped', DELIVERED: 'Mark delivered' }

export default function OrderDetail() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([returns.options(id), products.list(), settings.get()]), [id])
  const query = useQuery(load)
  return <DataState query={query}>{([details, catalogue, store]) => details
    ? <OrderView key={id} initial={details.order} catalogue={catalogue} store={store} orderReturns={details.cases}
      hasReturnableItems={details.availableItems.some(item => item.availableQty > 0)} />
    : <NotFound title="Order not found" back="/orders" label="Back to orders" />
  }</DataState>
}

function OrderView({ initial, catalogue, store, orderReturns, hasReturnableItems }) {
  const [order, setOrder] = useState(initial)
  const [courier, setCourier] = useState(initial.courier)
  const [tracking, setTracking] = useState(initial.tracking)
  const [cancel, setCancel] = useState(false)
  const [reason, setReason] = useState('')
  const [printMode, setPrintMode] = useState('')
  const dispatch = useMutation()
  const cancellation = useMutation()
  const next = nextOrderStatus(order.status)
  const ship = next === 'SHIPPED'
  const guard = useUnsaved((ship && (courier !== order.courier || tracking !== order.tracking)) || (cancel && Boolean(reason)))
  const productsById = Object.fromEntries(catalogue.map(product => [product.id, product]))

  function print(mode) {
    flushSync(() => setPrintMode(mode))
    window.print()
    setPrintMode('')
  }

  return <>
    <div className="detail-heading no-print">
      <div>
        <Link className="inline-flex items-center gap-1 muted" to="/orders"><ArrowLeft size={14} /> Orders</Link>
        <div className="flex items-center gap-3 mt-2"><h2>{order.orderId}</h2><StatusBadge status={order.status} /></div>
        <p className="muted mt-1">Placed {displayDate(order.placedAt)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="button" type="button" onClick={() => print('invoice')}><Printer size={15} /> Print invoice</button>
        <button className="button" type="button" onClick={() => print('packing')}><Printer size={15} /> Print packing slip</button>
      </div>
    </div>
    <div className="detail-grid no-print">
      <div className="grid gap-4 content-start">
        <section className="card"><div className="card-heading"><h2>Items</h2></div>
          <OrderLines order={order} productsById={productsById} /><OrderTotals order={order} />
        </section>
        <FormSection title="Timeline">
          <ol className="timeline">{order.timeline.map((entry, index) => <li key={index}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><StatusBadge status={entry.status} /><time className="muted" dateTime={entry.at}>{displayDate(entry.at)}</time></div>
            {entry.detail && <p>{entry.detail}</p>}
          </li>)}</ol>
        </FormSection>
      </div>
      <div className="grid gap-4 content-start">
        <FormSection title="Shipping address">
          <address className="not-italic"><p className="font-bold">{order.customer}</p><p className="whitespace-pre-wrap">{order.address}</p><p>{order.city}</p></address>
        </FormSection>
        <FormSection title="Fulfilment">
          <form className="grid gap-3" noValidate onSubmit={event => {
            event.preventDefault()
            dispatch.run(() => updateOrderStatus(order.orderId, next, { courier, tracking }), 'Order marked ' + next.toLowerCase() + '.', setOrder)
          }}>
            {ship ? <>
              <FormField label="Courier" required error={dispatch.errors.courier}><input value={courier} onChange={event => setCourier(event.target.value)} /></FormField>
              <FormField label="Tracking number" required error={dispatch.errors.tracking}><input value={tracking} onChange={event => setTracking(event.target.value)} /></FormField>
            </> : <dl className="detail-values">
              <div><dt>Courier</dt><dd>{order.courier || '—'}</dd></div>
              <div><dt>Tracking number</dt><dd>{order.tracking || '—'}</dd></div>
            </dl>}
            {order.cancelReason && <p><strong>Cancellation reason</strong><br />{order.cancelReason}</p>}
            {(next || canCancel(order.status)) && <div className="flex items-center flex-wrap gap-2">
              {next && <button className="button primary" type="submit" disabled={dispatch.busy || cancellation.busy}>{dispatch.busy ? 'Saving…' : actionLabels[next]}</button>}
              {canCancel(order.status) && <button className="button" type="button" disabled={dispatch.busy} onClick={() => setCancel(true)}>Cancel order</button>}
            </div>}
          </form>
        </FormSection>
        {order.status === 'DELIVERED' && <FormSection title="Returns &amp; refunds" action={hasReturnableItems &&
          <Link className="button small" to={'/returns/new?order=' + encodeURIComponent(order.orderId)}>Start return</Link>
        }>
          {orderReturns.length ? <ul className="grid gap-2">{orderReturns.map(record => <li key={record.id}
            className="flex flex-wrap items-center justify-between gap-2">
            <Link className="text-link" to={'/returns/' + record.id}>{record.id}</Link>
            {record.refund && <span>{money(record.refund.amountPaise / 100)}</span>}
            <StatusBadge status={record.status} />
          </li>)}</ul> : <p className="muted">No return records for this order.</p>}
        </FormSection>}
      </div>
    </div>
    {cancel && <ConfirmDialog title="Cancel this order?" label="Confirm cancellation" busy={cancellation.busy} form="cancel-order-form"
      onCancel={() => { setCancel(false); setReason(''); cancellation.setErrors({}) }}>
      <p>Stock for the order items will be restored.</p>
      <form noValidate id="cancel-order-form" onSubmit={event => {
        event.preventDefault()
        cancellation.run(() => cancelOrder(order.orderId, reason), 'Order cancelled and stock restored.', saved => {
          setOrder(saved); setCancel(false); setReason('')
        })
      }}>
        <FormField label="Cancellation reason" required error={cancellation.errors.reason}><textarea value={reason} onChange={event => setReason(event.target.value)} /></FormField>
      </form>
    </ConfirmDialog>}
    <UnsavedDialog blocker={guard.blocker} />
    <OrderPrint mode={printMode || 'invoice'} order={order} productsById={productsById} store={store} />
  </>
}
