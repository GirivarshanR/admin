import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import { useQuery } from '../../components/useScreen.js'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import { designs, products } from '../../services/index.js'
import DesignForm from './DesignForm.jsx'

const sortOptions = [
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
  { value: 'linkedProducts-desc', label: 'Most linked products first' },
  { value: 'linkedProducts-asc', label: 'Fewest linked products first' },
  { value: 'id-asc', label: 'Design ID ascending' },
  { value: 'id-desc', label: 'Design ID descending' }
]

const columns = [
  { key: 'image', label: 'Image', render: row => <ImagePreview src={row.imageUrl} alt={row.imageUrl ? row.name : ''} /> },
  { key: 'name', label: 'Name', sort: row => row.name, render: row => <div>
    <strong>{row.name}</strong>
    {row.imageFileName && <small className="block muted">{row.imageFileName}</small>}
  </div> },
  { key: 'id', label: 'Design ID', sort: row => row.id, render: row => <code className="text-sm">{row.id}</code> },
  { key: 'description', label: 'Description', render: row => <p className="max-w-lg whitespace-normal break-words">{row.description || '—'}</p> },
  { key: 'linkedProducts', label: 'Linked products', sort: row => row.linkedProducts, render: row => <Link
    className="text-link" to={'/products?design=' + encodeURIComponent(row.id)}
    aria-label={'View linked products for ' + row.name + ' (' + row.linkedProducts + ')'}
  >{row.linkedProducts}</Link> }
]

const load = () => Promise.all([designs.list(), products.list()])

export default function DesignList() {
  const query = useQuery(load)
  const [adding, setAdding] = useState(false)

  return <ScreenState query={query}>{([artwork, catalogue]) => {
    const counts = new Map()
    for (const { designId } of catalogue) {
      if (designId) counts.set(designId, (counts.get(designId) ?? 0) + 1)
    }
    const rows = artwork.map(design => ({ ...design, linkedProducts: counts.get(design.id) ?? 0 })).reverse()

    return <>
      <PageAction><button className="button primary" type="button" onClick={() => setAdding(true)}><Plus size={16} /> Add design</button></PageAction>
      <ContinuousTable label="Designs" rows={rows} columns={columns} getId={row => row.id}
        sortOptions={sortOptions} resultLabel="design"
        searchBy={row => [row.id, row.name, row.description, row.imageFileName].join(' ')}
        emptyTitle={rows.length ? 'No matching designs' : 'No designs yet'}
        emptyText={rows.length ? 'Try a different search.' : 'Add artwork for your catalogue.'} />
      {adding && <DesignForm onClose={() => setAdding(false)} onSaved={saved => {
        query.replace(([previous, products]) => [[...previous, saved], products])
        query.retry()
        setAdding(false)
      }} />}
    </>
  }}</ScreenState>
}
