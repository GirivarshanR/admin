import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import FormField from '../../components/FormField.jsx'
import Toggle from '../../components/Toggle.jsx'

export default function TopBarMessageForm({ message, errors, busy, onChange, onSave, onDiscard }) {
  const [saving, setSaving] = useState(false)
  const change = (key, value) => onChange({ ...message, [key]: value })

  async function save() {
    setSaving(true)
    try { await onSave(message) } finally { setSaving(false) }
  }

  return <article className="rounded-lg border border-border">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border-b border-border bg-surface px-4 py-2">
      <h3>{message.text || 'New message'}</h3>
      {!message._id && <button className="icon-button subtle" type="button" aria-label="Discard draft" disabled={busy} onClick={onDiscard}><Trash2 size={16} /></button>}
    </div>
    <div className="grid gap-3 p-3">
      <FormField label="Message" required error={errors.text}>
        <input value={message.text ?? ''} onChange={event => change('text', event.target.value)} />
      </FormField>
      <div className="form-grid">
        <FormField label="Order"><input type="number" value={message.order ?? 0} onChange={event => change('order', Number(event.target.value))} /></FormField>
        <div className="flex items-end"><Toggle label="Active" checked={message.active} onChange={value => change('active', value)} /></div>
      </div>
      <div className="form-actions">
        <button className="button primary" type="button" disabled={busy || saving} onClick={save}>{saving ? 'Saving…' : 'Save message'}</button>
      </div>
    </div>
  </article>
}
