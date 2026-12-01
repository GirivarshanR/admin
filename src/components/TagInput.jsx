import { useState } from 'react'
import { X } from 'lucide-react'

export default function TagInput({ value, onChange, ...props }) {
  const [text, setText] = useState('')
  function add() {
    const tags = text.split(',').map(tag => tag.trim()).filter(Boolean)
    if (tags.length) onChange([...new Set([...value, ...tags])])
    setText('')
  }

  return <div className="tag-input">
    <div className="flex flex-wrap gap-1.5">
      {value.map(tag => <span className="tag" key={tag}>{tag}<button type="button" aria-label={'Remove tag ' + tag} onClick={() => onChange(value.filter(item => item !== tag))}><X size={13} /></button></span>)}
    </div>
    <div className="flex gap-2">
      <input {...props} value={text} placeholder="Add a tag" onChange={event => setText(event.target.value)} onBlur={add}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); add() }
        }}
      />
      <button className="button" type="button" onMouseDown={event => event.preventDefault()} onClick={add}>Add</button>
    </div>
  </div>
}
