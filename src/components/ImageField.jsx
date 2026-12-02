import { useEffect, useId, useState } from 'react'
import FormField from './FormField.jsx'
import ImagePreview from './ImagePreview.jsx'
import { imageUrlAllowed } from '../utils/validate.js'

export default function ImageField({ label = 'Image', value, onChange, error, onPreview, resolvePreviewUrl, urlHint, keepUrlOnUpload }) {
  const [preview, setPreview] = useState('')
  const [fileError, setFileError] = useState('')
  const fileId = useId()
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  function setTemporary(url) {
    setPreview(url)
    onPreview?.(url)
  }

  const url = value.url ?? ''
  const source = imageUrlAllowed(url) ? (resolvePreviewUrl?.(url) ?? url) : ''
  return <div className="image-field">
    <ImagePreview src={preview || source} alt={label + ' preview'} className="editor-thumb" />
    <div className="min-w-0 space-y-2">
      <FormField label={label + ' URL'} error={error} hint={urlHint}>
        <input value={value.url ?? ''} placeholder="https://example.com/image.png" onChange={event => {
          setTemporary('')
          setFileError('')
          onChange({ url: event.target.value, fileName: '' })
        }} />
      </FormField>
      <label htmlFor={fileId} className="text-sm font-bold">Upload preview</label>
      <input id={fileId} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" aria-invalid={fileError ? true : undefined}
        aria-describedby={fileId + '-help'} onChange={event => {
          const file = event.target.files[0]
          event.target.value = ''
          if (!file) return
          if (!/\.(?:jpe?g|png)$/i.test(file.name) || (file.type && !['image/jpeg', 'image/png'].includes(file.type)) || file.size > 2 * 1024 * 1024 || !file.size) {
            setFileError('Choose a JPG or PNG file up to 2 MB.')
            return
          }
          setFileError('')
          setTemporary(URL.createObjectURL(file))
          onChange({ url: keepUrlOnUpload ? url : '', fileName: file.name })
        }}
      />
      <small id={fileId + '-help'} className={fileError ? 'field-error' : 'muted'}>{fileError || (value.fileName ? 'File: ' + value.fileName : 'JPG or PNG, up to 2 MB. The filename is saved.')}</small>
    </div>
  </div>
}
