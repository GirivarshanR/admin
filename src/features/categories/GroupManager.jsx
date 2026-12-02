import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import Modal from '../../components/Modal.jsx'
import ReorderList from '../../components/ReorderList.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import Toggle from '../../components/Toggle.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { categories, collections, products, reorder } from '../../services/index.js'
import { slugify } from '../../utils/slug.js'
import ProductPicker from '../collections/ProductPicker.jsx'

const kinds = {
  categories: { service: categories, label: 'category', load: () => Promise.all([categories.list(), products.list()]) },
  collections: { service: collections, label: 'collection', load: () => Promise.all([collections.list(), products.list()]) }
}
const blank = { name: '', slug: '', description: '', status: 'active', productIds: [] }
const statusOptions = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]

export default function GroupManager({ type }) {
  const { service, label, load } = kinds[type]
  const query = useQuery(load)
  const mutation = useMutation()
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [ordered, setOrdered] = useState(null)
  const isCollection = type === 'collections'
  const add = () => setEditing({ ...blank })
  return <ScreenState query={query}>{([groups, allProducts]) => {
    const sorted = ordered ?? [...groups].sort((a, b) => a.order - b.order)
    return <>
      <PageAction><button className="button primary" type="button" onClick={add}><Plus size={16} /> New {label}</button></PageAction>
      <div className="section-intro"><p>{isCollection ? 'Curate products and set the order of collections.' : 'Organise products and set the order of categories.'}</p></div>
      <section className="card section-body" aria-label={type}>
        {sorted.length ? <>
          <div className="catalogue-columns catalogue-heading"><span>{isCollection ? 'Collection' : 'Category'}</span><span>Status</span><span>Actions</span></div>
          <ReorderList items={sorted} getId={row => row.slug} getLabel={row => row.name} disabled={mutation.busy}
          onReorder={next => {
            mutation.run(() => reorder(type, next.map(row => row.slug)), 'Display order updated.', setOrdered, () => setOrdered(null))
          }} render={row => {
            const count = isCollection ? row.productIds.length : allProducts.filter(product => product.category === row.slug).length
            const active = row.status === 'active'
            return <div className="catalogue-columns">
              <div className="min-w-0">
                <p className="font-bold break-words">{row.name}</p>
                <small className="muted break-words">{row.slug} · {count} {count === 1 ? 'product' : 'products'}</small>
              </div>
              <Toggle label={active ? 'Active' : 'Inactive'} accessibleLabel={row.name + ' active'}
                checked={active} disabled={mutation.busy} onChange={checked => {
                  const status = checked ? 'active' : 'inactive'
                  mutation.run(() => service.update(row.slug, { status }),
                    row.name + (checked ? ' is active.' : ' is inactive.'),
                    saved => setOrdered(sorted.map(item => item.slug === saved.slug ? saved : item)))
                }} />
              <div className="flex gap-1 catalogue-actions">
                <button className="icon-button subtle" type="button" aria-label={'Edit ' + row.name} disabled={mutation.busy} onClick={() => setEditing(row)}><Pencil size={15} /></button>
                <button className="icon-button subtle" type="button" aria-label={'Delete ' + row.name} disabled={mutation.busy} onClick={() => setDeleting(row)}><Trash2 size={15} /></button>
              </div>
            </div>
          }}
        /></> : <EmptyState title={'No ' + type} action={<button className="button primary" type="button" onClick={add}>Add {label}</button>}>Create a {label} to organise your catalogue.</EmptyState>}
      </section>
      {editing && <GroupForm key={editing.slug || 'new'} item={editing} service={service} label={label} collectionsMode={isCollection} products={allProducts}
        onClose={() => setEditing(null)} onSaved={saved => {
          const exists = sorted.some(row => row.slug === saved.slug)
          setOrdered(exists ? sorted.map(row => row.slug === saved.slug ? saved : row) : [...sorted, saved])
          setEditing(null)
          query.retry()
        }} />}
      {deleting && <ConfirmDialog title={'Delete ' + label + '?'} label={'Delete ' + label} busy={mutation.busy}
        onCancel={() => setDeleting(null)} onConfirm={() => mutation.run(() => service.remove(deleting.slug), 'Deleted ' + deleting.name + '.', () => {
          setOrdered(sorted.filter(row => row.slug !== deleting.slug)); setDeleting(null); query.retry()
        }, () => setDeleting(null))}>
        <p>Delete <strong>{deleting.name}</strong>?</p>
      </ConfirmDialog>}
    </>
  }}</ScreenState>
}

function GroupForm({ item, service, label, collectionsMode, products, onClose, onSaved }) {
  const isExisting = Boolean(item.slug)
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
          {collectionsMode && <FormField label="Description"><textarea value={draft.description} onChange={event => set('description', event.target.value)} /></FormField>}
          {!collectionsMode && <div className="form-grid">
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
          {collectionsMode && <ProductPicker products={products} value={draft.productIds} onChange={value => set('productIds', value)}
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
