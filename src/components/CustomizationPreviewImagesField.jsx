import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import FormField from './FormField.jsx'
import ImagePreview from './ImagePreview.jsx'
import { resolveAssetUrl } from '../services/api.js'
import { customOptions } from '../services/customOptions.js'

const ACCEPT = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'

export default function CustomizationPreviewImagesField({ categorySlug, colors, value = [], onChange, disabled }) {
  return <section className="grid gap-3 rounded-md border border-border p-3">
    <div>
      <h4>T-Shirt Color Image Upload</h4>
      <p className="muted">Upload the front and back garment images used in the customer preview. Images are stored in MongoDB.</p>
    </div>
    {colors.length ? <div className="grid gap-4">
      {colors.map(color => {
        const row = value.find(item => item.color === color) ?? { color }
        return <div key={color} className="grid gap-3 rounded-md border border-border p-3">
          <strong>{color}</strong>
          <div className="grid gap-4 md:grid-cols-2">
            {['front', 'back'].map(side => <PreviewSideField
              key={side}
              categorySlug={categorySlug}
              color={color}
              side={side}
              value={row[side + 'ImageUrl']}
              fileName={row[side + 'ImageFileName']}
              disabled={disabled}
              onSaved={images => onChange(images)}
            />)}
          </div>
        </div>
      })}
    </div> : <p className="muted">Add colours above to configure preview images.</p>}
  </section>
}

function PreviewSideField({ categorySlug, color, side, value, fileName, disabled, onSaved }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function upload(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setError('Only JPG, PNG, or WEBP images are allowed.')
    if (file.size > 5 * 1024 * 1024) return setError('Image must be 5 MB or smaller.')
    setError('')
    setBusy(true)
    try {
      const result = await customOptions.uploadPreviewImage(categorySlug, color, side, file, Boolean(value))
      onSaved(result.colorPreviewImages)
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setError('')
    setBusy(true)
    try {
      const result = await customOptions.removePreviewImage(categorySlug, color, side)
      onSaved(result?.colorPreviewImages ?? [])
    } catch (removeError) {
      setError(removeError.message)
    } finally {
      setBusy(false)
    }
  }

  return <div className="grid grid-cols-[90px_1fr] items-start gap-3">
    <ImagePreview src={resolveAssetUrl(value)} alt={`${color} ${side} garment preview`} className="editor-thumb" />
    <div className="min-w-0 space-y-2">
      <FormField label={`${side[0].toUpperCase()}${side.slice(1)} image`} error={error} hint="JPG, PNG or WEBP, up to 5 MB.">
        <input type="file" accept={ACCEPT} disabled={busy || disabled} onChange={upload} />
      </FormField>
      <div className="flex items-center gap-3">
        <small className="muted">{busy ? 'Uploading…' : value ? `Uploaded: ${fileName || value.split('/').pop()}` : 'No image uploaded yet.'}</small>
        {value && <button type="button" className="button small" disabled={busy || disabled} onClick={remove}><Trash2 size={14} /> Remove</button>}
      </div>
    </div>
  </div>
}
