import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { orders, products } from '../../services/index.js'
import { money } from '../../utils/money.js'
import { localDate } from '../../utils/date.js'
import { makeId, SIZES } from '../../utils/validate.js'
import { productSkus, variantPrice } from '../../utils/variants.js'
import { paymentMethods, sourceOptions } from './orderOptions.js'

const options = (label, values = []) => [{ value: '', label }, ...values]
const blankItem = () => ({
  key: makeId('line'), kind: 'regular', productId: '', variantId: '', size: '',
  qty: '1', price: ''
})
const start = () => ({
  requestKey: makeId('manual'), source: '', sourceDetail: '', customer: '', phone: '',
  fulfilment: 'delivery', address: '', city: '', orderNote: '', paymentStatus: 'unpaid',
  paymentMethod: '', placedAt: localDate() + 'T' + new Date().toTimeString().slice(0, 5),
  discount: '0', shipping: '0', items: [blankItem()]
})
const paise = value => Math.round((Number(value) || 0) * 100)
const load = products.list

export default function OrderCreate() {
  const [params] = useSearchParams()
  const requestId = params.get('request') ?? ''
  return requestId ? <Navigate replace to={'/custom-requests/' + encodeURIComponent(requestId)} /> : <ManualOrder />
}

function ManualOrder() {
  const query = useQuery(load)
  return <ScreenState query={query}>{catalogue => <OrderForm catalogue={catalogue} />}</ScreenState>
}

function OrderForm({ catalogue }) {
  const navigate = useNavigate()
  const [initial] = useState(start)
  const [draft, setDraft] = useState(initial)
  const save = useMutation()
  const guard = useUnsaved(draft !== initial)
  const disabled = save.busy
  const set = (field, value) => setDraft(previous => ({ ...previous, [field]: value }))
  const updateItem = (key, changes) => setDraft(previous => ({
    ...previous, items: previous.items.map(line => line.key === key ? { ...line, ...changes } : line)
  }))
  const totalPaise = draft.items.reduce((sum, line) => sum + paise(line.price) * (Number(line.qty) || 0), 0)
  const shipping = draft.fulfilment === 'delivery' ? paise(draft.shipping) : 0
  const feeMethods = draft.fulfilment === 'delivery' ? paymentMethods : paymentMethods.filter(option => option.value !== 'cod')
  const shippingOrder = draft.fulfilment === 'delivery'

  function textField(name, label, { required, type = 'text', ...props } = {}) {
    return <FormField label={label} required={required} error={save.errors[name]}>
      <input type={type} value={draft[name]} onChange={event => set(name, event.target.value)} {...props} />
    </FormField>
  }

  function selectField(name, label, entries, required = false) {
    return <FormField label={label} required={required} error={save.errors[name]}>
      <Select options={entries} value={draft[name]} onChange={event => set(name, event.target.value)} />
    </FormField>
  }

  function submit(event) {
    event.preventDefault()
    const date = new Date(draft.placedAt)
    save.run(() => orders.create({ ...draft, items: draft.items.map(({ key, ...item }) => item),
      placedAt: Number.isNaN(date.getTime()) ? '' : date.toISOString() }), 'Order created.', order => {
      guard.allow()
      navigate('/orders/' + order.orderId, { replace: true })
    })
  }

  return <>
    <form className="grid gap-4" onSubmit={submit} noValidate>
      <div><Link className="button" to="/orders/custom-drafts/new">New custom draft</Link></div>
      <fieldset className="grid gap-4" disabled={disabled}>
        <FormSection title="Customer and order">
          <div className="form-grid">
            {textField('customer', 'Customer name', { required: true, maxLength: 160 })}
            {textField('phone', 'Phone', { required: shippingOrder, type: 'tel', maxLength: 20 })}
            {selectField('source', 'Source channel', options('Choose a source', sourceOptions), true)}
            {draft.source === 'other' && textField('sourceDetail', 'Source name', { required: true, maxLength: 80 })}
            {textField('placedAt', 'Order date and time', { required: true, type: 'datetime-local' })}
            <FormField label="Fulfilment" required error={save.errors.fulfilment}>
              <Select options={[{ value: 'delivery', label: 'Delivery' }, { value: 'pickup', label: 'Pickup' }]}
                value={draft.fulfilment} onChange={event => setDraft(previous => ({
                  ...previous, fulfilment: event.target.value,
                  paymentMethod: event.target.value === 'pickup' && previous.paymentMethod === 'cod' ? '' : previous.paymentMethod
                }))} />
            </FormField>
            {shippingOrder && textField('city', 'City', { required: true, maxLength: 100 })}
          </div>
          {shippingOrder && <FormField className="mt-3" label="Shipping address" required error={save.errors.address}>
            <textarea value={draft.address} maxLength={500} onChange={event => set('address', event.target.value)} />
          </FormField>}
          <FormField className="mt-3" label="Internal order note" error={save.errors.orderNote}>
            <textarea value={draft.orderNote} maxLength={2000} onChange={event => set('orderNote', event.target.value)} />
          </FormField>
        </FormSection>
        <FormSection title="Items" action={<button className="button" type="button" disabled={disabled || draft.items.length >= 100}
          onClick={() => setDraft(previous => ({ ...previous, items: [...previous.items, blankItem()] }))}><Plus size={16} /> Add item</button>}>
          {save.errors.items && <p className="field-error" role="alert">{save.errors.items}</p>}
          <div className="grid gap-3">{draft.items.map((line, index) => <OrderItem key={line.key} line={line} index={index}
            catalogue={catalogue} errors={save.errors} update={changes => updateItem(line.key, changes)}
            remove={draft.items.length === 1 ? null : () =>
              setDraft(previous => ({ ...previous, items: previous.items.filter(item => item.key !== line.key) }))} />)}</div>
        </FormSection>
        <FormSection title="Totals and payment">
          <div className="form-grid">
            {textField('discount', 'Discount (Rs)', { type: 'number', step: '.01', min: 0 })}
            {shippingOrder && textField('shipping', 'Shipping (Rs)', { type: 'number', step: '.01', min: 0 })}
            {selectField('paymentStatus', 'Payment status', [{ value: 'unpaid', label: 'Unpaid' }, { value: 'paid', label: 'Paid' }], true)}
            {selectField('paymentMethod', 'Payment method', feeMethods, draft.paymentStatus === 'paid')}
          </div>
          <dl className="order-totals mt-4">
            <div><dt>Subtotal</dt><dd>{money(totalPaise / 100)}</dd></div>
            <div><dt>Total</dt><dd>{money((totalPaise - paise(draft.discount) + shipping) / 100)}</dd></div>
          </dl>
        </FormSection>
      </fieldset>
      <div className="form-actions">
        <Link to="/orders" className="button">Cancel</Link>
        <button className="button primary" type="submit" disabled={save.busy}>{save.busy ? 'Saving…' : 'Create order'}</button>
      </div>
    </form>
    <UnsavedDialog blocker={guard.blocker} />
  </>
}

function OrderItem({ line, index, catalogue, errors, update, remove }) {
  const [search, setSearch] = useState('')
  const product = catalogue.find(item => item.id === line.productId)
  const variant = product?.variants.find(item => item.id === line.variantId)
  const fieldError = name => errors['items.' + index + '.' + name]
  const select = (field, label, values, onChange, required = true) => <FormField label={label} required={required} error={fieldError(field)}>
    <Select options={values} value={line[field]} onChange={event => onChange(event.target.value)} />
  </FormField>
  const chooseProduct = id => {
    const next = catalogue.find(item => item.id === id)
    const colour = next?.variants.length === 1 ? next.variants[0] : null
    update({ productId: id, variantId: colour?.id ?? '', size: '', price: next ? String(colour ? variantPrice(next, colour) : next.price) : '' })
  }
  const chooseColour = id => {
    const next = product?.variants.find(item => item.id === id)
    update({ variantId: id, size: '', price: next ? String(variantPrice(product, next)) : '' })
  }
  const matching = catalogue.filter(item => item.id === line.productId || [item.name, item.id, ...productSkus(item)].join(' ').toLowerCase().includes(search.trim().toLowerCase()))

  return <article className="grid gap-4 rounded-lg border border-border p-4" aria-label={'Item ' + (index + 1)}>
    <div className="flex items-center justify-between gap-2">
      <h3>Item {index + 1}</h3>
      {remove && <button className="icon-button" type="button" aria-label={'Remove item ' + (index + 1)} onClick={remove}><X size={16} /></button>}
    </div>
    <div className="form-grid">
      <FormField label="Search products" hint="Search by name, product ID, or SKU.">
        <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
      </FormField>
      {select('productId', 'Product', options(matching.length ? 'Choose a product' : 'No matching products', matching.map(row => ({ value: row.id, label: row.name + ' · ' + row.sku }))), chooseProduct)}
      {select('variantId', 'Colour', options('Choose a colour', (product?.variants ?? []).map(row => ({ value: row.id, label: row.color }))), chooseColour)}
      {select('size', 'Size', options('Choose a size', SIZES.map(size => ({
        value: size, label: variant ? size + ' · ' + variant.stock[size] + ' in stock' : size
      }))), size => update({ size }))}
      <FormField label="Quantity" required error={fieldError('qty')}>
        <input type="number" min="1" max="10000" step="1" value={line.qty} onChange={event => update({ qty: event.target.value })} />
      </FormField>
      <FormField label="Unit price (Rs)" required error={fieldError('price')}>
        <input type="number" min="0" step=".01" value={line.price} onChange={event => update({ price: event.target.value })} />
      </FormField>
    </div>
  </article>
}
