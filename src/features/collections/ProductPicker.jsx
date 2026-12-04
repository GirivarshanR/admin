import { useId, useState } from 'react'
import { Search, X } from 'lucide-react'
import ReorderList from '../../components/ReorderList.jsx'

export default function ProductPicker({ products, value, onChange, error, disabled, title = 'Collection products' }) {
  const [query, setQuery] = useState('')
  const inputId = useId()
  const selected = value.map(id => products.find(product => product.id === id) ?? { id, name: id, sku: '' })
  const matching = products.filter(product => (product.name + ' ' + product.sku).toLowerCase().includes(query.trim().toLowerCase()))

  return <section className="grid gap-3">
    <h3>{title}</h3>
    <label className="search-input" htmlFor={inputId}><Search size={17} aria-hidden="true" /><span className="sr-only">Search available products</span>
      <input id={inputId} type="search" placeholder="Search name or SKU" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <div className="picker-results">
      {matching.length ? matching.map(product => <label className="flex items-center gap-2 px-2 py-1" key={product.id}>
        <input type="checkbox" checked={value.includes(product.id)} disabled={disabled}
          onChange={event => onChange(event.target.checked ? [...value, product.id] : value.filter(id => id !== product.id))} />
        <span>{product.name} <small className="muted">{product.sku}</small></span>
      </label>) : <p className="muted p-2">No matching products.</p>}
    </div>
    <h3>Selected products ({value.length})</h3>
    {selected.length ? <ReorderList items={selected} getId={item => item.id} getLabel={item => item.name} disabled={disabled}
      onReorder={items => onChange(items.map(item => item.id))} render={item => <>
        <span>{item.name}</span>
        <button className="icon-button subtle" type="button" aria-label={'Remove ' + item.name + ' from selection'} disabled={disabled}
          onClick={() => onChange(value.filter(id => id !== item.id))}><X size={16} /></button>
      </>} /> : <p className="muted">Select products to set their display order.</p>}
    {error && <p className="field-error">{error}</p>}
  </section>
}
