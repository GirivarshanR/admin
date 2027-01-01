import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ReorderList from '../../components/ReorderList.jsx'
import UploadImageField from '../../components/UploadImageField.jsx'
import { makeId } from '../../utils/validate.js'

export default function ProductGallery({ images, onChange, error, emptyText, addLabel = 'Add image' }) {
  const [removing, setRemoving] = useState(null)

  return <div className="grid gap-3">
    <button className="button small justify-self-start" type="button" disabled={images.length >= 6}
      onClick={() => onChange([...images, { slot: makeId('image'), url: '', fileName: '' }])}>
      <Plus size={15} /> {addLabel}
    </button>
    {images.length > 1 && <p className="muted">Drag the handle to reorder images. The first image is the main product image.</p>}
    {!images.length && <p className="muted">{emptyText}</p>}
    {error && <p className="field-error" role="alert">{error}</p>}
    <ReorderList items={images} getId={image => image.slot} getLabel={image => image.fileName || 'image'} onReorder={onChange}
      render={image => {
        const index = images.findIndex(item => item.slot === image.slot)
        const label = index === 0 ? 'Main image' : 'Image ' + (index + 1)
        return <div className="grid flex-1 gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3>{label}</h3>
            <button type="button" className="icon-button" aria-label={'Remove image ' + (index + 1)}
              onClick={() => setRemoving(image.slot)}><Trash2 size={15} /></button>
          </div>
          <UploadImageField label={label} value={image.url} error={error}
            onChange={url => onChange(images.map(item => item.slot === image.slot ? { ...item, url, fileName: url.split('/').pop() } : item))} />
        </div>
      }} />
    {removing !== null && <ConfirmDialog title="Remove this image?" label="Remove image" onCancel={() => setRemoving(null)}
      onConfirm={() => { onChange(images.filter(image => image.slot !== removing)); setRemoving(null) }} />}
  </div>
}
