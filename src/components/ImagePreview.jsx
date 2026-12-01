import { useState } from 'react'
import { ImageOff } from 'lucide-react'

export default function ImagePreview({ src, fallback, alt = '', className = '' }) {
  const [failed, setFailed] = useState([])
  const selected = [src, fallback].find(url => url && !failed.includes(url))
  return <span className={'image-preview ' + className}>
    {selected ? <img src={selected} alt={alt} loading="lazy" onError={() => setFailed(previous => [...previous, selected])} />
      : <span className="image-fallback" role={alt ? 'img' : undefined} aria-label={alt ? alt + ' unavailable' : undefined}><ImageOff size={18} aria-hidden="true" /></span>}
  </span>
}
