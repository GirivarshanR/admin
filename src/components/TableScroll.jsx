import { useEffect, useRef, useState } from 'react'

export default function TableScroll({ label, scrollRows = true, children }) {
  const region = useRef(null)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    const viewport = region.current
    const measure = () => setOverflows(viewport.scrollWidth > viewport.clientWidth)
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    observer.observe(viewport.firstElementChild)
    measure()
    return () => observer.disconnect()
  }, [])

  return <div className="table-frame">
    {overflows && <p className="table-scroll-hint">Swipe to see more columns</p>}
    <div ref={region} className={scrollRows ? 'table-scroll' : 'table-scroll table-scroll-with-page'}
      tabIndex={0} role="region" aria-label={label}>
      {children}
    </div>
  </div>
}
