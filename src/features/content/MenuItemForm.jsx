import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
import FormField from '../../components/FormField.jsx'
import Toggle from '../../components/Toggle.jsx'

export default function MenuItemForm({ item, itemType = 'menu link', errors, busy, autoFocus, onChange, onSave, onDiscard, children }) {
  const [saving, setSaving] = useState(false)
  const change = (key, value) => onChange({ ...item, [key]: value })

  async function save() {
    setSaving(true)
    try { await onSave(item) } finally { setSaving(false) }
  }

  return <article className="rounded-lg border border-border">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border-b border-border bg-surface px-4 py-2">
      <h3>{item.label || 'New ' + itemType}</h3>
      {onDiscard && <button className="icon-button subtle" type="button" aria-label={item._id ? 'Cancel editing' : 'Discard draft'}
        disabled={busy} onClick={onDiscard}>{item._id ? <X size={16} /> : <Trash2 size={16} />}</button>}
    </div>
    <div className="grid gap-3 p-3">
      <div className="form-grid">
        <FormField label="Label" required error={errors.label}><input autoFocus={autoFocus && !item.label} disabled={busy} value={item.label ?? ''} onChange={event => change('label', event.target.value)} /></FormField>
        <FormField label="Link" required error={errors.link}><input autoFocus={autoFocus && Boolean(item.label)} disabled={busy} value={item.link ?? ''} onChange={event => change('link', event.target.value)} /></FormField>
      </div>
      <div className="form-grid">
        <FormField label="Order"><input type="number" disabled={busy} value={item.order ?? 0} onChange={event => change('order', Number(event.target.value))} /></FormField>
        <div className="flex items-end"><Toggle label="Active" checked={item.active} disabled={busy} onChange={value => change('active', value)} /></div>
      </div>
      {children}
      <div className="form-actions">
        <button className="button primary" type="button" disabled={busy || saving} onClick={save}>{saving ? 'Saving…' : 'Save ' + itemType}</button>
      </div>
    </div>
  </article>
}
