import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import Select from '../../components/Select.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { products, categories, collections, designs } from '../../services/index.js'
import { SIZES } from '../../utils/validate.js'
import { slugify, uniqueValue } from '../../utils/slug.js'
import { nextProductSku } from '../../utils/sku.js'
import { productSkus } from '../../utils/variants.js'
import ProductGallery from './ProductGallery.jsx'
import ProductVariants, { blankVariant } from './ProductVariants.jsx'

const blank = {
  name: '', slug: '', sku: '', description: '', category: '', designId: null, price: '', mrp: '',
  tags: [], images: [], variants: [], status: 'draft'
}

const standardColours = [
  'Beige', 'Black', 'Blue', 'Brown', 'Cream', 'Green', 'Grey', 'Maroon',
  'Navy', 'Olive', 'Orange', 'Pink', 'Purple', 'Red', 'White', 'Yellow'
]

// Matches the storefront's shop-page tag filter (storefront/src/services/
// productService.js's SHOP_SECTION_TAGS + FilterPanel.jsx's Print entry),
// minus "offers" — that one isn't a stored tag, it's computed automatically
// from price vs mrp, so there's nothing to pick here for it.
const PRODUCT_TAGS = [
  ['new', 'New Arrivals'],
  ['bestseller', 'Best Sellers'],
  ['trending', 'Trending Now'],
  ['featured', 'Featured Products'],
  ['limited-edition', 'Limited Edition'],
  ['back-in-stock', 'Back in Stock'],
  ['print', 'Print'],
]

function editorProduct(product) {
  const withSlots = images => images.map((image, index) => ({ ...image, slot: index }))
  return { ...product, images: withSlots(product.images),
    variants: product.id ? product.variants.map(variant => ({ ...variant, images: withSlots(variant.images) })) : [blankVariant()] }
}

export default function ProductForm() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([
    id ? products.get(id) : Promise.resolve(blank), categories.list(), products.list(), designs.list(), collections.list()
  ]), [id])
  const query = useQuery(load)

  return <ScreenState key={id ?? 'new'} query={query}>{([product, groups, all, artwork, allCollections]) => product
    ? <Editor key={id ?? 'new'} product={product} groups={groups} all={all} artwork={artwork} allCollections={allCollections} />
    : <NotFound title="Product not found" back="/products" label="Back to products" />
  }</ScreenState>
}

function Editor({ product, groups, all, artwork, allCollections }) {
  const navigate = useNavigate()
  const initial = useRef(null)
  if (!initial.current) initial.current = editorProduct(product)
  const [selectedCollections, setSelectedCollections] = useState(() => allCollections.filter(group => group.productIds.includes(product.id)).map(group => group.slug))
  const savedCollections = useRef(new Set(selectedCollections))
  const [draft, setDraft] = useState(initial.current)
  const [autoSlug, setAutoSlug] = useState(!product.id)
  const [priceOverridden, setPriceOverridden] = useState(false)
  const [skuOverridden, setSkuOverridden] = useState(false)
  const [cancel, setCancel] = useState(false)
  const mrp = !product.id && draft.mrp === '' ? draft.price : draft.mrp
  const mutation = useMutation()
  const errors = mutation.errors
  const collectionChanged = slug => selectedCollections.includes(slug) !== savedCollections.current.has(slug)
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial.current) || allCollections.some(group => collectionChanged(group.slug))
  const guard = useUnsaved(dirty)
  const colours = [...new Set([...standardColours, ...all.flatMap(row => row.variants.map(variant => variant.color))])]
    .filter(Boolean).sort((a, b) => a.localeCompare(b))
  const reservedSkus = all.filter(row => row.id !== product.id).flatMap(productSkus).map(sku => sku.toUpperCase())
  const canGenerateSku = !product.id && Boolean(groups.find(group => group.slug === draft.category)?.skuPrefix)
  const selectedDesign = artwork.find(design => design.id === draft.designId)
  const designOptions = [...artwork].sort((a, b) => a.name.localeCompare(b.name))
    .map(design => ({ value: design.id, label: design.name }))
  const update = (key, value) => setDraft(previous => ({ ...previous, [key]: value }))

  async function saveProduct(status) {
    let saved = initial.current
    if (!saved.id) saved = await products.create({ ...draft, status, sku: skuOverridden ? draft.sku : '' })
    else if (JSON.stringify(saved) !== JSON.stringify(draft) || saved.status !== status) {
      const { changes, options } = productChanges(saved, draft)
      saved = await products.update(saved.id, { ...changes, status }, options)
    }
    initial.current = editorProduct(saved)
    setDraft(initial.current)

    for (const { slug } of allCollections.filter(group => collectionChanged(group.slug))) {
      const collection = await collections.get(slug)
      if (!collection) throw new Error('A selected collection is no longer available.')
      const include = selectedCollections.includes(slug)
      const productIds = include ? [...new Set([...collection.productIds, saved.id])] : collection.productIds.filter(id => id !== saved.id)
      if (productIds.length !== collection.productIds.length) await collections.update(slug, { productIds })
      if (include) savedCollections.current.add(slug)
      else savedCollections.current.delete(slug)
    }
  }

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
    <input value={key === 'mrp' ? mrp : draft[key]} type={options.type ?? 'text'} step={options.step} min={options.min} onChange={event => {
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

  const printDesignField = <div className="grid content-start gap-2">
    <FormField label="Print design" error={errors.designId}>
      <Select options={[{ value: '', label: 'No design' }, ...designOptions]} value={draft.designId ?? ''}
        onChange={event => update('designId', event.target.value || null)} />
    </FormField>
    {!artwork.length && <p className="muted">No print designs yet. <Link className="text-link" to="/designs">Open Designs</Link></p>}
    {selectedDesign?.imageUrl && <ImagePreview className="editor-thumb" src={selectedDesign.imageUrl}
      alt={selectedDesign.name + ' print artwork'} />}
    {selectedDesign?.imageFileName && <small className="muted">{selectedDesign.imageFileName}</small>}
  </div>

  return <>
    <form className="grid gap-4" noValidate onSubmit={event => {
      event.preventDefault()
      const status = event.nativeEvent.submitter?.value || 'draft'
      mutation.run(() => saveProduct(status),
        status === 'published' ? 'Product published.' : 'Draft saved.', () => { guard.allow(); navigate('/products') })
    }}>
      <FormSection title="Basics" action={<StatusBadge status={product.status} />}>
        <div className="form-grid">
          {input('name', 'Name', { required: true })}
          {input('slug', 'Slug', { required: true, hint: 'The product URL uses this slug.' })}
          {input('sku', 'Base SKU', {
            required: !canGenerateSku,
            hint: product.id ? undefined : 'Generated from the category’s SKU prefix when available. You can enter your own.'
          })}
          {!product.id && printDesignField}
          <fieldset className="col-span-full grid gap-2" disabled={mutation.busy}>
            <legend className="font-bold">Collections</legend>
            {allCollections.length ? <div className="grid gap-2 sm:grid-cols-2">
              {allCollections.map(collection => <label key={collection.slug} className="flex items-center gap-2">
                <input type="checkbox" checked={selectedCollections.includes(collection.slug)} onChange={event => {
                  const checked = event.target.checked
                  setSelectedCollections(previous => checked ? [...previous, collection.slug] : previous.filter(slug => slug !== collection.slug))
                }} />
                {collection.name}
              </label>)}
            </div> : <p className="muted">No collections available.</p>}
          </fieldset>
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
        {input('mrp', 'MRP (Rs)', {
          required: true, type: 'number', step: '.01', min: '.01',
          hint: product.id ? undefined : 'Matches the price by default. Enter your own value or clear it to use the price again.'
        })}
      </div></FormSection>
      <ProductVariants draft={{ ...draft, mrp }} colours={colours} reservedSkus={reservedSkus} errors={errors} onChange={value => update('variants', value)} />
      <FormSection title="Shared images">
        <ProductGallery images={draft.images} error={errors.images} onChange={value => update('images', value)}
          emptyText="Add up to six shared images. The first image is the main image." />
      </FormSection>
      <FormSection title="Organisation">
        <div className="form-grid">
          {product.id && printDesignField}
          <fieldset className="col-span-full grid gap-2" disabled={mutation.busy}>
            <legend className="font-bold">Tags</legend>
            <small className="muted">“Offers” isn’t picked here — it’s automatic whenever the price is below MRP.</small>
            <div className="grid gap-2 sm:grid-cols-2">
              {PRODUCT_TAGS.map(([value, label]) => <label key={value} className="flex items-center gap-2">
                <input type="checkbox" checked={draft.tags.includes(value)}
                  onChange={event => update('tags', event.target.checked
                    ? [...draft.tags, value]
                    : draft.tags.filter(tag => tag !== value))} />
                {label}
              </label>)}
            </div>
          </fieldset>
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
    <UnsavedDialog blocker={guard.blocker} />
  </>
}

function productChanges(initial, draft) {
  const changed = (before, after, excluded) => Object.fromEntries(Object.entries(after).filter(([key, value]) =>
    !excluded.includes(key) && JSON.stringify(value) !== JSON.stringify(before[key])
  ))
  const changes = changed(initial, draft, ['variants'])
  const baseline = new Map(initial.variants.map(variant => [variant.id, variant]))
  const beforeOrder = initial.variants.map(variant => variant.id)
  const nextOrder = draft.variants.map(variant => variant.id)
  const removedVariantIds = beforeOrder.filter(id => !nextOrder.includes(id))
  const expectedStock = Object.fromEntries(removedVariantIds.map(id => [id, baseline.get(id).stock]))
  changes.variants = []
  for (const variant of draft.variants) {
    const before = baseline.get(variant.id)
    if (!before) {
      changes.variants.push(variant)
      continue
    }
    const fields = changed(before, variant, ['id', 'stock'])
    const sizes = SIZES.filter(size => String(before.stock[size]) !== String(variant.stock[size]))
    if (!sizes.length && !Object.keys(fields).length) continue
    expectedStock[variant.id] = Object.fromEntries(sizes.map(size => [size, before.stock[size]]))
    const stock = Object.fromEntries(sizes.map(size => [size, variant.stock[size]]))
    changes.variants.push({ id: variant.id, ...fields, stock })
  }
  const variantOrder = JSON.stringify(nextOrder) !== JSON.stringify(beforeOrder) ? nextOrder : undefined
  return { changes, options: { removedVariantIds, expectedStock, variantOrder } }
}
