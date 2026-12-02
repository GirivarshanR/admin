import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import FormField from '../../components/FormField.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import Toggle from '../../components/Toggle.jsx'
import { resolveAssetUrl } from '../../services/api.js'
import HeroImageUpload from './HeroImageUpload.jsx'

export default function HeroBannerForm({ banner, errors, busy, onChange, onSave, onDiscard }) {
  const [saving, setSaving] = useState(false)
  const change = (key, value) => onChange({ ...banner, [key]: value })
  const input = (key, label, required) => <FormField label={label} required={required} error={errors[key]}>
    <input value={banner[key] ?? ''} onChange={event => change(key, event.target.value)} />
  </FormField>
  const preview = resolveAssetUrl(banner.imageUrl)

  async function save() {
    setSaving(true)
    try { await onSave(banner) } finally { setSaving(false) }
  }

  return <article className="border border-border">
    <div className="flex items-center justify-between gap-3 px-3 py-2 bg-surface border-b border-border">
      <h3>{banner.title || 'New hero banner'}</h3>
      {!banner._id && <button className="icon-button subtle" type="button" aria-label="Discard draft" disabled={busy} onClick={onDiscard}><Trash2 size={16} /></button>}
    </div>
    <div className="banner-editor">
      <div className="grid gap-3">
        <div className="form-grid">{input('eyebrow', 'Eyebrow')}{input('title', 'Title', true)}</div>
        <FormField label="Text"><textarea value={banner.text ?? ''} onChange={event => change('text', event.target.value)} /></FormField>
        {input('link', 'Link', true)}
        <HeroImageUpload label="Image" required value={banner.imageUrl} error={errors.imageUrl} onChange={url => change('imageUrl', url)} />
        <HeroImageUpload label="Image (mobile)" value={banner.imageUrlMobile} error={errors.imageUrlMobile} onChange={url => change('imageUrlMobile', url)} />
        <div className="form-grid">
          <FormField label="Order"><input type="number" value={banner.order ?? 0} onChange={event => change('order', Number(event.target.value))} /></FormField>
          <div className="flex items-end"><Toggle label="Active" checked={banner.active} onChange={value => change('active', value)} /></div>
        </div>
        <div className="form-actions">
          <button className="button primary" type="button" disabled={busy || saving} onClick={save}>{saving ? 'Saving…' : 'Save banner'}</button>
        </div>
      </div>
      <div className="grid gap-2 content-start">
        <h3>Live preview</h3>
        <div className="banner-preview">
          {preview && <ImagePreview src={preview} className="banner-preview-image" />}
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
