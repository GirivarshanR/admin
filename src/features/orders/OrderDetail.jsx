import { useCallback, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useParams } from 'react-router-dom'
import DataState, { NotFound } from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import Select from '../../components/Select.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import Timeline from '../../components/Timeline.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { cancelOrder, categories, designs, products, recordOrderPayment, returns, settings } from '../../services/index.js'
import { loadDesignNumbers } from '../../services/adminDetails.js'
import { money } from '../../utils/money.js'
import OrderPrint from './OrderPrint.jsx'
import OrderItems from './OrderItems.jsx'
import OrderArtworkSection from './OrderArtworkSection.jsx'
import OrderCustomerCard from './OrderCustomerCard.jsx'
import OrderFulfilmentCard from './OrderFulfilmentCard.jsx'
import OrderHeader from './OrderHeader.jsx'
import OrderNotesCard from './OrderNotesCard.jsx'
import OrderOverviewCards from './OrderOverviewCards.jsx'
import OrderPaymentCard from './OrderPaymentCard.jsx'
import OrderPriceSummary from './OrderPriceSummary.jsx'
import OrderProgressStepper from './OrderProgressStepper.jsx'
import { paymentMethods } from './orderOptions.js'

export default function OrderDetail() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([returns.options(id), products.list(), settings.get(), categories.list(), loadDesignNumbers(), designs.list()]), [id])
  const query = useQuery(load)
  return <DataState query={query}>{([details, catalogue, store, groups, numbers, designCatalogue]) => details
    ? <OrderView key={id} initial={details.order} catalogue={catalogue} store={store} orderReturns={details.cases} groups={groups} numbers={numbers}
      designCatalogue={designCatalogue} hasReturnableItems={details.availableItems.some(item => item.availableQty > 0)} />
    : <NotFound title="Order not found" back="/orders" label="Back to orders" />
  }</DataState>
}

export function OrderView({ initial, catalogue, store, orderReturns, hasReturnableItems, groups, numbers, designCatalogue }) {
  const [order, setOrder] = useState(initial)
  const [cancel, setCancel] = useState(false)
  const [reason, setReason] = useState('')
  const [paying, setPaying] = useState(false)
  const [method, setMethod] = useState(initial.paymentMethod || '')
  const [printMode, setPrintMode] = useState('')
  const cancellation = useMutation()
  const payment = useMutation()
  const pickup = order.fulfilment === 'pickup'
  const guard = useUnsaved(cancel && Boolean(reason))
  const productsById = Object.fromEntries(catalogue.map(product => [product.id, product]))
  const designsById = Object.fromEntries((designCatalogue || []).map(design => [design.id, design]))
  const categoryNames = Object.fromEntries(groups.map(group => [group.slug, group.name]))

  function print(mode) {
    flushSync(() => setPrintMode(mode))
    window.print()
    setPrintMode('')
  }

  return <>
    <OrderHeader order={order} onPrint={print} onCancel={() => setCancel(true)} cancelling={cancellation.busy} />
    <div className="no-print">
      <OrderOverviewCards order={order} />
      <OrderProgressStepper order={order} />
    </div>
    <div className="detail-grid no-print mt-4">
      <div className="grid gap-4 content-start">
        <section className="card"><div className="card-heading"><h2>Items</h2></div>
          <OrderItems order={order} productsById={productsById} categoryNames={categoryNames} numbers={numbers} />
        </section>
        <OrderArtworkSection order={order} productsById={productsById} designsById={designsById} />
        <FormSection title="Order Timeline"><Timeline entries={order.timeline} /></FormSection>
        <OrderNotesCard order={order} onUpdated={setOrder} />
      </div>
      <div className="grid gap-4 content-start">
        <OrderCustomerCard order={order} />
        <OrderPriceSummary order={order} />
        <OrderPaymentCard order={order} onPay={() => setPaying(true)} />
        <OrderFulfilmentCard order={order} onUpdated={setOrder} />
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
    {paying && <ConfirmDialog title="Mark this order paid?" label="Confirm payment record" busy={payment.busy}
      form="record-order-payment" onCancel={() => { setPaying(false); payment.setErrors({}) }}>
      <form id="record-order-payment" noValidate onSubmit={event => {
        event.preventDefault()
        payment.run(() => recordOrderPayment(order.orderId, { paymentMethod: method }), 'Payment recorded.', saved => {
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
    <OrderPrint mode={printMode || 'invoice'} order={order} productsById={productsById} store={store} />
  </>
}
