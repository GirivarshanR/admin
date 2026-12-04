import { useCallback, useState } from 'react'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import { useArtworkPreview } from '../../components/ArtworkGallery.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import { useQuery } from '../../components/useScreen.js'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import { designs, products } from '../../services/index.js'
import { displayDesignId, loadDesignNumbers } from '../../services/adminDetails.js'
import { readArtwork } from '../../services/browserArtwork.js'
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
  { key: 'image', label: 'Image', render: row => !row.imageUrl && row.imageFileName
    ? <LocalThumbnail id={row.id} name={row.name} /> : <ImagePreview src={row.imageUrl} alt={row.imageUrl ? row.name : ''} /> },
  { key: 'name', label: 'Name', sort: row => row.name, render: row => <div>
    <Link className="table-link" to={'/designs/' + encodeURIComponent(row.id)}>{row.name}</Link>
    {row.imageFileName && <small className="block muted">{row.imageFileName}</small>}
  </div> },
  { key: 'id', label: 'Design ID', sort: row => row.number, render: row => <Link className="table-link" to={'/designs/' + encodeURIComponent(row.id)}>{row.number}</Link> },
  { key: 'linkedProducts', label: 'Linked products', sort: row => row.linkedProducts, render: row => <Link
    className="text-link" to={'/products?design=' + encodeURIComponent(row.id)}
    aria-label={'View linked products for ' + row.name + ' (' + row.linkedProducts + ')'}
  >{row.linkedProducts}</Link> }
]

const load = () => Promise.all([designs.list(), products.list(), loadDesignNumbers()])

function LocalThumbnail({ id, name }) {
  const load = useCallback(() => readArtwork('design:' + id), [id])
  const query = useQuery(load)
  const preview = useArtworkPreview(query.data?.[0]?.file)
  return <ImagePreview src={preview} alt={name} />
}

export default function DesignList() {
  const navigate = useNavigate()
  const query = useQuery(load)
  const [adding, setAdding] = useState(false)

  return <ScreenState query={query}>{([artwork, catalogue, numbers]) => {
    const counts = new Map()
    for (const { designId } of catalogue) {
      if (designId) counts.set(designId, (counts.get(designId) ?? 0) + 1)
    }
    const rows = artwork.map(design => ({ ...design, number: displayDesignId(design.id, numbers), linkedProducts: counts.get(design.id) ?? 0 })).reverse()

    return <>
      <PageAction><button className="button primary" type="button" onClick={() => setAdding(true)}><Plus size={16} /> Add design</button></PageAction>
      <ContinuousTable label="Designs" rows={rows} columns={columns} getId={row => row.id}
        onRowClick={row => navigate('/designs/' + encodeURIComponent(row.id))}
        sortOptions={sortOptions} resultLabel="design"
        searchBy={row => [row.number, row.id, row.name, row.imageFileName].join(' ')}
        emptyTitle={rows.length ? 'No matching designs' : 'No designs yet'}
        emptyText={rows.length ? 'Try a different search.' : 'Add artwork for your catalogue.'} />
      {adding && <DesignForm onClose={() => setAdding(false)} onSaved={() => {
        query.retry()
        setAdding(false)
      }} />}
    </>
  }}</ScreenState>
}
