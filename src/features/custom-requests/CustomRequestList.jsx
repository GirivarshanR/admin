import { useState } from 'react'
import { Download } from 'lucide-react'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import Modal from '../../components/Modal.jsx'
import { useQuery, useUrlFilters } from '../../components/useScreen.js'
import { categories, customRequests } from '../../services/index.js'
import { resolveAssetUrl } from '../../services/api.js'
import { displayDate } from '../../utils/date.js'

const sortOptions = [
  { value: 'createdAt-desc', label: 'Newest first' },
  { value: 'createdAt-asc', label: 'Oldest first' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
  { value: 'qty-asc', label: 'Quantity low to high' },
  { value: 'qty-desc', label: 'Quantity high to low' },
]
const load = () => Promise.all([customRequests.list(), categories.list()])

function requestImages(row) {
  const images = []
  for (const side of row.sides ?? []) {
    for (const url of side.imageUrls ?? []) images.push({ url, label: side.label })
  }
  return images
}

function DesignThumbs({ row, onOpen }) {
  const images = requestImages(row)
  if (!images.length) return '—'
  return <div className="flex flex-wrap gap-2">
    {images.map((image, index) => (
      <button key={image.url} type="button" className="border-0 bg-transparent p-0"
        onClick={() => onOpen(row)} aria-label={'View designs from ' + row.name}>
        <ImagePreview src={resolveAssetUrl(image.url)} alt={image.label + ' design ' + (index + 1)} />
      </button>
    ))}
  </div>
}

export default function CustomRequestList() {
  const query = useQuery(load)
  const filters = useUrlFilters()
  const [viewing, setViewing] = useState(null)

  return <ScreenState query={query}>{([rows, groups]) => <>
    <div className="section-intro"><p>Custom designs submitted through the storefront's upload form.</p></div>
    <ContinuousTable
      label="Custom requests" rows={rows} getId={row => row._id} emptyTitle="No custom requests found"
      sortOptions={sortOptions} resultLabel="request"
      search={filters.get('q')} onSearch={value => filters.put('q', value)}
      searchBy={row => [row.name, row.phone, row.category, row.color, row.placement].join(' ')}
      columns={[
        { key: 'createdAt', label: 'Received', sort: row => Date.parse(row.createdAt), render: row => displayDate(row.createdAt) },
        { key: 'name', label: 'Name', sort: row => row.name },
        { key: 'phone', label: 'Phone' },
        {
          key: 'details', label: 'Category / Size / Colour',
          render: row => [groups.find(group => group.slug === row.category)?.name || row.category, row.size, row.color]
            .filter(Boolean).join(' · ') || '—',
        },
        { key: 'qty', label: 'Qty', sort: row => row.qty },
        { key: 'placement', label: 'Placement notes', render: row => <p className="whitespace-pre-wrap break-words">{row.placement || '—'}</p> },
        { key: 'design', label: 'Design', render: row => <DesignThumbs row={row} onOpen={setViewing} /> },
      ]}
    />
    {viewing && <RequestDesignModal request={viewing} onClose={() => setViewing(null)} />}
  </>}</ScreenState>
}

function RequestDesignModal({ request, onClose }) {
  const images = requestImages(request)
  return <Modal title={'Designs from ' + request.name} className="wide" onClose={onClose}>
    <div className="flex flex-wrap gap-2 mb-4">
      <a className="button primary" href={customRequests.downloadUrl(request._id)}>
        <Download size={16} /> Download all (PNG)
      </a>
    </div>
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3">
      {images.map((image, index) => (
        <li className="grid content-start gap-2 rounded-lg border border-border p-2" key={image.url + index}>
          <ImagePreview src={resolveAssetUrl(image.url)} alt={image.label + ' design ' + (index + 1)} className="design-preview" />
          <span className="break-all text-sm">{image.label}</span>
        </li>
      ))}
    </ul>
  </Modal>
}
