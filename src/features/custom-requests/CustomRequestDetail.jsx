import { useCallback, useState } from 'react'
import { ArrowLeft, Download, ZoomIn } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ArtworkGallery from '../../components/ArtworkGallery.jsx'
import DesignReference from '../../components/DesignReference.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import Modal from '../../components/Modal.jsx'
import Select from '../../components/Select.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { categories, customRequests, designs, isRequestFinal, nextRequestStatus, products } from '../../services/index.js'
import { loadDesignNumbers, readAdminDetail, writeAdminDetail } from '../../services/adminDetails.js'
import { artworkFiles, readArtwork, saveArtwork } from '../../services/browserArtwork.js'
import { completeRequestOrder, findRequestOrder, readRequestOrderDraft } from '../../services/requestOrders.js'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'
import { imageUrlAllowed } from '../../utils/validate.js'
import RequestOrderFields from './RequestOrderFields.jsx'

const actions = { QUOTED: 'Mark quoted', APPROVED: 'Mark approved', PRINTING: 'Start printing' }

export default function CustomRequestDetail() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([customRequests.get(id), categories.list(), designs.list(), loadDesignNumbers(), readArtwork('request:' + id)]), [id])
  const query = useQuery(load)
  return <ScreenState query={query}>{([request, groups, artwork, numbers, images]) => request
    ? <RequestView key={id} initial={request} groups={groups} artwork={artwork} numbers={numbers} images={images} />
    : <NotFound title="Custom request not found" back="/custom-requests" label="Back to custom requests" />
  }</ScreenState>
}

function RequestView({ initial, groups, artwork, numbers, images }) {
  const navigate = useNavigate()
  const [request, setRequest] = useState(initial)
  const [savedDetails, setSavedDetails] = useState(() => ({ category: initial.category ?? '', designId: initial.designId ?? '',
    placement: initial.placement ?? '', ...readAdminDetail('request:' + initial.id) }))
  const [production, setProduction] = useState(savedDetails)
  const [savedOrderDetails, setSavedOrderDetails] = useState(() => readRequestOrderDraft(initial))
  const [orderDetails, setOrderDetails] = useState(savedOrderDetails)
  const [savedImages, setSavedImages] = useState(images)
  const [attachments, setAttachments] = useState(images)
  const [fileError, setFileError] = useState('')
  const [quote, setQuote] = useState(initial.quote ?? '')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [large, setLarge] = useState(false)
  const statusWrite = useMutation()
  const noteWrite = useMutation()
  const productionWrite = useMutation()
  const final = isRequestFinal(request.status)
  const next = nextRequestStatus(request.status)
  const canPrepareOrder = next === 'COMPLETED' || request.status === 'COMPLETED'
  const loadOrder = useCallback(async () => {
    if (!canPrepareOrder) return null
    const order = await findRequestOrder(initial.id)
    return { order, catalogue: order ? [] : await products.list() }
  }, [canPrepareOrder, initial.id])
  const orderQuery = useQuery(loadOrder)
  const quoteDirty = String(quote) !== String(request.quote ?? '')
  const productionDirty = production !== savedDetails || attachments !== savedImages
  const guard = useUnsaved(productionDirty || (canPrepareOrder && orderDetails !== savedOrderDetails)
    || (!final && (quoteDirty || Boolean(note || reason))))
  const seededCopy = /^CR[1-5]$/.test(request.id) && request.designUrl === 'https://placehold.co/600x600/png?text=Design+' + request.id
    ? '/designs/' + request.id + '.png' : ''
  const design = imageUrlAllowed(request.designUrl) ? request.designUrl : ''
  const busy = statusWrite.busy || noteWrite.busy || productionWrite.busy
  const supplied = [...new Set([seededCopy || design, request.frontImageUrl, request.backImageUrl, ...(Array.isArray(request.images) ? request.images : []).map(image => image?.url ?? image)]
    .filter(url => typeof url === 'string' && url && imageUrlAllowed(url)))].map((url, index) => ({
    url, name: url.split('/').pop().split('?')[0] || request.id + '-artwork-' + (index + 1)
  }))

  async function persistProduction() {
    if (attachments !== savedImages) await saveArtwork('request:' + request.id, attachments)
    writeAdminDetail('request:' + request.id, production)
    setSavedDetails(production)
    setSavedImages(attachments)
  }

  function saveStatus(status, quoteValue) {
    const input = { ...(status && { status }), ...(quoteValue && { quote }), ...(status === 'REJECTED' && { rejectReason: reason }) }
    statusWrite.run(() => customRequests.update(request.id, input), status ? 'Request marked ' + status.toLowerCase() + '.' : 'Quote saved.', saved => {
      setRequest(saved)
      if (quoteValue || isRequestFinal(saved.status)) setQuote(saved.quote ?? '')
      if (status === 'REJECTED') { setRejecting(false); setReason('') }
    })
  }

  function finishOrder(catalogue) {
    statusWrite.run(() => completeRequestOrder({
      request, details: orderDetails, catalogue, placement: production.placement, images: attachments,
      quote: !final && quoteDirty ? quote : undefined,
      persistRequest: persistProduction,
      onCompleted: saved => { setRequest(saved); setQuote(saved.quote ?? ''); setSavedOrderDetails(orderDetails) },
      onOrder: order => orderQuery.replace(previous => ({ ...previous, order }))
    }), 'Custom order packed.', order => {
      guard.allow()
      navigate('/orders/' + encodeURIComponent(order.orderId))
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
          {(supplied.length > 0 || !attachments.length) && <ArtworkGallery images={supplied} />}
          {design && <>
            <div className="flex flex-wrap gap-2 mt-3">
              <button className="button" type="button" onClick={() => { setLarge(false); setZoom(true) }}><ZoomIn size={16} /> Zoom design</button>
              <a className="button" href={seededCopy || design} download={request.id + '-design.png'} target={seededCopy ? undefined : '_blank'} rel="noreferrer"><Download size={16} /> Download design</a>
            </div>
          </>}
          {attachments.length > 0 && <div className="mt-3"><ArtworkGallery images={attachments} disabled={busy}
            onRemove={index => setAttachments(attachments.filter((_, position) => position !== index))} /></div>}
          <FormField label="Add request images" className="mt-3" error={fileError || statusWrite.errors.artwork || statusWrite.errors['items.0.artwork']}
            hint="Attach the customer’s files here. Extra images stay in this browser.">
            <input type="file" multiple accept="image/jpeg,image/png" disabled={busy} onChange={event => {
              try {
                setAttachments([...attachments, ...artworkFiles(event.target.files)])
                setFileError('')
              } catch (error) { setFileError(error.message) }
              event.target.value = ''
            }} />
          </FormField>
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
            {[['Name', request.name], ['Phone', request.phone], ['Size', request.size], ['Colour', request.color], ['Quantity', request.qty]].map(([label, value]) =>
              <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}
          </dl>
          <div className="grid gap-3 mt-3">
            <FormField label="Category">
              <Select options={[{ value: '', label: 'Choose a category' }, ...groups.map(group => ({ value: group.slug, label: group.name }))]}
                disabled={busy} value={production.category} onChange={event => setProduction({ ...production, category: event.target.value })} />
            </FormField>
            <FormField label="Design">
              <Select options={[{ value: '', label: 'No catalogue design' }, ...artwork.map(design => ({ value: design.id, label: design.name }))]}
                disabled={busy} value={production.designId} onChange={event => setProduction({ ...production, designId: event.target.value })} />
            </FormField>
            {production.designId && <p>Design ID <DesignReference id={production.designId} numbers={numbers} /></p>}
            <FormField label="Design placement" error={statusWrite.errors.placement || statusWrite.errors['items.0.instructions']}
              hint="Enter placement from the customer when it is missing from the request.">
              <textarea disabled={busy} maxLength={1989} value={production.placement} onChange={event => setProduction({ ...production, placement: event.target.value })} />
            </FormField>
            <div><button className="button" type="button" disabled={busy || !productionDirty}
              onClick={() => productionWrite.run(persistProduction, 'Request details saved.')}>Save request details</button></div>
          </div>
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
          <ScreenState query={orderQuery}>{({ order, catalogue }) => order ? <div className="flex flex-wrap items-center gap-3">
            <Link className="table-link" to={'/orders/' + encodeURIComponent(order.orderId)}>{order.orderId}</Link>
            <StatusBadge status={order.status} />
            {order.status === 'PLACED' && <button className="button primary" type="button" disabled={busy} onClick={() => finishOrder(catalogue)}>Finish packing</button>}
          </div> : <form noValidate onSubmit={event => { event.preventDefault(); finishOrder(catalogue) }}>
            <RequestOrderFields details={orderDetails} catalogue={catalogue} requestedColour={request.color} errors={statusWrite.errors}
              disabled={busy} onChange={changes => setOrderDetails(previous => ({ ...previous, ...changes }))} />
            <div className="form-actions"><button type="submit" className="button primary" disabled={busy}>
              {statusWrite.busy ? 'Saving…' : request.status === 'COMPLETED' ? 'Create packed order' : 'Mark completed'}
            </button></div>
          </form>}</ScreenState>
        </FormSection>}
      </div>
    </div>
    {zoom && <Modal title="Design preview" className="wide" onClose={() => setZoom(false)}>
      <button className="button small mb-2" type="button" onClick={() => setLarge(previous => !previous)}>{large ? 'Fit image' : 'Zoom in'}</button>
      <div className="design-zoom"><ImagePreview src={design} fallback={seededCopy} alt={'Design for ' + request.id} className={large ? 'zoomed-design' : 'zoom-design'} /></div>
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
