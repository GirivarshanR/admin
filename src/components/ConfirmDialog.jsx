import Modal from './Modal.jsx'

export default function ConfirmDialog({ title, children, label = 'Confirm', onCancel, onConfirm, busy, form }) {
  return <Modal title={title} onClose={onCancel} busy={busy}>
    {children && <div className="confirm-content">{children}</div>}
    <div className="form-actions">
      <button className="button" type="button" onClick={onCancel} disabled={busy}>Go back</button>
      <button className="button primary" type={form ? 'submit' : 'button'} form={form} onClick={onConfirm} disabled={busy}>{busy ? 'Working…' : label}</button>
    </div>
  </Modal>
}
