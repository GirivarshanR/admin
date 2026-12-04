import { useCallback, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import ArtworkGallery from '../../components/ArtworkGallery.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { artworkFiles } from '../../services/browserArtwork.js'
import { customOrderPath, getCustomDraft, isCompletedCustomOrder, listCustomOrderRecords, saveCustomDraft } from '../../services/customDrafts.js'
import { categories } from '../../services/index.js'
import { SIZES } from '../../utils/validate.js'

export function CustomDrafts() {
  const query = useQuery(listCustomOrderRecords)
  return <FormSection title="Custom drafts" action={<Link className="button primary" to="/orders/custom-drafts/new">New custom draft</Link>}>
    <p className="muted mb-3">Drafts are saved in this browser and do not reserve stock.</p>
    <ScreenState query={query}>{({ drafts }) => drafts.length ? <ul className="grid gap-2">
      {[...drafts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(row => <li key={row.id} className="rounded-lg border border-border p-4">
        <Link className="table-link" to={'/orders/custom-drafts/' + encodeURIComponent(row.id)}>{row.customer || 'Custom print'}</Link>
        <p className="muted">{row.color} · {row.size} · {row.id}</p>
      </li>)}
    </ul> : <p>No custom drafts yet.</p>}</ScreenState>
  </FormSection>
}

const blank = { customer: '', phone: '', fulfilment: 'delivery', address: '', city: '', category: '', color: '', size: '', qty: 1, note: '', images: [] }

export function CustomDraftEditor() {
  const { id } = useParams()
  const load = useCallback(async () => {
    const draft = id ? await getCustomDraft(id) : blank
    const completed = await isCompletedCustomOrder(draft)
    return { draft, completed, groups: draft && !completed ? await categories.list() : [] }
  }, [id])
  const query = useQuery(load)
  return <ScreenState query={query}>{({ draft, completed, groups }) => draft
    ? completed ? <Navigate replace to={customOrderPath(draft.id)} /> : <Editor key={id ?? 'new'} initial={draft} groups={groups} />
    : <NotFound title="Draft not found in this browser" back="/orders/custom-drafts" label="Back to custom drafts" />}</ScreenState>
}

function Editor({ initial, groups }) {
  const navigate = useNavigate()
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const [fileError, setFileError] = useState('')
  const mutation = useMutation()
  const guard = useUnsaved(draft !== saved)
  const change = (name, value) => setDraft(previous => ({ ...previous, [name]: value }))
  return <FormSection title={draft.id ? 'Custom draft' : 'New custom draft'}
    action={<Link className="button" to="/orders/custom-drafts">Back to custom drafts</Link>}>
    <p className="muted mb-3">Saved in this browser only.</p>
    {draft.requestId && <p className="mb-3">Request <Link className="table-link" to={'/custom-requests/' + encodeURIComponent(draft.requestId)}>{draft.requestId}</Link></p>}
    <form noValidate onSubmit={event => {
      event.preventDefault()
      mutation.run(() => saveCustomDraft(draft, groups), 'Custom draft saved.', record => {
        setSaved(record); setDraft(record)
        if (!initial.id) { guard.allow(); navigate('/orders/custom-drafts/' + encodeURIComponent(record.id), { replace: true }) }
      })
    }}>
      <fieldset className="form-grid" disabled={mutation.busy}>
        <DraftFields draft={draft} groups={groups} errors={mutation.errors} change={change} />
        <div className="col-span-full grid gap-3">
          <FormField label="Customer artwork" required error={fileError || mutation.errors.artwork}>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={event => {
              try { change('images', [...draft.images, ...artworkFiles(event.target.files, 5, ['image/jpeg', 'image/png', 'image/webp'])]); setFileError('') }
              catch (error) { setFileError(error.message) }
              event.target.value = ''
            }} />
          </FormField>
          <ArtworkGallery images={draft.images} onRemove={index => change('images', draft.images.filter((_, position) => position !== index))} />
        </div>
      </fieldset>
      <div className="form-actions"><button className="button primary" disabled={mutation.busy} type="submit">Save custom draft</button></div>
    </form>
    <UnsavedDialog blocker={guard.blocker} />
  </FormSection>
}

export function DraftFields({ draft, groups, errors = {}, change, fields }) {
  const visible = name => !fields || fields.includes(name)
  const input = (name, label, required = false, type = 'text') => visible(name) && <FormField label={label} required={required} error={errors[name]}>
    <input type={type} value={draft[name] ?? ''} onChange={event => change(name, event.target.value)} />
  </FormField>
  const select = (name, label, entries) => visible(name) && <FormField label={label} required error={errors[name]}>
    <Select options={entries} value={draft[name] ?? ''} onChange={event => change(name, event.target.value)} />
  </FormField>
  return <>
    {input('customer', 'Customer name')}{input('phone', 'Phone', false, 'tel')}
    {select('fulfilment', 'Fulfilment', [{ value: 'delivery', label: 'Delivery' }, { value: 'pickup', label: 'Pickup' }])}
    {input('address', 'Customer address', true)}{input('city', 'City')}
    {select('category', 'Category', [{ value: '', label: 'Choose a category' }, ...groups.map(group => ({ value: group.slug, label: group.name }))])}
    {input('color', 'Colour', true)}{select('size', 'Size', [{ value: '', label: 'Choose a size' }, ...SIZES])}
    {input('qty', 'Quantity', false, 'number')}
    {visible('note') && <FormField label="Print note" required error={errors.note} className="col-span-full">
      <textarea value={draft.note ?? ''} onChange={event => change('note', event.target.value)} />
    </FormField>}
  </>
}
