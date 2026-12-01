import { useCallback, useState } from 'react'
import { ArrowLeft, Download, ZoomIn } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import ScreenState, { EmptyState, NotFound } from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import Modal from '../../components/Modal.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { customRequests, isRequestFinal, nextRequestStatus } from '../../services/index.js'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'
import { imageUrlAllowed } from '../../utils/validate.js'

const actions = { QUOTED: 'Mark quoted', APPROVED: 'Mark approved', PRINTING: 'Start printing', COMPLETED: 'Mark completed' }

export default function CustomRequestDetail() {
  const { id } = useParams()
  const load = useCallback(() => customRequests.get(id), [id])
  const query = useQuery(load)
  return <ScreenState query={query}>{request => request
    ? <RequestView key={id} initial={request} />
    : <NotFound title="Custom request not found" back="/custom-requests" label="Back to custom requests" />
  }</ScreenState>
}

function RequestView({ initial }) {
  const [request, setRequest] = useState(initial)
  const [quote, setQuote] = useState(initial.quote ?? '')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [large, setLarge] = useState(false)
  const statusWrite = useMutation()
  const noteWrite = useMutation()
  const final = isRequestFinal(request.status)
  const next = nextRequestStatus(request.status)
  const quoteDirty = String(quote) !== String(request.quote ?? '')
  const guard = useUnsaved(!final && (quoteDirty || Boolean(note || reason)))
  const seededCopy = /^CR[1-5]$/.test(request.id) && request.designUrl === 'https://placehold.co/600x600/png?text=Design+' + request.id
    ? '/designs/' + request.id + '.png' : ''
  const design = imageUrlAllowed(request.designUrl) ? request.designUrl : ''
  const busy = statusWrite.busy || noteWrite.busy

  function saveStatus(status, quoteValue) {
    const input = { ...(status && { status }), ...(quoteValue && { quote }), ...(status === 'REJECTED' && { rejectReason: reason }) }
    statusWrite.run(() => customRequests.update(request.id, input), status ? 'Request marked ' + status.toLowerCase() + '.' : 'Quote saved.', saved => {
      setRequest(saved)
      if (quoteValue || isRequestFinal(saved.status)) setQuote(saved.quote ?? '')
      if (status === 'REJECTED') { setRejecting(false); setReason('') }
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
          {design ? <>
            <ImagePreview src={design} fallback={seededCopy} alt={'Design for ' + request.id} className="design-preview" />
            <div className="flex flex-wrap gap-2 mt-3">
              <button className="button" type="button" onClick={() => { setLarge(false); setZoom(true) }}><ZoomIn size={16} /> Zoom design</button>
              <a className="button" href={seededCopy || design} download={request.id + '-design.png'} target={seededCopy ? undefined : '_blank'} rel="noreferrer"><Download size={16} /> Download design</a>
            </div>
          </> : <EmptyState title="No design supplied">This request has no design attachment.</EmptyState>}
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
        </FormSection>
        <FormSection title="Quote and status">
          {final ? <div className="grid gap-3">
            <p><strong>Quote</strong><br />{request.quote == null ? '—' : money(request.quote)}</p>
            {request.rejectReason && <p><strong>Rejection reason</strong><br />{request.rejectReason}</p>}
          </div> : <form noValidate onSubmit={event => {
            event.preventDefault()
            const action = event.nativeEvent.submitter?.value
            if (action === 'quote') saveStatus(undefined, true)
            else saveStatus(next, next === 'QUOTED' || quoteDirty)
          }}>
            <FormField label="Quote (Rs)" required={next === 'QUOTED'} error={!rejecting && statusWrite.errors.quote}>
              <input type="number" min=".01" step=".01" value={quote} onChange={event => setQuote(event.target.value)} />
            </FormField>
            <div className="flex flex-wrap gap-2 mt-3">
              <button className="button" type="submit" value="quote" disabled={busy || !quoteDirty}>Save quote</button>
              {next && <button className="button primary" type="submit" value="advance" disabled={busy}>{statusWrite.busy ? 'Saving…' : actions[next]}</button>}
              <button className="button" type="button" disabled={busy} onClick={() => { setRejecting(true); statusWrite.setErrors({}) }}>Reject request</button>
            </div>
          </form>}
        </FormSection>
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
