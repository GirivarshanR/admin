import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import Modal from '../../components/Modal.jsx'
import Select from '../../components/Select.jsx'
import Toggle from '../../components/Toggle.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useUnsaved } from '../../components/useScreen.js'
import { coupons } from '../../services/index.js'

const blank = { code: '', type: 'percent', percent: '', amount: '', minOrder: 0, start: '', end: '', limit: '', active: true }

export default function CouponForm({ coupon, onClose, onSaved }) {
  const initial = coupon ?? blank
  const [draft, setDraft] = useState(initial)
  const [discard, setDiscard] = useState(false)
  const mutation = useMutation()
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const guard = useUnsaved(dirty)
  const requestClose = () => dirty ? setDiscard(true) : onClose()
  const change = (key, value) => setDraft(previous => ({ ...previous, [key]: value }))
  const field = (key, label, type = 'text', step) => <FormField label={label} required error={mutation.errors[key]}>
    <input type={type} step={step} value={draft[key] ?? ''} onChange={event => change(key, key === 'code' ? event.target.value.toUpperCase() : event.target.value)} />
  </FormField>

  return <>
    <Modal title={coupon ? 'Edit coupon' : 'New coupon'} onClose={requestClose} busy={mutation.busy}>
      <form noValidate onSubmit={event => {
        event.preventDefault()
        mutation.run(() => coupon ? coupons.update(coupon.code, draft) : coupons.create(draft), 'Coupon saved.', onSaved)
      }}>
        <div className="form-grid">
          {field('code', 'Coupon code')}
          <FormField label="Discount type" required error={mutation.errors.type}>
            <Select options={[{ value: 'percent', label: 'Percentage' }, { value: 'flat', label: 'Flat amount' }]} value={draft.type}
              onChange={event => change('type', event.target.value)} />
          </FormField>
          {draft.type === 'percent' ? field('percent', 'Percent off', 'number', '.01') : field('amount', 'Amount off (Rs)', 'number', '.01')}
          {field('minOrder', 'Minimum order (Rs)', 'number', '.01')}
          {field('start', 'Start date', 'date')}{field('end', 'End date', 'date')}
          {field('limit', 'Usage limit', 'number', '1')}
          <div className="self-end"><Toggle label="Coupon active" checked={draft.active} onChange={value => change('active', value)} /></div>
        </div>
        <div className="form-actions">
          <button className="button" type="button" onClick={requestClose} disabled={mutation.busy}>Close</button>
          <button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Save coupon'}</button>
        </div>
      </form>
    </Modal>
    {discard && <ConfirmDialog title="Discard unsaved changes?" label="Discard changes" onCancel={() => setDiscard(false)} onConfirm={onClose} />}
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
