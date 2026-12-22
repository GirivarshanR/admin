import { Download, Maximize2, Trash2 } from 'lucide-react'
import ImagePreview from './ImagePreview.jsx'

export function fileFormat(url) {
  const match = /\.([a-z0-9]+)(?:$|\?)/i.exec(url || '')
  return match ? match[1].toUpperCase() : ''
}

export default function ArtworkCard({ file, label, onOpen, onRemove }) {
  return <div className="artwork-card">
    <span className="artwork-card-label">{label}</span>
    <div className="artwork-preview">
      <ImagePreview src={file.url} alt={file.name} className="design-preview" />
      <div className="artwork-preview-actions">
        {onRemove && <button className="icon-button" type="button" aria-label={'Remove ' + label} onClick={onRemove}><Trash2 size={14} /></button>}
        <button className="icon-button" type="button" aria-label={'View ' + label + ' fullscreen'} onClick={onOpen}><Maximize2 size={14} /></button>
      </div>
    </div>
    <div className="artwork-meta flex items-center justify-between gap-2">
      <span className="truncate">{file.name}{fileFormat(file.url) && ' · ' + fileFormat(file.url)}</span>
      <a className="text-link" href={file.downloadUrl || file.url} download={file.name}
        target={file.downloadUrl ? undefined : '_blank'} rel="noreferrer"><Download size={13} className="inline" /> Download</a>
    </div>
  </div>
}
