import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut } from 'lucide-react'
import Modal from './Modal.jsx'

// Fullscreen artwork preview built on the shared Modal (which already closes
// on Escape/backdrop click) — adds prev/next between an item's files, a
// simple zoom toggle, and a direct download of the original file.
export default function ArtworkLightbox({ files, index, onClose, onNavigate }) {
  const [zoomed, setZoomed] = useState(false)
  const file = files[index]

  useEffect(() => {
    function onKey(event) {
      if (files.length < 2) return
      if (event.key === 'ArrowLeft') onNavigate((index - 1 + files.length) % files.length)
      else if (event.key === 'ArrowRight') onNavigate((index + 1) % files.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, files.length, onNavigate])

  useEffect(() => { setZoomed(false) }, [index])

  if (!file) return null
  return <Modal title={file.name || 'Artwork'} onClose={onClose} className="artwork-lightbox">
    <div className="design-zoom">
      <div className={zoomed ? 'zoomed-design' : 'zoom-design'}>
        <img src={file.url} alt={file.name || 'Artwork'} />
      </div>
    </div>
    <div className="artwork-lightbox-nav">
      <div className="flex items-center gap-2">
        {files.length > 1 && <>
          <button className="icon-button" type="button" aria-label="Previous artwork" onClick={() => onNavigate((index - 1 + files.length) % files.length)}><ChevronLeft size={16} /></button>
          <button className="icon-button" type="button" aria-label="Next artwork" onClick={() => onNavigate((index + 1) % files.length)}><ChevronRight size={16} /></button>
          <span className="muted">{index + 1} of {files.length}</span>
        </>}
      </div>
      <div className="flex gap-2">
        <button className="button small" type="button" onClick={() => setZoomed(value => !value)}>
          {zoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />} {zoomed ? 'Zoom out' : 'Zoom in'}
        </button>
        <a className="button small" href={file.downloadUrl || file.url} download={file.name}
          target={file.downloadUrl ? undefined : '_blank'} rel="noreferrer"><Download size={14} /> Download original</a>
      </div>
    </div>
  </Modal>
}
