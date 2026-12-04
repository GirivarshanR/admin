import { Link } from 'react-router-dom'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import DesignReference from '../../components/DesignReference.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useQuery, useUrlFilters } from '../../components/useScreen.js'
import { categories, customRequests, isRequestFinal, REQUEST_FLOW } from '../../services/index.js'
import { loadDesignNumbers, readAdminDetail } from '../../services/adminDetails.js'
import { money } from '../../utils/money.js'

const sortOptions = [
  { value: 'createdAt-desc', label: 'Newest first' },
  { value: 'createdAt-asc', label: 'Oldest first' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
  { value: 'qty-asc', label: 'Quantity low to high' },
  { value: 'qty-desc', label: 'Quantity high to low' },
  { value: 'quote-asc', label: 'Quote low to high' },
  { value: 'quote-desc', label: 'Quote high to low' }
]
const sortAccessors = { createdAt: row => Date.parse(row.createdAt) || 0 }
const load = () => Promise.all([customRequests.list(), categories.list(), loadDesignNumbers()])

export default function CustomRequestList() {
  const query = useQuery(load)
  const filters = useUrlFilters()
  const status = filters.get('status')
  return <ScreenState query={query}>{([all, groups, numbers]) => <>
    <div className="section-intro"><p>Review submitted designs and manage quotes and production.</p></div>
    <ContinuousTable label="Custom requests" rows={all.filter(row => !status || (status === 'open' ? !isRequestFinal(row.status) : row.status === status))
      .map(row => ({ ...row, ...readAdminDetail('request:' + row.id) }))}
      sortOptions={sortOptions} sortAccessors={sortAccessors} resultLabel="request"
      getId={row => row.id} search={filters.get('q')} onSearch={value => filters.put('q', value)} searchBy={row => row.id + ' ' + row.name}
      emptyTitle="No custom requests found"
      filters={[{ label: 'Status', value: status, onChange: value => filters.put('status', value), options: [
        { value: '', label: 'All statuses' }, { value: 'open', label: 'Open requests' },
        ...[...REQUEST_FLOW, 'REJECTED'].map(value => ({ value, label: value[0] + value.slice(1).toLowerCase() }))
      ] }]}
      columns={[
        { key: 'id', label: 'ID', sort: row => row.id, render: row => <Link className="table-link" to={'/custom-requests/' + row.id}>{row.id}</Link> },
        { key: 'name', label: 'Name', sort: row => row.name },
        { key: 'category', label: 'Category', render: row => groups.find(group => group.slug === row.category)?.name || row.category || '—' },
        { key: 'designId', label: 'Design ID', render: row => <DesignReference id={row.designId} numbers={numbers} /> },
        { key: 'size', label: 'Size' },
        { key: 'color', label: 'Colour' },
        { key: 'qty', label: 'Quantity', sort: row => row.qty },
        { key: 'quote', label: 'Quote', sort: row => row.quote ?? -1, render: row => row.quote == null ? '—' : money(row.quote) },
        { key: 'status', label: 'Status', sort: row => row.status, render: row => <StatusBadge status={row.status} /> }
      ]}
    />
  </>}</ScreenState>
}
