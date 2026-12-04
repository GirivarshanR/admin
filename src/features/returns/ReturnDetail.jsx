import { useCallback, useId, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import ArtworkGallery from '../../components/ArtworkGallery.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DesignReference from '../../components/DesignReference.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { categories, orders, products, returns } from '../../services/index.js'
import { loadDesignNumbers } from '../../services/adminDetails.js'
import { customOrderPath } from '../../services/customDrafts.js'
import { customReturns } from '../../services/customReturns.js'
import { variantImage, variantMrp } from '../../utils/variants.js'
import { orderItemDesign } from '../orders/OrderItems.jsx'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'
import { itemVariant } from './ReturnCreate.jsx'

const actions = {
  reject: { title: 'Reject this return?', label: 'Reject return', notice: 'Return rejected.' },
  receive: { title: 'Mark items as received?', label: 'Confirm receipt', notice: 'Returned items received.' },
  refund: { title: 'Record a demo refund?', label: 'Confirm demo refund', notice: 'Demo refund recorded.' }
}

export default function ReturnDetail({ local = false }) {
  const { id } = useParams()
  const load = useCallback(async () => {
    const record = local ? (await customReturns.list()).find(entry => entry.id === id) : await returns.get(id)
    if (!record) return [null]
    if (local) {
      const [details, groups] = await Promise.all([customReturns.options(record.orderId), categories.list()])
      return [details?.cases.find(entry => entry.id === id), details?.order, [], groups, {}]
    }
    return Promise.all([record, orders.get(record.orderId), products.list(), categories.list(), loadDesignNumbers()])
  }, [id, local])
  const query = useQuery(load)

  return <ScreenState query={query}>{([record, order, catalogue, groups, numbers]) => record
    ? <ReturnView key={id} record={record} order={order} catalogue={catalogue} groups={groups} numbers={numbers}
      onSaved={saved => query.replace(([, ...details]) => [saved, ...details])} />
    : <NotFound title="Return not found" back="/returns" label="Back to returns" />
  }</ScreenState>
}

function ReturnView({ record, order, catalogue, groups, numbers, onSaved }) {
  const [action, setAction] = useState('')
  const [reason, setReason] = useState('')
  const [restock, setRestock] = useState([])
  const [amount, setAmount] = useState('')
  const formId = useId()
  const mutation = useMutation()
  const guard = useUnsaved(Boolean(action))
  const actionInfo = actions[action]
  const maximum = record.maxRefundPaise / 100
  const quoteMissing = record.local && order?.total == null
  const close = () => setAction('')

  function open(next) {
    setReason('')
    setRestock([])
    setAmount(String(maximum))
    mutation.setErrors({})
    setAction(next)
  }

  function submitAction() {
    const operations = {
      reject: () => record.local ? customReturns.reject(record.orderId, record.id, reason) : returns.reject(record.id, reason),
      receive: () => record.local ? customReturns.receive(record.orderId, record.id) : returns.receive(record.id, restock),
      refund: () => record.local ? customReturns.refund(record.orderId, record.id, amount) : returns.refund(record.id, amount)
    }
    mutation.run(operations[action], actionInfo.notice, saved => { onSaved(saved); close() })
  }

  return <>
    <div className="detail-heading">
      <div>
        <Link className="inline-flex items-center gap-1 muted" to="/returns"><ArrowLeft size={14} /> Returns &amp; Refunds</Link>
        <div className="mt-2 flex items-center gap-3"><h2>{record.id}</h2><StatusBadge status={record.status} /></div>
        <p className="muted mt-1">{record.customer} · <Link className="text-link"
          to={record.local ? customOrderPath(record.orderId) : '/orders/' + record.orderId}>{record.orderId}</Link>
          {record.local && ' · This browser only'}</p>
      </div>
    </div>
    <div className="detail-grid">
      <div className="grid content-start gap-4">
        <FormSection title="Returned items">
          <div className="table-scroll" role="region" aria-label="Returned items" tabIndex={0}>
            <table>
              <thead><tr>{['Image', 'Product', 'SKU', 'Category', 'Design ID', 'Unit price', 'Current MRP', 'Quantity'].map(column =>
                <th key={column} scope="col">{column}</th>)}</tr></thead>
              <tbody>{record.items.map(item => {
                const original = order?.items[item.lineIndex]
                const product = catalogue.find(row => row.id === item.productId)
                const variant = product?.variants.find(row => row.id === item.variantId)
                const category = original?.category || product?.category
                const price = original?.price
                const mrp = product && (variant ? variantMrp(product, variant) : product.mrp)
                return <tr key={item.lineIndex}>
                  <td><ImagePreview src={product && (variant || product.variants[0]) ? variantImage(product, variant ?? product.variants[0]) : product?.imageUrl} alt="" /></td>
                  <td>{product ? <Link className="table-link" to={'/products/' + encodeURIComponent(product.id)}>{item.name}</Link> : item.name}
                    <small className="block muted">{[item.color, item.size, item.restocked && 'Restocked'].filter(Boolean).join(' · ')}</small></td>
                  <td>{item.sku || '—'}</td>
                  <td>{groups.find(group => group.slug === category)?.name || category || '—'}</td>
                  <td><DesignReference id={orderItemDesign(original ?? item, product)} numbers={numbers} /></td>
                  <td>{price == null ? '—' : money(price)}</td><td>{mrp == null ? '—' : money(mrp)}</td><td>{item.qty}</td>
                </tr>
              })}</tbody>
            </table>
          </div>
          {record.local && <div className="mt-3"><ArtworkGallery images={order.items[0].custom.images} /></div>}
          <p className="mt-3 whitespace-pre-wrap break-words"><strong>Return reason</strong><br />{record.reason}</p>
        </FormSection>
        <FormSection title="Timeline">
          <ol className="timeline">{record.timeline.map(entry => <li key={entry.status}>
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={entry.status} /><time className="muted" dateTime={entry.at}>{displayDate(entry.at)}</time></div>
            {entry.detail && <p>{entry.detail}</p>}
          </li>)}</ol>
        </FormSection>
      </div>
      <div className="grid content-start gap-4">
        <FormSection title="Refund">
          <dl className="detail-values">
            <div><dt>Refundable item amount</dt><dd>{quoteMissing ? 'No valid quote saved' : money(maximum)}</dd></div>
            {record.refund && <>
              <div><dt>Recorded amount</dt><dd>{money(record.refund.amountPaise / 100)}</dd></div>
              <div><dt>Demo reference</dt><dd>{record.refund.reference}</dd></div>
            </>}
          </dl>
          {record.status === 'RECEIVED' && <div className="form-actions">
            <button className="button primary" type="button" disabled={quoteMissing} onClick={() => open('refund')}>Record demo refund</button>
          </div>}
        </FormSection>
        {['REQUESTED', 'APPROVED'].includes(record.status) && <FormSection title="Return actions">
          <div className="flex flex-wrap gap-2">
            {record.status === 'REQUESTED' ? <button className="button primary" type="button" disabled={mutation.busy}
              onClick={() => mutation.run(() => record.local ? customReturns.approve(record.orderId, record.id) : returns.approve(record.id),
                'Return approved.', onSaved)}>Approve return</button>
              : <button className="button primary" type="button" onClick={() => open('receive')}>Mark received</button>}
            <button className="button" type="button" disabled={mutation.busy} onClick={() => open('reject')}>Reject return</button>
          </div>
        </FormSection>}
      </div>
    </div>
    {actionInfo && <ConfirmDialog title={actionInfo.title} label={actionInfo.label} busy={mutation.busy}
      form={formId} onCancel={close}>
      <form id={formId} className="grid gap-3" noValidate onSubmit={event => { event.preventDefault(); submitAction() }}>
        {action === 'reject' && <FormField label="Rejection reason" required error={mutation.errors.reason}>
          <textarea value={reason} disabled={mutation.busy} onChange={event => setReason(event.target.value)} />
        </FormField>}
        {action === 'receive' && record.local && <p>Confirm receipt of the custom print.</p>}
        {action === 'receive' && !record.local && <>
          <p>Select the received items that can be returned to stock.</p>
          {record.items.map(item => <label className="flex items-start gap-2" key={item.lineIndex}>
            <input className="mt-0.5" type="checkbox" checked={restock.includes(item.lineIndex)} disabled={mutation.busy}
              onChange={event => {
                const selected = event.target.checked
                setRestock(previous => selected ? [...previous, item.lineIndex] : previous.filter(index => index !== item.lineIndex))
              }} />
            <span>Restock {item.qty} × {item.name}<small className="block muted">{itemVariant(item)}</small></span>
          </label>)}
        </>}
        {action === 'refund' && <FormField label="Demo refund amount (Rs)" required error={mutation.errors.amount}
          hint={'Maximum ' + money(maximum) + '. This records a refund in the demo.'}>
          <input type="number" min={maximum ? '.01' : '0'} max={maximum} step=".01"
            value={amount} disabled={mutation.busy} onChange={event => setAmount(event.target.value)} />
        </FormField>}
      </form>
    </ConfirmDialog>}
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
