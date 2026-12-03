import { useState } from 'react'
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react'

export default function ReorderList({ items, getId, getLabel, onReorder, render, disabled }) {
  const [dragging, setDragging] = useState(null)
  const [target, setTarget] = useState(null)

  function move(id, index) {
    const from = items.findIndex(item => getId(item) === id)
    if (disabled || from < 0 || index < 0 || index >= items.length || from === index) return
    const next = [...items]
    next.splice(index, 0, next.splice(from, 1)[0])
    onReorder(next)
  }

  function stopDragging() {
    setDragging(null)
    setTarget(null)
  }

  return <ul className="grid gap-2">
    {items.map((item, index) => {
      const id = getId(item)
      const label = getLabel(item)
      return <li key={id} className="reorder-item" data-drop={target === id && dragging !== id} onDragOver={event => {
        if (!dragging || disabled) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setTarget(id)
      }} onDrop={event => {
        event.preventDefault()
        move(dragging, index)
        stopDragging()
      }}>
        <span className="drag-grip" draggable={!disabled} title={disabled ? undefined : 'Drag ' + label} aria-hidden="true"
          onDragStart={event => {
            event.dataTransfer.setData('text/plain', String(id))
            event.dataTransfer.effectAllowed = 'move'
            setDragging(id)
          }}
          onDragEnd={stopDragging}
        ><GripVertical size={18} /></span>
        <div className="flex flex-1 min-w-0 items-center justify-between gap-2 flex-wrap">{render(item)}</div>
        <div className="flex gap-1">
          <button className="icon-button" type="button" title="Move up" aria-label={'Move ' + label + ' up'} disabled={disabled || index === 0} onClick={() => move(id, index - 1)}><ChevronUp size={16} /></button>
          <button className="icon-button" type="button" title="Move down" aria-label={'Move ' + label + ' down'} disabled={disabled || index === items.length - 1} onClick={() => move(id, index + 1)}><ChevronDown size={16} /></button>
        </div>
      </li>
    })}
  </ul>
}
