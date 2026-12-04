import { useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import ArtworkGallery from '../../components/ArtworkGallery.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { designs, orders, products } from '../../services/index.js'
import { artworkFiles, saveArtwork } from '../../services/browserArtwork.js'
import { orderArtworkUrl, uploadOrderArtwork } from '../../services/operations.js'
import { money } from '../../utils/money.js'
import { localDate } from '../../utils/date.js'
import { checkFields, makeId, SIZES } from '../../utils/validate.js'
import { productSkus, variantPrice } from '../../utils/variants.js'
import { paymentMethods, sourceOptions } from './orderOptions.js'

const options = (label, values = []) => [{ value: '', label }, ...values]
const titleOf = { regular: 'Regular', custom: 'Custom print' }
const blankItem = () => ({
  key: makeId('line'), kind: 'regular', productId: '', variantId: '', size: '',
  qty: '1', price: '', designId: '', artworkId: '', artworkName: '', instructions: '', placement: '', images: []
})
const start = () => ({
  requestKey: makeId('manual'), source: '', sourceDetail: '', customer: '', phone: '',
  fulfilment: 'delivery', address: '', city: '', orderNote: '', paymentStatus: 'unpaid',
  paymentMethod: '', placedAt: localDate() + 'T' + new Date().toTimeString().slice(0, 5),
  discount: '0', shipping: '0', items: [blankItem()]
})
const paise = value => Math.round((Number(value) || 0) * 100)
const load = () => Promise.all([products.list(), designs.list()])

export default function OrderCreate() {
  const [params] = useSearchParams()
  const requestId = params.get('request') ?? ''
  return requestId ? <Navigate replace to={'/custom-requests/' + encodeURIComponent(requestId)} /> : <ManualOrder />
}

function ManualOrder() {
  const query = useQuery(load)
  return <ScreenState query={query}>{([catalogue, artwork]) => <OrderForm catalogue={catalogue} artwork={artwork} />}</ScreenState>
}

function OrderForm({ catalogue, artwork }) {
  const navigate = useNavigate()
  const [initial] = useState(start)
  const [draft, setDraft] = useState(initial)
  const created = useRef(null)
  const save = useMutation()
  const upload = useMutation()
  const guard = useUnsaved(draft !== initial)
  const disabled = save.busy || upload.busy || Boolean(created.current)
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
    save.run(async () => {
      if (!created.current) {
        checkFields(Object.fromEntries(draft.items.flatMap((item, index) => item.kind === 'custom' && !item.placement.trim()
          ? [['items.' + index + '.placement', 'Enter a design placement.']] : [])))
        const items = []
        for (const { key, artworkName, images, placement, ...item } of draft.items) {
          if (item.kind === 'custom') {
            if (!item.designId && !item.artworkId && images.length) {
              const primary = await uploadOrderArtwork(images[0].file)
              item.artworkId = primary.id
              updateItem(key, { artworkId: primary.id, artworkName: primary.name })
            }
            item.instructions = ['Placement: ' + placement.trim(), item.instructions.trim()].filter(Boolean).join('\n')
          }
          items.push(item)
        }
        created.current = await orders.create({ ...draft, items, placedAt: Number.isNaN(date.getTime()) ? '' : date.toISOString() })
      }
      for (const [index, item] of draft.items.entries()) {
        const extras = item.designId ? item.images : item.images.slice(1)
        if (item.kind === 'custom' && extras.length) await saveArtwork('order:' + created.current.orderId + ':' + index, extras)
      }
      return created.current
    }, 'Order created.', order => {
      guard.allow()
      navigate('/orders/' + order.orderId, { replace: true })
    })
  }

  return <>
    <form className="grid gap-4" onSubmit={submit} noValidate>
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
            catalogue={catalogue} artwork={artwork} errors={save.errors} update={changes => updateItem(line.key, changes)}
            addImages={files => upload.run(() => artworkFiles(files, 5, ['image/png', 'image/jpeg', 'image/webp']), 'Artwork added.', images =>
              updateItem(line.key, { images: [...line.images, ...images] }))}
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
        <button className="button primary" type="submit" disabled={save.busy || upload.busy}>{save.busy ? 'Saving…' : created.current ? 'Finish saving order' : 'Create order'}</button>
      </div>
    </form>
    <UnsavedDialog blocker={guard.blocker} />
  </>
}

function OrderItem({ line, index, catalogue, artwork, errors, update, addImages, remove }) {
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
  const design = artwork.find(item => item.id === line.designId)
  const matching = catalogue.filter(item => item.id === line.productId || [item.name, item.id, ...productSkus(item)].join(' ').toLowerCase().includes(search.trim().toLowerCase()))

  return <article className="grid gap-3 border border-border p-3" aria-label={'Item ' + (index + 1)}>
    <div className="flex items-center justify-between gap-2">
      <h3>Item {index + 1}</h3>
      {remove && <button className="icon-button" type="button" aria-label={'Remove item ' + (index + 1)} onClick={remove}><X size={16} /></button>}
    </div>
    <div className="form-grid">
      {select('kind', 'Item type', Object.entries(titleOf).map(([value, label]) => ({ value, label })), kind => update({ kind }))}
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
    {line.kind === 'custom' && <div className="grid gap-3">
      {select('designId', 'Saved design', options('Choose a design', artwork.map(row => ({ value: row.id, label: row.name }))), designId =>
        update(designId ? { designId, artworkId: '', artworkName: '' } : { designId }), false)}
      <FormField label="Design placement" required error={fieldError('placement')}>
        <input value={line.placement} onChange={event => update({ placement: event.target.value })} placeholder="For example, front chest or back" />
      </FormField>
      <FormField label="Upload customer artwork" error={fieldError('artwork')} hint="JPG, PNG, or WEBP up to 5 MB each. Additional files stay in this browser.">
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={event => {
          if (event.target.files.length) addImages(Array.from(event.target.files))
          event.target.value = ''
        }} />
      </FormField>
      {line.images.length > 0 && <ArtworkGallery images={line.images} onRemove={index => update({
        images: line.images.filter((_, position) => position !== index), ...(!index && !line.designId && { artworkId: '', artworkName: '' })
      })} />}
      {(line.artworkId || design) && <div className="flex items-center gap-2">
        <ImagePreview src={line.artworkId ? orderArtworkUrl(line.artworkId) : design.imageUrl} alt="Print artwork" />
        <span className="break-words">{line.artworkName || design?.name}</span>
      </div>}
      <FormField label="Print instructions" error={fieldError('instructions')}>
        <textarea value={line.instructions} maxLength={2000} onChange={event => update({ instructions: event.target.value })} />
      </FormField>
    </div>}
  </article>
}
