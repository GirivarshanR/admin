import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import Modal from '../../components/Modal.jsx'
import ReorderList from '../../components/ReorderList.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import SortMenu from '../../components/SortMenu.jsx'
import Toggle from '../../components/Toggle.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved, useUrlFilters } from '../../components/useScreen.js'
import { categories, categoryContent, collections, menu, products, reorder, sections } from '../../services/index.js'
import { slugify } from '../../utils/slug.js'
import ProductPicker from '../collections/ProductPicker.jsx'

const kinds = {
  categories: { service: categories, label: 'category', load: () => Promise.all([categories.list(), products.list()]) },
  collections: { service: collections, label: 'collection', load: () => Promise.all([collections.list(), products.list()]) },
  sections: { service: sections, label: 'section', load: () => Promise.all([sections.list(), products.list()]) }
}
const blank = { name: '', slug: '', description: '', status: 'active', productIds: [] }
const statusOptions = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]
const sortOptions = [
  { value: 'manual', label: 'Manual order' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
  { value: 'products-desc', label: 'Most products first' },
  { value: 'products-asc', label: 'Fewest products first' },
  { value: 'status-asc', label: 'Active first' },
  { value: 'status-desc', label: 'Inactive first' }
]
const collator = new Intl.Collator('en-IN', { numeric: true, sensitivity: 'base' })

export default function GroupManager({ type }) {
  const { service, label, load } = kinds[type]
  const query = useQuery(load)
  const filters = useUrlFilters()
  const mutation = useMutation()
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [ordered, setOrdered] = useState(null)
  const isCollection = type === 'collections'
  const isCategory = type === 'categories'
  const isSection = type === 'sections'
  const requestedSort = filters.get('sort')
  const sort = sortOptions.some(option => option.value === requestedSort) ? requestedSort : 'manual'
  const manualSort = sort === 'manual'
  const add = () => setEditing({ ...blank })
  return <ScreenState query={query}>{([groups, allProducts]) => {
    const manual = ordered ?? [...groups].sort((a, b) => a.order - b.order)
    const categoryCounts = new Map()
    if (isCategory) {
      for (const { category } of allProducts) categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1)
    }
    const productCount = row => {
      if (isCollection) return row.productIds.length
      if (isSection) return allProducts.filter(product => product.tags?.includes(row.slug)).length
      return categoryCounts.get(row.slug) ?? 0
    }
    const sortComparators = {
      'name-asc': (a, b) => collator.compare(a.name, b.name),
      'name-desc': (a, b) => collator.compare(b.name, a.name),
      'products-desc': (a, b) => productCount(b) - productCount(a),
      'products-asc': (a, b) => productCount(a) - productCount(b),
      'status-asc': (a, b) => Number(b.status === 'active') - Number(a.status === 'active'),
      'status-desc': (a, b) => Number(a.status === 'active') - Number(b.status === 'active')
    }
    const visible = manualSort ? manual : [...manual].sort(sortComparators[sort])
    const countLabel = count => isSection ? (count === 1 ? 'product tagged' : 'products tagged') : (count === 1 ? 'product' : 'products')
    return <>
      <PageAction><button className="button primary" type="button" onClick={add}><Plus size={16} /> New {label}</button></PageAction>
      <div className="section-intro"><p>{
        isCollection ? 'Curate products and set the order of collections.'
          : isSection ? 'Manage the tags products can be assigned, used for storefront sections and homepage placement.'
            : 'Organise products and set the order of categories.'
      }</p></div>
      <section className="card section-body" aria-label={type}>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <SortMenu options={sortOptions} value={sort} disabled={mutation.busy} onChange={value => filters.put('sort', value === 'manual' ? '' : value)} />
          {!manualSort && <small className="muted">Choose Manual order to reorder.</small>}
        </div>
        {visible.length ? <>
          <div className="catalogue-columns catalogue-heading"><span>{isCollection ? 'Collection' : isSection ? 'Section' : 'Category'}</span><span>Status</span><span>Actions</span></div>
          <ReorderList items={visible} getId={row => row.slug} getLabel={row => row.name} disabled={mutation.busy || !manualSort}
          onReorder={next => {
            mutation.run(() => reorder(type, next.map(row => row.slug)), 'Display order updated.', setOrdered, () => setOrdered(null))
          }} render={row => {
            const count = productCount(row)
            const active = row.status === 'active'
            return <div className="catalogue-columns">
              <div className="min-w-0">
                <p className="font-bold break-words">{row.name}</p>
                <small className="muted break-words">{row.slug} · {count} {countLabel(count)}</small>
              </div>
              <Toggle label={active ? 'Active' : 'Inactive'} accessibleLabel={row.name + ' active'}
                checked={active} disabled={mutation.busy} onChange={checked => {
                  const status = checked ? 'active' : 'inactive'
                  mutation.run(() => service.update(row.slug, { status }),
                    row.name + (checked ? ' is active.' : ' is inactive.'),
                    saved => setOrdered(manual.map(item => item.slug === saved.slug ? saved : item)))
                }} />
              <div className="flex gap-1 catalogue-actions">
                <button className="icon-button subtle" type="button" aria-label={'Edit ' + row.name} disabled={mutation.busy} onClick={() => setEditing(row)}><Pencil size={15} /></button>
                <button className="icon-button subtle" type="button" aria-label={'Delete ' + row.name} disabled={mutation.busy} onClick={() => setDeleting(row)}><Trash2 size={15} /></button>
              </div>
            </div>
          }}
        /></> : <EmptyState title={'No ' + type} action={<button className="button primary" type="button" onClick={add}>Add {label}</button>}>Create a {label} to organise your catalogue.</EmptyState>}
        <p className="muted mt-3 text-xs" role="status">{visible.length} {visible.length === 1 ? label : type}</p>
      </section>
      {editing && <GroupForm key={editing.slug || 'new'} item={editing} service={service} label={label} type={type} products={allProducts}
        onClose={() => setEditing(null)} onSaved={saved => {
          const exists = manual.some(row => row.slug === saved.slug)
          setOrdered(exists ? manual.map(row => row.slug === saved.slug ? saved : row) : [...manual, saved])
          setEditing(null)
          query.retry()
        }} />}
      {deleting && <ConfirmDialog title={'Delete ' + label + '?'} label={'Delete ' + label} busy={mutation.busy}
        onCancel={() => setDeleting(null)} onConfirm={() => mutation.run(async () => {
          await service.remove(deleting.slug)
          // A category also has a storefront-facing home page entry (its
          // image/active state); a section also has a possible homepage
          // Section-tab placement (MenuItem) — remove those too so a
          // deleted category/section actually disappears from the home
          // page instead of lingering there with nothing behind it.
          if (isCategory) {
            await categoryContent.remove(deleting.slug).catch(error => {
              if (error.status !== 404) throw error
            })
          } else if (isSection) {
            await menu.removeBySection('tag:' + deleting.slug).catch(error => {
              if (error.status !== 404) throw error
            })
          }
        }, 'Deleted ' + deleting.name + '.', () => {
          setOrdered(manual.filter(row => row.slug !== deleting.slug)); setDeleting(null); query.retry()
        }, () => setDeleting(null))}>
        <p>Delete <strong>{deleting.name}</strong>?</p>
      </ConfirmDialog>}
    </>
  }}</ScreenState>
}

function GroupForm({ item, service, label, type, products, onClose, onSaved }) {
  const isExisting = Boolean(item.slug)
  const isCollection = type === 'collections'
  const isCategory = type === 'categories'
  const [draft, setDraft] = useState(item)
  const [autoSlug, setAutoSlug] = useState(!isExisting)
  const [discard, setDiscard] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(item)
  const guard = useUnsaved(dirty)
  const mutation = useMutation()
  const set = (key, value) => setDraft(previous => ({ ...previous, [key]: value }))
  const requestClose = () => dirty ? setDiscard(true) : onClose()

  return <>
    <Modal title={(isExisting ? 'Edit ' : 'New ') + label} className="wide" onClose={requestClose} busy={mutation.busy}>
      <form noValidate onSubmit={event => {
        event.preventDefault()
        mutation.run(() => isExisting ? service.update(item.slug, draft) : service.create(draft), 'Saved ' + label + '.', onSaved)
      }}>
        <div className="grid gap-4">
          <div className="form-grid">
            <FormField label="Name" required error={mutation.errors.name}><input value={draft.name} onChange={event => {
              const name = event.target.value
              setDraft(previous => ({ ...previous, name, slug: autoSlug ? slugify(name) : previous.slug }))
            }} /></FormField>
            <FormField label="Slug" required error={mutation.errors.slug} hint={isExisting ? 'Locked after creation.' : undefined}><input
              value={draft.slug} disabled={isExisting} onChange={event => { setAutoSlug(!event.target.value); set('slug', event.target.value) }} /></FormField>
            <FormField label="Status" required error={mutation.errors.status}>
              <Select options={statusOptions} value={draft.status} onChange={event => set('status', event.target.value)} />
            </FormField>
          </div>
          {isCollection && <FormField label="Description"><textarea value={draft.description} onChange={event => set('description', event.target.value)} /></FormField>}
          {isCategory && <div className="form-grid">
            <FormField label="Default price (Rs)" error={mutation.errors.defaultPrice}
              hint="Used as the starting price for new products in this category. Leave blank to enter prices manually.">
              <input type="number" min=".01" step=".01" value={draft.defaultPrice ?? ''}
                onChange={event => set('defaultPrice', event.target.value)} />
            </FormField>
            <FormField label="SKU prefix" error={mutation.errors.skuPrefix}
              hint="For example, OVS generates OVS-001 for the first new product. Leave blank to enter SKUs manually.">
              <input value={draft.skuPrefix ?? ''} maxLength={12} autoCapitalize="characters" spellCheck={false}
                onChange={event => set('skuPrefix', event.target.value.toUpperCase())} />
            </FormField>
          </div>}
          {isCollection && <ProductPicker products={products} value={draft.productIds} onChange={value => set('productIds', value)}
            error={mutation.errors.productIds} disabled={mutation.busy} />}
        </div>
        <div className="form-actions">
          <button className="button" type="button" disabled={mutation.busy} onClick={requestClose}>Close</button>
          <button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Save ' + label}</button>
        </div>
      </form>
    </Modal>
    {discard && <ConfirmDialog title="Discard unsaved changes?" label="Discard changes" onCancel={() => setDiscard(false)} onConfirm={onClose} />}
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
