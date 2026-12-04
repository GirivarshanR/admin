import { useCallback, useState } from 'react'
import { ArrowLeft, Download, ZoomIn } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ArtworkGallery from '../../components/ArtworkGallery.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import Modal from '../../components/Modal.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { categories, customRequests, isRequestFinal, nextRequestStatus, updateOrderStatus } from '../../services/index.js'
import { readAdminDetail, writeAdminDetail } from '../../services/adminDetails.js'
import { artworkFiles, readArtwork, saveArtwork } from '../../services/browserArtwork.js'
import { completeRequestDraft, customDraftFromRequest, demoRequestArtwork, findRequestOrder, requestArtwork } from '../../services/requestOrders.js'
import { customDraftProblems, customOrderPath, getCustomDraft, requestDraftId } from '../../services/customDrafts.js'
import { DraftFields } from '../orders/CustomDrafts.jsx'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'

const actions = { QUOTED: 'Mark quoted', APPROVED: 'Mark approved', PRINTING: 'Start printing' }

export default function CustomRequestDetail() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([customRequests.get(id), categories.list(), readArtwork('request:' + id)]), [id])
  const query = useQuery(load)
  return <ScreenState query={query}>{([request, groups, images]) => request
    ? <RequestView key={id} initial={request} groups={groups} previousImages={images} />
    : <NotFound title="Custom request not found" back="/custom-requests" label="Back to custom requests" />
  }</ScreenState>
}

function RequestView({ initial, groups, previousImages }) {
  const navigate = useNavigate()
  const [request, setRequest] = useState(initial)
  const [savedDraft, setSavedDraft] = useState(() => readAdminDetail('request-supplement:' + initial.id) ?? {})
  const [draft, setDraft] = useState(savedDraft)
  const [savedImages, setSavedImages] = useState(previousImages)
  const [staffImages, setStaffImages] = useState(previousImages)
  const [fileError, setFileError] = useState('')
  const [quote, setQuote] = useState(initial.quote ?? '')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [large, setLarge] = useState(false)
  const statusWrite = useMutation()
  const noteWrite = useMutation()
  const supplementWrite = useMutation()
  const final = isRequestFinal(request.status)
  const next = nextRequestStatus(request.status)
  const canPrepareOrder = next === 'COMPLETED' || request.status === 'COMPLETED'
  const loadOrder = useCallback(async () => {
    if (!canPrepareOrder) return null
    const order = await findRequestOrder(initial.id)
    return { order, localDraft: order ? null : await getCustomDraft(requestDraftId(initial.id)) }
  }, [canPrepareOrder, initial.id])
  const orderQuery = useQuery(loadOrder)
  const quoteDirty = String(quote) !== String(request.quote ?? '')
  const supplementDirty = draft !== savedDraft || staffImages !== savedImages
  const guard = useUnsaved(supplementDirty || (!final && (quoteDirty || Boolean(note || reason))))
  const supplied = requestArtwork(request)
  const orderImages = !supplied.length || draft.useStaffArtwork ? staffImages : []
  const design = supplied[0]?.url ?? demoRequestArtwork(request)
  const busy = statusWrite.busy || noteWrite.busy || supplementWrite.busy

  async function saveSupplement() {
    if (!supplementDirty) return
    await saveArtwork('request:' + request.id, staffImages)
    writeAdminDetail('request-supplement:' + request.id, draft)
    setSavedDraft(draft)
    setSavedImages(staffImages)
  }

  function saveStatus(status, quoteValue) {
    const input = { ...(status && { status }), ...(quoteValue && { quote }), ...(status === 'REJECTED' && { rejectReason: reason }) }
    statusWrite.run(() => customRequests.update(request.id, input), status ? 'Request marked ' + status.toLowerCase() + '.' : 'Quote saved.', saved => {
      setRequest(saved)
      if (quoteValue || isRequestFinal(saved.status)) setQuote(saved.quote ?? '')
      if (status === 'REJECTED') { setRejecting(false); setReason('') }
    })
  }

  function finishOrder(order) {
    statusWrite.run(async () => {
      if (order) return updateOrderStatus(order.orderId, 'PACKED')
      await saveSupplement()
      return completeRequestDraft(request.id, draft, groups, staffImages, draft.useStaffArtwork)
    }, 'Order packed.', result => {
      guard.allow()
      navigate(order ? '/orders/' + encodeURIComponent(result.orderId) : customOrderPath(result.id))
    })
  }

  return <>
    <div className="detail-heading">
      <div><Link className="inline-flex items-center gap-1 muted" to="/custom-requests"><ArrowLeft size={14} /> Custom requests</Link>
        <div className="flex items-center gap-3 mt-2"><h2>{request.id}</h2><StatusBadge status={request.status} /></div>
        <p className="muted mt-1">Received {displayDate(request.createdAt)}</p></div>
    </div>
    <div className="detail-grid">
      <div className="grid gap-4 content-start">
        <FormSection title="Design">
          <ArtworkGallery images={supplied} />
          {design && <>
            <div className="flex flex-wrap gap-2 mt-3">
              <button className="button" type="button" onClick={() => { setLarge(false); setZoom(true) }}><ZoomIn size={16} /> Zoom design</button>
              <a className="button" href={design} download={supplied[0]?.name ?? request.id + '-design.png'}
                target={supplied.length ? '_blank' : undefined} rel="noreferrer"><Download size={16} /> Download design</a>
            </div>
          </>}
          {staffImages.length > 0 && <div className="mt-3 grid gap-2">
            <h3>Attached in Admin</h3><ArtworkGallery images={staffImages} />
          </div>}
        </FormSection>
        <FormSection title="Internal notes">
          {request.notes.length ? <ul className="grid gap-3 mb-4">{request.notes.map((entry, index) => <li className="border-b border-border pb-2" key={index}>
            <time className="muted text-xs" dateTime={entry.at}>{displayDate(entry.at)}</time><p className="whitespace-pre-wrap break-words">{entry.text}</p>
          </li>)}</ul> : <p className="muted mb-3">No internal notes yet.</p>}
          {!final && <form noValidate onSubmit={event => {
            event.preventDefault()
            noteWrite.run(() => customRequests.update(request.id, { note }), 'Internal note added.', saved => { setRequest(saved); setNote('') })
          }}>
            <FormField label="New note" required error={noteWrite.errors.note}><textarea value={note} onChange={event => setNote(event.target.value)} /></FormField>
            <div className="form-actions"><button className="button primary" type="submit" disabled={busy}>{noteWrite.busy ? 'Saving…' : 'Add note'}</button></div>
          </form>}
        </FormSection>
      </div>
      <div className="grid gap-4 content-start">
        <FormSection title="Request details">
          <dl className="detail-values">
            {[
              ['Name', request.name], ['Phone', request.phone], ['Size', request.size], ['Colour', request.color], ['Quantity', request.qty],
              ['Category', groups.find(group => group.slug === request.category)?.name || request.category],
              ['Design placement', request.placement],
              ['Fulfilment', request.fulfilment === 'delivery' ? 'Delivery' : request.fulfilment === 'pickup' ? 'Pickup' : ''],
              ...(request.fulfilment === 'pickup' ? [] : [['Shipping address', request.address], ['City', request.city]])
            ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="whitespace-pre-wrap">{value || 'Not received'}</dd></div>)}
          </dl>
        </FormSection>
        <FormSection title="Quote and status">
          {final ? <div className="grid gap-3">
            <p><strong>Quote</strong><br />{request.quote == null ? '—' : money(request.quote)}</p>
            {request.rejectReason && <p><strong>Rejection reason</strong><br />{request.rejectReason}</p>}
          </div> : <form noValidate onSubmit={event => {
            event.preventDefault()
            const action = event.nativeEvent.submitter?.value
            if (action === 'advance' && next && next !== 'COMPLETED') saveStatus(next, next === 'QUOTED' || quoteDirty)
            else saveStatus(undefined, true)
          }}>
            <FormField label="Quote (Rs)" required={next === 'QUOTED'} error={!rejecting && statusWrite.errors.quote}>
              <input type="number" min=".01" step=".01" value={quote} onChange={event => setQuote(event.target.value)} />
            </FormField>
            <div className="flex flex-wrap gap-2 mt-3">
              <button className="button" type="submit" value="quote" disabled={busy || !quoteDirty}>Save quote</button>
              {actions[next] && <button className="button primary" type="submit" value="advance" disabled={busy}>{statusWrite.busy ? 'Saving…' : actions[next]}</button>}
              <button className="button" type="button" disabled={busy} onClick={() => { setRejecting(true); statusWrite.setErrors({}) }}>Reject request</button>
            </div>
          </form>}
        </FormSection>
        {canPrepareOrder && <FormSection title="Order on completion">
          <ScreenState query={orderQuery}>{({ order, localDraft }) => {
            if (order) return <div className="flex flex-wrap items-center gap-3">
              <Link className="table-link" to={'/orders/' + encodeURIComponent(order.orderId)}>{order.orderId}</Link>
              <StatusBadge status={order.status} />
              {order.status === 'PLACED' && <button className="button primary" type="button" disabled={busy} onClick={() => finishOrder(order)}>Finish packing</button>}
            </div>
            if (localDraft) return <div className="flex flex-wrap items-center gap-3">
              <Link className="table-link" to={final ? customOrderPath(localDraft.id) : '/orders/custom-drafts/' + encodeURIComponent(localDraft.id)}>
                {final ? 'Open packed custom order' : 'Open custom draft'}
              </Link>
              {!final && <button className="button" type="button" disabled={busy} onClick={() => finishOrder()}>Finish request</button>}
            </div>
            return <OrderSummary request={request} groups={groups} errors={statusWrite.errors} busy={busy}
              saving={statusWrite.busy} onComplete={() => finishOrder()} draft={draft} onChange={setDraft}
              staffImages={orderImages} fileError={fileError} onFiles={files => {
                try { setStaffImages(artworkFiles(files, 5, ['image/jpeg', 'image/png', 'image/webp'])); setDraft(previous => ({ ...previous, useStaffArtwork: true })); setFileError('') }
                catch (error) { setFileError(error.message) }
              }} onSave={supplementDirty ? () => supplementWrite.run(saveSupplement, 'Request details saved.') : undefined} />
          }}</ScreenState>
        </FormSection>}
      </div>
    </div>
    {zoom && <Modal title="Design preview" className="wide" onClose={() => setZoom(false)}>
      <button className="button small mb-2" type="button" onClick={() => setLarge(previous => !previous)}>{large ? 'Fit image' : 'Zoom in'}</button>
      <div className="design-zoom"><ImagePreview src={design} alt={'Design for ' + request.id} className={large ? 'zoomed-design' : 'zoom-design'} /></div>
    </Modal>}
    {rejecting && <ConfirmDialog title="Reject this request?" label="Confirm rejection" busy={statusWrite.busy} form="reject-request-form"
      onCancel={() => { setRejecting(false); setReason('') }}>
      <form id="reject-request-form" noValidate onSubmit={event => { event.preventDefault(); saveStatus('REJECTED', false) }}>
        <FormField label="Rejection reason" required error={statusWrite.errors.reason}><textarea value={reason} onChange={event => setReason(event.target.value)} /></FormField>
      </form>
    </ConfirmDialog>}
    <UnsavedDialog blocker={guard.blocker} />
  </>
}

function OrderSummary({ request, groups, errors, busy, saving, onComplete, draft, onChange, staffImages, onFiles, fileError, onSave }) {
  const sources = staffImages.length ? staffImages : requestArtwork(request)
  const base = customDraftFromRequest(request, {}, groups, requestArtwork(request))
  const current = customDraftFromRequest(request, draft, groups, sources)
  const baseErrors = customDraftProblems(base, groups)
  const fields = Object.keys(baseErrors).filter(field => field !== 'artwork')
  const problems = customDraftProblems(current, groups)
  return <>
    <p className="muted">Completion saves a custom draft in this browser.</p>
    <dl className="detail-values mb-3">
      <div><dt>Customer address</dt><dd>{current.address || 'Not received'}</dd></div>
      <div><dt>Category</dt><dd>{groups.find(group => group.slug === current.category)?.name || 'Not received'}</dd></div>
      <div><dt>Colour</dt><dd>{current.color || 'Not received'}</dd></div>
      <div><dt>Size</dt><dd>{current.size || 'Not received'}</dd></div>
      <div><dt>Print note</dt><dd>{current.note || 'Not received'}</dd></div>
      <div><dt>Artwork files</dt><dd>{current.images.length}</dd></div>
    </dl>
    <fieldset className="form-grid" disabled={busy}>
      <DraftFields draft={current} groups={groups} errors={errors} fields={fields}
        change={(field, value) => onChange(previous => ({ ...previous, [field]: value }))} />
      {(baseErrors.artwork || errors.artwork || draft.useStaffArtwork) && <FormField label="Customer artwork" required error={fileError || errors.artwork}>
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={event => {
          if (event.target.files.length) onFiles(Array.from(event.target.files))
          event.target.value = ''
        }} />
      </FormField>}
    </fieldset>
    {Object.keys(problems).length > 0 && <ul className="mt-3 list-disc pl-5">{Object.values(problems).map(problem => <li key={problem}>{problem}</li>)}</ul>}
    <div className="form-actions">{onSave && <button type="button" className="button" disabled={busy} onClick={onSave}>Save missing details</button>}
      <button type="button" className="button primary" disabled={busy || Object.keys(problems).length > 0} onClick={onComplete}>
      {saving ? 'Saving?' : request.status === 'COMPLETED' ? 'Save custom draft' : 'Mark completed'}
    </button></div>
  </>
}
