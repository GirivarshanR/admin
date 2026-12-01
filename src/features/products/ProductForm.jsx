import { useCallback, useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImageField from '../../components/ImageField.jsx'
import Select from '../../components/Select.jsx'
import TagInput from '../../components/TagInput.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { products, categories } from '../../services/index.js'
import { SIZES } from '../../utils/validate.js'
import { slugify, uniqueValue } from '../../utils/slug.js'

const blank = {
  name: '', slug: '', sku: '', description: '', category: '', color: '', price: '', mrp: '',
  stock: { S: 0, M: 0, L: 0, XL: 0 }, tags: [], images: [], status: 'draft'
}

export default function ProductForm() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([id ? products.get(id) : Promise.resolve(blank), categories.list(), products.list()]), [id])
  const query = useQuery(load)

  return <ScreenState key={id ?? 'new'} query={query}>{([product, groups, all]) => product
    ? <Editor key={id ?? 'new'} product={product} groups={groups} all={all} />
    : <NotFound title="Product not found" back="/products" label="Back to products" />
  }</ScreenState>
}

function Editor({ product, groups, all }) {
  const navigate = useNavigate()
  const initial = useRef({
    ...product,
    images: product.images.map((image, index) => ({ ...image, slot: index }))
  })
  const [draft, setDraft] = useState(initial.current)
  const [autoSlug, setAutoSlug] = useState(!product.id)
  const [cancel, setCancel] = useState(false)
  const [removeImage, setRemoveImage] = useState(null)
  const nextSlot = useRef(product.images.length)
  const mutation = useMutation()
  const errors = mutation.errors
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial.current)
  const guard = useUnsaved(dirty)
  const update = (key, value) => setDraft(previous => ({ ...previous, [key]: value }))
  const input = (key, label, options = {}) => <FormField label={label} required={options.required} error={errors[key]} hint={options.hint}>
    <input value={draft[key]} type={options.type ?? 'text'} step={options.step} min={options.min} onChange={event => {
      const value = event.target.value
      if (key === 'name' && autoSlug) {
        const slug = slugify(value)
        setDraft(previous => ({
          ...previous, name: value,
          slug: slug ? uniqueValue(slug, new Set(all.filter(row => row.id !== product.id).map(row => row.slug))) : ''
        }))
      } else {
        if (key === 'slug') setAutoSlug(!value)
        update(key, value)
      }
    }} />
  </FormField>

  return <>
    <form className="grid gap-4" noValidate onSubmit={event => {
      event.preventDefault()
      const status = event.nativeEvent.submitter?.value || 'draft'
      const value = { ...draft, status }
      const changes = Object.fromEntries(Object.entries(draft).filter(([key, input]) =>
        key !== 'stock' && JSON.stringify(input) !== JSON.stringify(initial.current[key])
      ))
      const changedSizes = SIZES.filter(size => String(draft.stock[size]) !== String(product.stock[size]))
      const stock = Object.fromEntries(changedSizes.map(size => [size, draft.stock[size]]))
      const expectedStock = Object.fromEntries(changedSizes.map(size => [size, product.stock[size]]))
      mutation.run(() => product.id ? products.update(product.id, { ...changes, stock, status }, expectedStock) : products.create(value),
        status === 'published' ? 'Product published.' : 'Draft saved.', () => { guard.allow(); navigate('/products') })
    }}>
      <FormSection title="Basics" action={<StatusBadge status={product.status} />}>
        <div className="form-grid">
          {input('name', 'Name', { required: true })}
          {input('slug', 'Slug', { required: true, hint: 'The product URL uses this slug.' })}
          {input('sku', 'SKU', { required: true })}
          {input('color', 'Colour')}
          <FormField label="Description" className="col-span-full" error={errors.description}><textarea value={draft.description} onChange={event => update('description', event.target.value)} /></FormField>
        </div>
      </FormSection>
      <FormSection title="Pricing"><div className="form-grid">
        {input('price', 'Price (Rs)', { required: true, type: 'number', step: '.01', min: '.01' })}
        {input('mrp', 'MRP (Rs)', { required: true, type: 'number', step: '.01', min: '.01' })}
      </div></FormSection>
      <FormSection title="Stock">
        <div className="form-grid four">{SIZES.map(size => <FormField key={size} label={'Size ' + size} required error={errors[size]}>
          <input type="number" min="0" step="1" value={draft.stock[size]} onChange={event => update('stock', { ...draft.stock, [size]: event.target.value })} />
        </FormField>)}</div>
      </FormSection>
      <FormSection title="Images" action={<button className="button small" type="button" disabled={draft.images.length >= 6}
        onClick={() => update('images', [...draft.images, { slot: nextSlot.current++, url: '', fileName: '' }])}><Plus size={15} /> Add image</button>}>
        <div className="grid gap-3">
          {!draft.images.length && <p className="muted">Add up to six images. The first image is the main image.</p>}
          {errors.images && <p className="field-error" role="alert">{errors.images}</p>}
          {draft.images.map((image, index) => <div key={image.slot} className="border border-border p-3">
            <div className="flex items-center justify-between gap-2 mb-2"><h3>{index === 0 ? 'Main image' : 'Image ' + (index + 1)}</h3>
              <button type="button" className="icon-button" aria-label={'Remove image ' + (index + 1)} onClick={() => setRemoveImage(image.slot)}><Trash2 size={15} /></button></div>
            <ImageField label={index === 0 ? 'Main image' : 'Image ' + (index + 1)} value={image}
              error={errors.images} onChange={value => update('images', draft.images.map(item => item.slot === image.slot ? { ...value, slot: item.slot } : item))} />
          </div>)}
        </div>
      </FormSection>
      <FormSection title="Organisation">
        <div className="form-grid">
          <FormField label="Category" required error={errors.category}>
            <Select options={[{value: '', label: 'Choose category'}, ...groups.map(group => ({value: group.slug, label: group.name}))]}
              value={draft.category} onChange={event => update('category', event.target.value)} />
          </FormField>
          <FormField label="Tags" hint="Press Enter or comma to add a tag."><TagInput value={draft.tags} onChange={value => update('tags', value)} /></FormField>
          {!groups.length && <p>No categories available. <Link to="/categories" className="text-link">Create a category</Link></p>}
        </div>
      </FormSection>
      <div className="form-actions mt-0">
        <button className="button" type="button" disabled={mutation.busy} onClick={() => setCancel(true)}>Cancel</button>
        <button className="button" type="submit" value="draft" disabled={mutation.busy}>Save draft</button>
        <button className="button primary" type="submit" value="published" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Publish'}</button>
      </div>
    </form>
    {cancel && <ConfirmDialog title="Cancel product editing?" label="Leave product form" onCancel={() => setCancel(false)} onConfirm={() => {
      guard.allow(); navigate('/products')
    }}><p>{dirty ? 'Your unsaved changes will be discarded.' : 'Return to the products list?'}</p></ConfirmDialog>}
    {removeImage !== null && <ConfirmDialog title="Remove this image?" label="Remove image" onCancel={() => setRemoveImage(null)}
      onConfirm={() => { update('images', draft.images.filter(image => image.slot !== removeImage)); setRemoveImage(null) }} />}
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
