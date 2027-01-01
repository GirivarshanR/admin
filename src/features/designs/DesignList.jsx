import { useCallback, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import { useArtworkPreview } from '../../components/ArtworkGallery.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import { useMutation, useQuery } from '../../components/useScreen.js'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import { designs, products } from '../../services/index.js'
import { displayDesignId, loadDesignNumbers } from '../../services/adminDetails.js'
import { readArtwork } from '../../services/browserArtwork.js'
import { resolveAssetUrl } from '../../services/api.js'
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
  { key: 'image', label: 'Image', render: row => {
    const preview = row.imageUrl || row.images?.[0]?.url
    if (preview) return <ImagePreview src={resolveAssetUrl(preview)} alt={row.name} />
    return <LocalThumbnail id={row.id} name={row.name} />
  } },
  { key: 'name', label: 'Name', sort: row => row.name, render: row => <Link className="table-link" to={'/designs/' + encodeURIComponent(row.id)}>{row.name}</Link> },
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
  const mutation = useMutation()
  const [adding, setAdding] = useState(false)
  const [selected, setSelected] = useState([])
  const [remove, setRemove] = useState(null)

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
        selected={selected} onSelection={setSelected}
        searchBy={row => [row.number, row.id, row.name].join(' ')}
        toolbar={selected.length > 0 && <div className="table-bulk-actions flex items-center gap-2 ml-auto">
          <span className="muted" aria-live="polite">{selected.length} selected</span>
          <button className="button small" type="button" disabled={mutation.busy}
            onClick={() => setRemove({ ids: selected, name: selected.length + ' selected designs' })}>
            <Trash2 size={15} /> Delete selected
          </button>
        </div>}
        emptyTitle={rows.length ? 'No matching designs' : 'No designs yet'}
        emptyText={rows.length ? 'Try a different search.' : 'Add artwork for your catalogue.'} />
      {adding && <DesignForm onClose={() => setAdding(false)} onSaved={() => {
        query.retry()
        setAdding(false)
      }} />}
      {remove && <ConfirmDialog title="Delete designs?" label="Delete designs" onCancel={() => setRemove(null)} busy={mutation.busy}
        onConfirm={() => mutation.run(() => remove.ids.length === 1 ? designs.remove(remove.ids[0]) : designs.bulkRemove(remove.ids),
          remove.ids.length === 1 ? 'Design deleted.' : 'Selected designs deleted.', () => {
            setSelected(ids => ids.filter(id => !remove.ids.includes(id)))
            setRemove(null)
            query.retry()
          })}>
        <p>Permanently delete <strong>{remove.name}</strong>? This cannot be undone.</p>
        <p className="muted">Designs linked to products cannot be deleted until those links are removed.</p>
      </ConfirmDialog>}
    </>
  }}</ScreenState>
}
