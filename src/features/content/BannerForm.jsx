import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import FormField from '../../components/FormField.jsx'
import Toggle from '../../components/Toggle.jsx'
import UploadImageField from '../../components/UploadImageField.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import { resolveAssetUrl } from '../../services/api.js'

export default function BannerForm({ banner, errors, disabled, onChange, onSave, onDelete }) {
  const [saving, setSaving] = useState(false)
  const change = (key, value) => onChange({ ...banner, [key]: value })
  const input = (key, label, required) => <FormField label={label} required={required} error={errors[key]}>
    <input value={banner[key] ?? ''} onChange={event => change(key, event.target.value)} />
  </FormField>

  async function save() {
    setSaving(true)
    try { await onSave(banner) } finally { setSaving(false) }
  }

  return <article className="rounded-lg border border-border">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border-b border-border bg-surface px-4 py-2">
      <h3>{banner.title || 'New hero banner'}</h3>
      <button className="icon-button subtle" type="button" disabled={disabled || saving}
        aria-label={(banner._id ? 'Delete ' : 'Discard ') + (banner.title || 'new hero banner')} onClick={onDelete}>
        <Trash2 size={16} />
      </button>
    </div>
    <div className="banner-editor">
      <div className="grid gap-3">
        {input('eyebrow', 'Eyebrow')}
        {input('title', 'Title', true)}
        <FormField label="Text" error={errors.text}>
          <textarea value={banner.text ?? ''} onChange={event => change('text', event.target.value)} />
        </FormField>
        {input('link', 'Link', true)}
        <UploadImageField label="Desktop image" required value={banner.imageUrl} error={errors.imageUrl}
          onChange={url => change('imageUrl', url)} />
        <UploadImageField label="Mobile image" value={banner.imageUrlMobile} error={errors.imageUrlMobile}
          onChange={url => change('imageUrlMobile', url)} />
        <div className="form-grid">
          <FormField label="Order" error={errors.order}>
            <input type="number" value={banner.order ?? 0} onChange={event => change('order', Number(event.target.value))} />
          </FormField>
          <div className="flex items-end">
            <Toggle label="Active banner" checked={banner.active} onChange={value => change('active', value)} />
          </div>
        </div>
        <div className="form-actions">
          <button className="button primary" type="button" disabled={disabled || saving} onClick={save}>
            {saving ? 'Saving…' : 'Save hero banner'}
          </button>
        </div>
      </div>
      <div className="grid gap-2 content-start">
        <h3>Live preview</h3>
        <div className="banner-preview">
          {banner.imageUrl && <ImagePreview src={resolveAssetUrl(banner.imageUrl)} className="banner-preview-image" />}
          <div className="banner-preview-copy">
            {banner.eyebrow && <small>{banner.eyebrow}</small>}
            <h3>{banner.title || 'Banner title'}</h3>
            {banner.text && <p>{banner.text}</p>}
            {banner.link && <span className="preview-link">{banner.link}</span>}
          </div>
        </div>
      </div>
    </div>
  </article>
}
