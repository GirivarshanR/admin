import { useState } from 'react'
import ArtworkCard from '../../components/ArtworkCard.jsx'
import ArtworkLightbox from '../../components/ArtworkLightbox.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import { downloadableAssetUrl, resolveAssetUrl } from '../../services/api.js'
import { orderItemDesign } from './OrderItems.jsx'
import { useOrderItemArtwork } from './useOrderArtwork.js'

function ItemArtworkFrame({ title, instructions, files, previewFiles = [], isLast }) {
  const [lightbox, setLightbox] = useState(null)
  return <div className={isLast ? '' : 'pb-4 mb-4 border-b border-border'}>
    <h3 className="mb-2">{title}</h3>
    {instructions && <p className="mb-3 whitespace-pre-wrap break-words"><strong>Design instructions</strong><br />{instructions}</p>}
    <p className="muted mb-3">{files.length} file{files.length === 1 ? '' : 's'}</p>
    {files.length ? <div className="artwork-grid">
      {files.map((file, fileIndex) => <ArtworkCard key={file.url} file={file}
        label={file.name || 'Design ' + (fileIndex + 1)} onOpen={() => setLightbox(fileIndex)} />)}
    </div> : <EmptyState title="No artwork uploaded">No design files were attached to this item.</EmptyState>}
    {previewFiles.length > 0 && <div className="mt-4">
      <h4 className="mb-2">Customer placement preview</h4>
      <p className="muted mb-3">Screenshot saved when the customer locked the artwork placement.</p>
      <div className="artwork-grid">
        {previewFiles.map((file) => <ArtworkCard key={file.url} file={file} onOpen={() => setLightbox(files.length + previewFiles.indexOf(file))} />)}
      </div>
    </div>}
    {lightbox != null && <ArtworkLightbox files={[...files, ...previewFiles]} index={lightbox} onClose={() => setLightbox(null)} onNavigate={setLightbox} />}
  </div>
}

function CustomItemArtwork({ order, item, index, isLast }) {
  const { query, primary } = useOrderItemArtwork(order.orderId, index, item.custom)
  const previewFiles = (item.custom?.previewImages || []).map((image, previewIndex) => ({
    url: resolveAssetUrl(image.url),
    name: image.label || `Placement preview ${previewIndex + 1}`,
    downloadUrl: downloadableAssetUrl(image.url),
  }))
  return <ScreenState query={query}>{extra =>
    <ItemArtworkFrame title={item.productName || 'Custom print'} instructions={item.custom?.instructions}
      files={[...primary, ...extra]} previewFiles={previewFiles} isLast={isLast} />
  }</ScreenState>
}

function DesignItemArtwork({ item, product, design, isLast }) {
  const files = [
    ...(design.imageUrl ? [{ url: resolveAssetUrl(design.imageUrl), name: design.name, downloadUrl: downloadableAssetUrl(design.imageUrl) }] : []),
    ...(design.images || []).map((image, index) => ({
      url: resolveAssetUrl(image.url), name: image.name || design.name + ' ' + (index + 2), downloadUrl: downloadableAssetUrl(image.url)
    }))
  ]
  return <ItemArtworkFrame title={item.productName || product?.name || design.name} files={files} isLast={isLast} />
}

export default function OrderArtworkSection({ order, productsById, designsById }) {
  const entries = order.items
    .map((item, index) => ({ item, index, product: productsById[item.productId] }))
    .map(({ item, index, product }) => {
      if (item.kind === 'custom') return { item, index, kind: 'custom' }
      const designId = orderItemDesign(item, product)
      const design = designId && designsById[designId]
      return design ? { item, index, product, design, kind: 'design' } : null
    })
    .filter(Boolean)

  if (!entries.length) return null
  return <FormSection title="Design & Artwork">
    {entries.map((entry, position) => {
      const isLast = position === entries.length - 1
      return entry.kind === 'custom'
        ? <CustomItemArtwork key={entry.index} order={order} item={entry.item} index={entry.index} isLast={isLast} />
        : <DesignItemArtwork key={entry.index} item={entry.item} product={entry.product} design={entry.design} isLast={isLast} />
    })}
  </FormSection>
}
