import { useState } from 'react'
import FormField from './FormField.jsx'
import ImagePreview from './ImagePreview.jsx'
import { apiUpload, resolveAssetUrl } from '../services/api.js'

export default function UploadImageField({ label = 'Image', value, onChange, error, required, onUploadingChange }) {
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  async function handleFile(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    onUploadingChange?.(true)
    setUploadError('')
    try {
      const { url } = await apiUpload('/api/uploads', file)
      onChange(url)
    } catch (uploadErr) {
      setUploadError(uploadErr.message)
    } finally {
      setUploading(false)
      onUploadingChange?.(false)
    }
  }

  return <div className="image-field">
    <ImagePreview src={resolveAssetUrl(value)} alt={label + ' preview'} className="editor-thumb" />
    <div className="min-w-0 space-y-2">
      <FormField label={label} required={required} error={error || uploadError} hint="JPG, PNG or WEBP, up to 5 MB.">
        <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" disabled={uploading} onChange={handleFile} />
      </FormField>
      <small className="muted">{uploading ? 'Uploading…' : value ? 'Uploaded: ' + value.split('/').pop() : 'No image uploaded yet.'}</small>
    </div>
  </div>
}
