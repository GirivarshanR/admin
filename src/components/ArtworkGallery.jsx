import { useEffect, useState } from 'react'
import ImagePreview from './ImagePreview.jsx'

export default function ArtworkGallery({ images, onRemove, disabled }) {
  if (!images.length) return <p className="muted">No images available.</p>

  return <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3">
    {images.map((image, index) => <li className="grid content-start gap-2 rounded-lg border border-border p-2" key={index}>
      <ArtworkImage image={image} />
      {onRemove && <button type="button" className="button small" disabled={disabled}
        onClick={() => onRemove(index)} aria-label={'Remove ' + image.name}>Remove</button>}
    </li>)}
  </ul>
}

export function useArtworkPreview(file) {
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return preview
}

function ArtworkImage({ image }) {
  const preview = useArtworkPreview(image.file)
  const source = image.file ? preview : image.url
  return <>
    <ImagePreview src={source} alt={image.name} className="design-preview" />
    <span className="break-all text-sm">{image.name}</span>
    {source && <a className="button small" href={image.downloadUrl || source} download={image.name}
      target={image.file ? undefined : '_blank'} rel="noreferrer" aria-label={'Download ' + image.name}>Download</a>}
  </>
}
