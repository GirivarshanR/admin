import { useState } from 'react'
import FormField from '../../components/FormField.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import { resolveAssetUrl } from '../../services/api.js'
import { categoryContent } from '../../services/index.js'

export default function CategoryImageUpload({ value, onChange, error }) {
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  async function handleFile(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    setUploadError('')
    try {
      const { url } = await categoryContent.upload(file)
      onChange(url)
    } catch (uploadErr) {
      setUploadError(uploadErr.message)
    } finally {
      setUploading(false)
    }
  }

  return <div className="image-field">
    <ImagePreview src={resolveAssetUrl(value)} alt="Category image preview" className="editor-thumb" />
    <div className="min-w-0 space-y-2">
      <FormField label="Image" error={error || uploadError} hint="JPG, PNG or WEBP, up to 5 MB.">
        <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" disabled={uploading} onChange={handleFile} />
      </FormField>
      <small className="muted">{uploading ? 'Uploading…' : value ? 'Uploaded: ' + value.split('/').pop() : 'No image uploaded yet.'}</small>
    </div>
  </div>
}
