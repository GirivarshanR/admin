import { useCallback, useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImageField from '../../components/ImageField.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import Select from '../../components/Select.jsx'
import TagInput from '../../components/TagInput.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { products, categories, designs } from '../../services/index.js'
import { SIZES } from '../../utils/validate.js'
import { slugify, uniqueValue } from '../../utils/slug.js'
import { nextProductSku } from '../../utils/sku.js'

const blank = {
  name: '', slug: '', sku: '', description: '', category: '', designId: null, color: '', price: '', mrp: '',
  stock: { S: 0, M: 0, L: 0, XL: 0 }, tags: [], images: [], status: 'draft'
}

const standardColours = [
  'Beige', 'Black', 'Blue', 'Brown', 'Cream', 'Green', 'Grey', 'Maroon',
  'Navy', 'Olive', 'Orange', 'Pink', 'Purple', 'Red', 'White', 'Yellow'
]

export default function ProductForm() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([
    id ? products.get(id) : Promise.resolve(blank), categories.list(), products.list(), designs.list()
  ]), [id])
  const query = useQuery(load)

  return <ScreenState key={id ?? 'new'} query={query}>{([product, groups, all, artwork]) => product
    ? <Editor key={id ?? 'new'} product={product} groups={groups} all={all} artwork={artwork} />
    : <NotFound title="Product not found" back="/products" label="Back to products" />
  }</ScreenState>
}

function Editor({ product, groups, all, artwork }) {
  const navigate = useNavigate()
  const initial = useRef({
    ...product,
    images: product.images.map((image, index) => ({ ...image, slot: index }))
  })
  const [draft, setDraft] = useState(initial.current)
  const [autoSlug, setAutoSlug] = useState(!product.id)
  const [priceOverridden, setPriceOverridden] = useState(false)
  const [skuOverridden, setSkuOverridden] = useState(false)
  const [cancel, setCancel] = useState(false)
  const [removeImage, setRemoveImage] = useState(null)
  const nextSlot = useRef(product.images.length)
  const mutation = useMutation()
  const errors = mutation.errors
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial.current)
  const guard = useUnsaved(dirty)
  const colours = [...new Set([...standardColours, ...all.map(row => row.color), product.color])]
    .filter(Boolean).sort((a, b) => a.localeCompare(b))
  const canGenerateSku = !product.id && Boolean(groups.find(group => group.slug === draft.category)?.skuPrefix)
  const selectedDesign = artwork.find(design => design.id === draft.designId)
  const designOptions = [...artwork].sort((a, b) => a.name.localeCompare(b.name))
    .map(design => ({ value: design.id, label: design.name }))
  const update = (key, value) => setDraft(previous => ({ ...previous, [key]: value }))

  function selectCategory(category) {
    const group = groups.find(item => item.slug === category)
    setDraft(previous => ({
      ...previous,
      category,
      price: product.id || priceOverridden ? previous.price : group?.defaultPrice ?? '',
      sku: product.id || skuOverridden ? previous.sku : nextProductSku(group?.skuPrefix, all)
    }))
  }

  const input = (key, label, options = {}) => <FormField label={label} required={options.required} error={errors[key]} hint={options.hint}>
    <input value={draft[key]} type={options.type ?? 'text'} step={options.step} min={options.min} onChange={event => {
      const value = event.target.value
      if (key === 'price') setPriceOverridden(value !== '')
      if (key === 'sku') setSkuOverridden(value !== '')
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
      const value = { ...draft, status, sku: skuOverridden ? draft.sku : '' }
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
          {input('sku', 'SKU', {
            required: !canGenerateSku,
            hint: product.id ? undefined : 'Generated from the category’s SKU prefix when available. You can enter your own.'
          })}
          <FormField label="Colour" error={errors.color}>
            <Select options={[{value: '', label: 'Choose colour'}, ...colours]} value={draft.color}
              onChange={event => update('color', event.target.value)} />
          </FormField>
          <FormField label="Description" className="col-span-full" error={errors.description}><textarea value={draft.description} onChange={event => update('description', event.target.value)} /></FormField>
        </div>
      </FormSection>
      <FormSection title="Pricing"><div className="form-grid">
        <FormField label="Category" className="col-span-full" required error={errors.category}>
          <Select options={[{value: '', label: 'Choose category'}, ...groups.map(group => ({value: group.slug, label: group.name}))]}
            value={draft.category} onChange={event => selectCategory(event.target.value)} />
        </FormField>
        {!groups.length && <p className="col-span-full">No categories available. <Link to="/categories" className="text-link">Create a category</Link></p>}
        {input('price', 'Price (Rs)', {
          required: true, type: 'number', step: '.01', min: '.01',
          hint: product.id ? undefined : 'Starts with the category’s default price when available. You can change it.'
        })}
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
          <div className="grid content-start gap-2">
            <FormField label="Print design" error={errors.designId}>
              <Select options={[{ value: '', label: 'No design' }, ...designOptions]} value={draft.designId ?? ''}
                onChange={event => update('designId', event.target.value || null)} />
            </FormField>
            {!artwork.length && <p className="muted">No print designs yet. <Link className="text-link" to="/designs">Open Designs</Link></p>}
            {selectedDesign?.imageUrl && <ImagePreview className="editor-thumb" src={selectedDesign.imageUrl}
              alt={selectedDesign.name + ' print artwork'} />}
            {selectedDesign?.imageFileName && <small className="muted">{selectedDesign.imageFileName}</small>}
          </div>
          <FormField label="Tags" hint="Press Enter or comma to add a tag."><TagInput value={draft.tags} onChange={value => update('tags', value)} /></FormField>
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
