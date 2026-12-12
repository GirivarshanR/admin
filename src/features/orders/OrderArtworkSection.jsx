import { useState } from 'react'
import { Download, Maximize2 } from 'lucide-react'
import ArtworkLightbox from '../../components/ArtworkLightbox.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import { useOrderItemArtwork } from './useOrderArtwork.js'

function fileFormat(url) {
  const match = /\.([a-z0-9]+)(?:$|\?)/i.exec(url || '')
  return match ? match[1].toUpperCase() : ''
}

function ArtworkCard({ file, label, onOpen }) {
  return <div className="artwork-card">
    <span className="artwork-card-label">{label}</span>
    <div className="artwork-preview">
      <ImagePreview src={file.url} alt={file.name} className="design-preview" />
      <div className="artwork-preview-actions">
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

function CustomItemArtwork({ order, item, index, isLast }) {
  const { query, primary } = useOrderItemArtwork(order.orderId, index, item.custom)
  const [lightbox, setLightbox] = useState(null)

  return <ScreenState query={query}>{extra => {
    const files = [...primary, ...extra]
    return <div className={isLast ? '' : 'pb-4 mb-4 border-b border-border'}>
      <h3 className="mb-2">{item.productName || 'Custom print'}</h3>
      {item.custom?.instructions && <p className="mb-3 whitespace-pre-wrap break-words"><strong>Design instructions</strong><br />{item.custom.instructions}</p>}
      <p className="muted mb-3">{files.length} uploaded file{files.length === 1 ? '' : 's'}</p>
      {files.length ? <div className="artwork-grid">
        {files.map((file, fileIndex) => <ArtworkCard key={file.url} file={file}
          label={file.name || 'Design ' + (fileIndex + 1)} onOpen={() => setLightbox(fileIndex)} />)}
      </div> : <EmptyState title="No artwork uploaded">No design files were attached to this item.</EmptyState>}
      {lightbox != null && <ArtworkLightbox files={files} index={lightbox} onClose={() => setLightbox(null)} onNavigate={setLightbox} />}
    </div>
  }}</ScreenState>
}

export default function OrderArtworkSection({ order }) {
  const customItems = order.items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.kind === 'custom')
  if (!customItems.length) return null
  return <FormSection title="Custom Design & Artwork">
    {customItems.map(({ item, index }, position) => <CustomItemArtwork key={index} order={order} item={item} index={index}
      isLast={position === customItems.length - 1} />)}
  </FormSection>
}
