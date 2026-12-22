import { useId, useState } from 'react'
import FormField from './FormField.jsx'
import ImagePreview from './ImagePreview.jsx'
import { apiDelete, apiUpload, resolveAssetUrl } from '../services/api.js'

const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_BYTES = 5 * 1024 * 1024

export default function CollectionImageField({ slug, name, value, onChange, disabled }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileId = useId()

  async function upload(file) {
    if (!file) return
    if (!ACCEPTED.has(file.type) || !file.size || file.size > MAX_BYTES) {
      setError('Choose a JPG, PNG, or WEBP file up to 5 MB.')
      return
    }
    setError('')
    setBusy(true)
    try {
      const { imageUrl } = await apiUpload(`/api/admin/collections/${encodeURIComponent(slug)}/image`, file)
      onChange(imageUrl)
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    setError('')
    try {
      await apiDelete(`/api/admin/collections/${encodeURIComponent(slug)}/image`)
      onChange('')
    } catch (deleteError) {
      setError(deleteError.message)
    } finally {
      setBusy(false)
    }
  }

  return <div className="image-field">
    <ImagePreview src={resolveAssetUrl(value)} alt={name + ' preview'} className="editor-thumb" />
    <div className="min-w-0 space-y-2">
      <FormField label={name + ' image'} error={error} hint="JPG, PNG or WEBP, up to 5 MB.">
        <div className={'image-dropzone' + (dragOver ? ' is-dragover' : '')}
          onDragOver={event => { event.preventDefault(); if (!disabled && !busy) setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={event => {
            event.preventDefault()
            setDragOver(false)
            if (!disabled && !busy) upload(event.dataTransfer.files[0])
          }}>
          <label htmlFor={fileId} className="image-dropzone-label">
            <span className="dropzone-hint-wide">Drag and drop an image, or click to browse</span>
            <span className="dropzone-hint-narrow">Tap to choose a photo</span>
          </label>
          <input id={fileId} type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled || busy}
            onChange={event => { const file = event.target.files[0]; event.target.value = ''; upload(file) }} />
        </div>
      </FormField>
      <div className="flex items-center gap-2">
        <small className="muted">{busy ? 'Working…' : value ? 'Image uploaded.' : 'No image uploaded yet.'}</small>
        {value && <button className="button small" type="button" disabled={disabled || busy} onClick={remove}>Remove image</button>}
      </div>
    </div>
  </div>
}
