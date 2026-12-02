import { useCallback, useId, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { returns } from '../../services/index.js'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'
import { itemVariant } from './ReturnCreate.jsx'

const actions = {
  reject: { title: 'Reject this return?', label: 'Reject return', notice: 'Return rejected.' },
  receive: { title: 'Mark items as received?', label: 'Confirm receipt', notice: 'Returned items received.' },
  refund: { title: 'Record a demo refund?', label: 'Confirm demo refund', notice: 'Demo refund recorded.' }
}

export default function ReturnDetail() {
  const { id } = useParams()
  const load = useCallback(() => returns.get(id), [id])
  const query = useQuery(load)

  return <ScreenState query={query}>{record => record
    ? <ReturnView key={id} record={record} onSaved={saved => query.replace(() => saved)} />
    : <NotFound title="Return not found" back="/returns" label="Back to returns" />
  }</ScreenState>
}

function ReturnView({ record, onSaved }) {
  const [action, setAction] = useState('')
  const [reason, setReason] = useState('')
  const [restock, setRestock] = useState([])
  const [amount, setAmount] = useState('')
  const formId = useId()
  const mutation = useMutation()
  const guard = useUnsaved(Boolean(action))
  const actionInfo = actions[action]
  const maximum = record.maxRefundPaise / 100
  const close = () => setAction('')

  function open(next) {
    setReason('')
    setRestock([])
    setAmount(String(maximum))
    mutation.setErrors({})
    setAction(next)
  }

  function submitAction() {
    const operations = {
      reject: () => returns.reject(record.id, reason),
      receive: () => returns.receive(record.id, restock),
      refund: () => returns.refund(record.id, amount)
    }
    mutation.run(operations[action], actionInfo.notice, saved => { onSaved(saved); close() })
  }

  return <>
    <div className="detail-heading">
      <div>
        <Link className="inline-flex items-center gap-1 muted" to="/returns"><ArrowLeft size={14} /> Returns &amp; Refunds</Link>
        <div className="mt-2 flex items-center gap-3"><h2>{record.id}</h2><StatusBadge status={record.status} /></div>
        <p className="muted mt-1">{record.customer} · <Link className="text-link" to={'/orders/' + record.orderId}>{record.orderId}</Link></p>
      </div>
    </div>
    <div className="detail-grid">
      <div className="grid content-start gap-4">
        <FormSection title="Returned items">
          <ul className="grid gap-3">
            {record.items.map(item => <li className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3" key={item.lineIndex}>
              <div><p className="font-bold">{item.name}</p><p className="muted">{itemVariant(item)}</p>
                {item.restocked && <small>Restocked</small>}
              </div>
              <div>{item.qty} {item.qty === 1 ? 'unit' : 'units'}</div>
            </li>)}
          </ul>
          <p className="mt-3 whitespace-pre-wrap break-words"><strong>Return reason</strong><br />{record.reason}</p>
        </FormSection>
        <FormSection title="Timeline">
          <ol className="timeline">{record.timeline.map(entry => <li key={entry.status}>
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={entry.status} /><time className="muted" dateTime={entry.at}>{displayDate(entry.at)}</time></div>
            {entry.detail && <p>{entry.detail}</p>}
          </li>)}</ol>
        </FormSection>
      </div>
      <div className="grid content-start gap-4">
        <FormSection title="Refund">
          <dl className="detail-values">
            <div><dt>Refundable item amount</dt><dd>{money(maximum)}</dd></div>
            {record.refund && <>
              <div><dt>Recorded amount</dt><dd>{money(record.refund.amountPaise / 100)}</dd></div>
              <div><dt>Demo reference</dt><dd>{record.refund.reference}</dd></div>
            </>}
          </dl>
          {record.status === 'RECEIVED' && <div className="form-actions">
            <button className="button primary" type="button" onClick={() => open('refund')}>Record demo refund</button>
          </div>}
        </FormSection>
        {['REQUESTED', 'APPROVED'].includes(record.status) && <FormSection title="Return actions">
          <div className="flex flex-wrap gap-2">
            {record.status === 'REQUESTED' ? <button className="button primary" type="button" disabled={mutation.busy}
              onClick={() => mutation.run(() => returns.approve(record.id), 'Return approved.', onSaved)}>Approve return</button>
              : <button className="button primary" type="button" onClick={() => open('receive')}>Mark received</button>}
            <button className="button" type="button" disabled={mutation.busy} onClick={() => open('reject')}>Reject return</button>
          </div>
        </FormSection>}
      </div>
    </div>
    {actionInfo && <ConfirmDialog title={actionInfo.title} label={actionInfo.label} busy={mutation.busy}
      form={formId} onCancel={close}>
      <form id={formId} className="grid gap-3" noValidate onSubmit={event => { event.preventDefault(); submitAction() }}>
        {action === 'reject' && <FormField label="Rejection reason" required error={mutation.errors.reason}>
          <textarea value={reason} disabled={mutation.busy} onChange={event => setReason(event.target.value)} />
        </FormField>}
        {action === 'receive' && <>
          <p>Select the received items that can be returned to stock.</p>
          {record.items.map(item => <label className="flex items-start gap-2" key={item.lineIndex}>
            <input className="mt-0.5" type="checkbox" checked={restock.includes(item.lineIndex)} disabled={mutation.busy}
              onChange={event => {
                const selected = event.target.checked
                setRestock(previous => selected ? [...previous, item.lineIndex] : previous.filter(index => index !== item.lineIndex))
              }} />
            <span>Restock {item.qty} × {item.name}<small className="block muted">{itemVariant(item)}</small></span>
          </label>)}
        </>}
        {action === 'refund' && <FormField label="Demo refund amount (Rs)" required error={mutation.errors.amount}
          hint={'Maximum ' + money(maximum) + '. This records a refund in the demo.'}>
          <input type="number" min={maximum ? '.01' : '0'} max={maximum} step=".01"
            value={amount} disabled={mutation.busy} onChange={event => setAmount(event.target.value)} />
        </FormField>}
      </form>
    </ConfirmDialog>}
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
