import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import FormField from '../../components/FormField.jsx'
import Toggle from '../../components/Toggle.jsx'

export default function MenuItemForm({ item, errors, busy, autoFocus, onChange, onSave, onDiscard }) {
  const [saving, setSaving] = useState(false)
  const change = (key, value) => onChange({ ...item, [key]: value })

  async function save() {
    setSaving(true)
    try { await onSave(item) } finally { setSaving(false) }
  }

  return <article className="border border-border">
    <div className="flex items-center justify-between gap-3 px-3 py-2 bg-surface border-b border-border">
      <h3>{item.label || 'New menu link'}</h3>
      {!item._id && <button className="icon-button subtle" type="button" aria-label="Discard draft" disabled={busy} onClick={onDiscard}><Trash2 size={16} /></button>}
    </div>
    <div className="grid gap-3 p-3">
      <div className="form-grid">
        <FormField label="Label" required error={errors.label}><input autoFocus={autoFocus && !item.label} value={item.label ?? ''} onChange={event => change('label', event.target.value)} /></FormField>
        <FormField label="Link" required error={errors.link}><input autoFocus={autoFocus && Boolean(item.label)} value={item.link ?? ''} onChange={event => change('link', event.target.value)} /></FormField>
      </div>
      <div className="form-grid">
        <FormField label="Order"><input type="number" value={item.order ?? 0} onChange={event => change('order', Number(event.target.value))} /></FormField>
        <div className="flex items-end"><Toggle label="Active" checked={item.active} onChange={value => change('active', value)} /></div>
      </div>
      <div className="form-actions">
        <button className="button primary" type="button" disabled={busy || saving} onClick={save}>{saving ? 'Saving…' : 'Save menu link'}</button>
      </div>
    </div>
  </article>
}
