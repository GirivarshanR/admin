import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

export default function Modal({ title, onClose, children, className = '', busy = false }) {
  const ref = useRef(null)
  const heading = useId()

  useEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement
    const viewport = window.visualViewport
    function fitViewport() {
      dialog.style.setProperty('--dialog-viewport-height', viewport.height + 'px')
      dialog.style.setProperty('--dialog-viewport-top', viewport.offsetTop + 'px')
    }

    dialog.showModal()
    if (viewport) {
      fitViewport()
      viewport.addEventListener('resize', fitViewport)
      viewport.addEventListener('scroll', fitViewport)
    }
    return () => {
      viewport?.removeEventListener('resize', fitViewport)
      viewport?.removeEventListener('scroll', fitViewport)
      dialog.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  return <dialog
    ref={ref} className={'modal ' + className} aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}
    onClick={event => {
      if (event.target !== event.currentTarget || busy) return
      const bounds = event.currentTarget.getBoundingClientRect()
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose()
    }}
  >
    <div className="modal-heading">
      <h2 id={heading}>{title}</h2>
      <button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose} disabled={busy}><X size={19} /></button>
    </div>
    <div className="modal-body">{children}</div>
  </dialog>
}
