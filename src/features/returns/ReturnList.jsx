import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useQuery, useUrlFilters } from '../../components/useScreen.js'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import { returns, RETURN_STATUSES } from '../../services/index.js'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'

const columns = [
  { key: 'id', label: 'Return ID', sort: row => row.id,
    render: row => <Link className="table-link" to={'/returns/' + row.id}>{row.id}</Link> },
  { key: 'orderId', label: 'Order', sort: row => row.orderId,
    render: row => <Link className="table-link" to={'/orders/' + row.orderId}>{row.orderId}</Link> },
  { key: 'customer', label: 'Customer', sort: row => row.customer },
  { key: 'createdAt', label: 'Requested', sort: row => row.createdAt, render: row => displayDate(row.createdAt) },
  { key: 'status', label: 'Status', sort: row => row.status, render: row => <StatusBadge status={row.status} /> },
  { key: 'refund', label: 'Refund recorded', align: 'right', sort: row => row.refund?.amountPaise ?? -1,
    render: row => row.refund ? money(row.refund.amountPaise / 100) : '—' }
]

export default function ReturnList() {
  const query = useQuery(returns.list)
  const filters = useUrlFilters()
  const status = filters.get('status')

  return <>
    <PageAction><Link className="button primary" to="/returns/new"><Plus size={16} /> New return</Link></PageAction>
    <div className="section-intro"><p>Track returned items, restock them on receipt, and record demo refunds.</p></div>
    <ScreenState query={query}>{records => <DataTable label="Returns" columns={columns} getId={row => row.id}
      rows={[...records].reverse().filter(record => !status || record.status === status)}
      search={filters.get('q')} onSearch={value => filters.put('q', value)}
      searchBy={row => [row.id, row.orderId, row.customer].join(' ')}
      filters={[{ label: 'Return status', value: status, onChange: value => filters.put('status', value), options: [
        { value: '', label: 'All statuses' }, ...RETURN_STATUSES.map(value => ({ value, label: value[0] + value.slice(1).toLowerCase() }))
      ] }]}
      emptyTitle={records.length ? 'No matching returns' : 'No returns yet'}
      emptyText={records.length ? 'Try a different search or status.' : 'Start a return from a delivered order.'}
    />}</ScreenState>
  </>
}
