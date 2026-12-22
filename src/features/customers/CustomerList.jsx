import { Link } from 'react-router-dom'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useQuery, useUrlFilters } from '../../components/useScreen.js'
import { customers } from '../../services/customers.js'
import { displayDate } from '../../utils/date.js'

const sortOptions = [
  { value: 'registeredAt-desc', label: 'Newest first' },
  { value: 'registeredAt-asc', label: 'Oldest first' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
]

const statusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
]

const methodOptions = [
  { value: '', label: 'All sign-in methods' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'google', label: 'Google' },
]

const load = () => customers.list()

export default function CustomerList() {
  const query = useQuery(load)
  const filters = useUrlFilters()
  const status = filters.get('status')
  const method = filters.get('method')

  return <ScreenState query={query}>{(rows) => {
    const filtered = rows.filter(row =>
      (!status || row.status === status) && (!method || row.authMethods.includes(method))
    )
    return <>
      <div className="section-intro"><p>Customer accounts created by mobile OTP or Google sign-in.</p></div>
      <ContinuousTable
        label="Customers" rows={filtered} getId={row => row.id} emptyTitle="No customers found"
        sortOptions={sortOptions} resultLabel="customer"
        search={filters.get('q')} onSearch={value => filters.put('q', value)}
        searchBy={row => [row.name, row.phone, row.email].join(' ')}
        filters={[
          { label: 'Status', options: statusOptions, value: status, onChange: value => filters.put('status', value) },
          { label: 'Sign-in method', options: methodOptions, value: method, onChange: value => filters.put('method', value) },
        ]}
        columns={[
          { key: 'name', label: 'Name', sort: row => row.name, render: row => <Link className="table-link" to={'/customers/' + row.id}>{row.name || '—'}</Link> },
          { key: 'phone', label: 'Phone' },
          { key: 'email', label: 'Email', render: row => row.email || '—' },
          { key: 'authMethods', label: 'Sign-in methods', render: row => row.authMethods.map(method => method[0].toUpperCase() + method.slice(1)).join(', ') || '—' },
          { key: 'registeredAt', label: 'Registered', sort: row => Date.parse(row.registeredAt), render: row => displayDate(row.registeredAt) },
          { key: 'lastLoginAt', label: 'Last login', sort: row => row.lastLoginAt ? Date.parse(row.lastLoginAt) : -1, render: row => row.lastLoginAt ? displayDate(row.lastLoginAt) : '—' },
          { key: 'status', label: 'Status', sort: row => row.status, render: row => <StatusBadge status={row.status} /> },
        ]}
      />
    </>
  }}</ScreenState>
}
