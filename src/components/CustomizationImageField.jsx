import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import FormField from './FormField.jsx'
import ImagePreview from './ImagePreview.jsx'
import { resolveAssetUrl } from '../services/api.js'

export default function CustomizationImageField({ value, fileName, onUpload, onRemove, disabled }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleFile(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG, or WEBP images are allowed.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await onUpload(file, Boolean(value))
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setError('')
    setBusy(true)
    try { await onRemove() } catch (removeError) { setError(removeError.message) } finally { setBusy(false) }
  }

  return <div className="grid gap-3 md:grid-cols-[120px_1fr] items-start">
    <ImagePreview src={resolveAssetUrl(value)} alt="Category preview" className="editor-thumb" />
    <div className="min-w-0 space-y-2">
      <FormField label="Category image" error={error} hint="JPG, PNG or WEBP, up to 5 MB. This appears on /custom.">
        <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" disabled={busy || disabled} onChange={handleFile} />
      </FormField>
      <div className="flex items-center gap-3">
        <small className="muted">{busy ? 'Uploading…' : value ? `Uploaded: ${fileName || value.split('/').pop()}` : 'No image uploaded yet.'}</small>
        {value && <button type="button" className="button small" disabled={busy || disabled} onClick={remove}><Trash2 size={14} /> Remove</button>}
      </div>
    </div>
  </div>
}
