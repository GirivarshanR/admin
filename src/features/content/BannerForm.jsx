import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import FormField from '../../components/FormField.jsx'
import Select from '../../components/Select.jsx'
import Toggle from '../../components/Toggle.jsx'
import UploadImageField from '../../components/UploadImageField.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import { resolveAssetUrl } from '../../services/api.js'

const positionOptions = [
  { value: 'left-bottom', label: 'Bottom left' },
  { value: 'right-bottom', label: 'Bottom right' },
  { value: 'right-middle', label: 'Middle right' },
  { value: 'left-middle', label: 'Middle left' }
]

const colorOptions = [
  { value: 'white', label: 'White' },
  { value: 'dark', label: 'Black' },
  { value: 'outline', label: 'Outline' }
]

export default function BannerForm({ banner, errors, disabled, onChange, onSave, onDelete }) {
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState('desktop')
  const busy = disabled || saving || uploading
  const mobilePreview = preview === 'mobile'
  const previewImage = (mobilePreview && banner.imageUrlMobile) || banner.imageUrl
  const change = (key, value) => onChange(current => ({ ...current, [key]: value }))

  async function save() {
    setSaving(true)
    try { await onSave(banner) } finally { setSaving(false) }
  }

  return <article className="rounded-lg border border-border">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border-b border-border bg-surface px-4 py-2">
      <h3>{banner.buttonLabel || 'New hero banner'}</h3>
      <button className="icon-button subtle" type="button" disabled={busy}
        aria-label={(banner._id ? 'Delete ' : 'Discard ') + (banner.buttonLabel || 'new hero banner')} onClick={onDelete}>
        <Trash2 size={16} />
      </button>
    </div>
    <div className="banner-editor">
      <fieldset className="grid min-w-0 gap-3" disabled={busy} aria-label="Banner settings">
        <UploadImageField label="Main photo" required value={banner.imageUrl} error={errors.imageUrl}
          onChange={url => change('imageUrl', url)} onUploadingChange={setUploading} />
        <UploadImageField label="Mobile photo (optional)" value={banner.imageUrlMobile} error={errors.imageUrlMobile}
          onChange={url => change('imageUrlMobile', url)} onUploadingChange={setUploading} />
        {banner.imageUrlMobile && <button className="button small justify-self-start" type="button"
          onClick={() => change('imageUrlMobile', '')}>Remove mobile photo</button>}
        <FormField label="Link" required error={errors.link}>
          <input value={banner.link ?? ''} onChange={event => change('link', event.target.value)} />
        </FormField>
        <FormField label="Button label" required error={errors.buttonLabel}>
          <input value={banner.buttonLabel ?? ''} onChange={event => change('buttonLabel', event.target.value)} />
        </FormField>
        <FormField label="Button placement" error={errors.buttonPosition}>
          <Select options={positionOptions} value={banner.buttonPosition ?? 'left-middle'}
            onChange={event => change('buttonPosition', event.target.value)} />
        </FormField>
        <FormField label="Button color" error={errors.buttonColor}>
          <Select options={colorOptions} value={banner.buttonColor ?? 'white'}
            onChange={event => change('buttonColor', event.target.value)} />
        </FormField>
        <Toggle label="Active banner" checked={banner.active} onChange={value => change('active', value)} />
        <div className="form-actions">
          <button className="button primary" type="button" onClick={save}>
            {saving ? 'Saving…' : 'Save hero banner'}
          </button>
        </div>
      </fieldset>
      <div className="grid min-w-0 gap-2 content-start">
        <h3>Live preview</h3>
        <div className="banner-preview-switch" role="group" aria-label="Preview size">
          <button className="button small" type="button" aria-pressed={!mobilePreview}
            onClick={() => setPreview('desktop')}>Desktop</button>
          <button className="button small" type="button" aria-pressed={mobilePreview}
            onClick={() => setPreview('mobile')}>Mobile</button>
        </div>
        <div className="banner-preview" data-position={banner.buttonPosition ?? 'left-middle'}
          data-viewport={preview} data-image={mobilePreview && banner.imageUrlMobile ? 'mobile' : 'main'}>
          {previewImage && <ImagePreview src={resolveAssetUrl(previewImage)} className="banner-preview-image" />}
          <div className="banner-preview-copy">
            {banner.buttonLabel && (
              <span className="hero-button-preview" data-color={banner.buttonColor ?? 'white'}>
                {banner.buttonLabel}
              </span>
            )}
            {banner.link && <span className="banner-preview-link">{banner.link}</span>}
          </div>
        </div>
      </div>
    </div>
  </article>
}
