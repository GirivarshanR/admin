import ContinuousTable from '../../components/ContinuousTable.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import { useQuery, useUrlFilters } from '../../components/useScreen.js'
import { customDesignRequests } from '../../services/index.js'
import { API_URL } from '../../services/api.js'
import { displayDate } from '../../utils/date.js'

const sortOptions = [
  { value: 'createdAt-desc', label: 'Newest first' },
  { value: 'createdAt-asc', label: 'Oldest first' },
]

function DesignLinks({ row }) {
  const sides = (row.sides ?? []).filter((s) => s.imageUrls?.length)
  if (!sides.length) return '—'
  return <div className="flex flex-col gap-1">
    {sides.map((side) => (
      <div key={side.key} className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{side.label}:</span>
        {side.imageUrls.map((url, i) => (
          <a key={url} className="text-link" href={API_URL + url} target="_blank" rel="noreferrer">
            {side.imageUrls.length > 1 ? `Image ${i + 1}` : 'View'}
          </a>
        ))}
      </div>
    ))}
  </div>
}

export default function CustomDesignRequests() {
  const query = useQuery(customDesignRequests.list)
  const filters = useUrlFilters()

  return <>
    <div className="section-intro"><p>Custom print designs submitted through the storefront's upload form.</p></div>
    <ScreenState query={query}>{rows => (
      <ContinuousTable
        label="Custom design requests" rows={rows} getId={row => row._id} emptyTitle="No custom design requests yet"
        sortOptions={sortOptions} resultLabel="request"
        search={filters.get('q')} onSearch={value => filters.put('q', value)}
        searchBy={row => [row.name, row.phone, row.category, row.color, row.placement].join(' ')}
        columns={[
          { key: 'createdAt', label: 'Received', sort: row => Date.parse(row.createdAt), render: row => displayDate(row.createdAt) },
          { key: 'name', label: 'Name', sort: row => row.name },
          { key: 'phone', label: 'Phone' },
          { key: 'details', label: 'Category / Size / Colour', render: row => [row.category, row.size, row.color].filter(Boolean).join(' · ') || '—' },
          { key: 'qty', label: 'Qty', sort: row => row.qty },
          { key: 'placement', label: 'Placement notes', render: row => <p className="whitespace-pre-wrap break-words">{row.placement || '—'}</p> },
          { key: 'design', label: 'Design', render: row => <DesignLinks row={row} /> },
        ]}
      />
    )}</ScreenState>
  </>
}
