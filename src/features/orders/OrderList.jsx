import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useQuery, useUrlFilters } from '../../components/useScreen.js'
import { canCancel, orders, ORDER_FLOW } from '../../services/index.js'
import { displayDate, localDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'

export const orderStatusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'fulfil', label: 'To fulfil' },
  ...[...ORDER_FLOW, 'CANCELLED'].map(value => ({ value, label: value[0] + value.slice(1).toLowerCase() }))
]

export default function OrderList() {
  const query = useQuery(orders.list)
  const filters = useUrlFilters()
  const status = filters.get('status')
  const from = filters.get('from')
  const to = filters.get('to')
  const excludeCancelled = filters.get('sales') === '1'
  return <ScreenState query={query}>{all => {
    const rows = all.filter(order => {
      const date = localDate(order.placedAt)
      return (!from || date >= from) && (!to || date <= to)
        && (!status || (status === 'fulfil' ? canCancel(order.status) : order.status === status))
        && (!excludeCancelled || order.status !== 'CANCELLED')
    }).sort((a, b) => Date.parse(b.placedAt) - Date.parse(a.placedAt))
    return <>
      <div className="section-intro"><p>Review orders, manage fulfilment, and track deliveries.</p></div>
      <DataTable label="Orders" rows={rows} getId={row => row.orderId} emptyTitle="No orders found"
        search={filters.get('q')} onSearch={value => filters.put('q', value)} searchBy={row => row.orderId + ' ' + row.customer}
        filters={[
          { label: 'Status', options: orderStatusOptions, value: status, onChange: value => filters.put('status', value) },
          { label: 'From', type: 'date', value: from, onChange: value => filters.put('from', value) },
          { label: 'To', type: 'date', value: to, onChange: value => filters.put('to', value) }
        ]}
        toolbar={excludeCancelled && <button type="button" className="button small" onClick={() => filters.put('sales', '')}>Include cancelled orders</button>}
        columns={[
          { key: 'orderId', label: 'Order ID', sort: row => row.orderId, render: row => <Link className="table-link" to={'/orders/' + row.orderId}>{row.orderId}</Link> },
          { key: 'placedAt', label: 'Date', sort: row => Date.parse(row.placedAt), render: row => displayDate(row.placedAt) },
          { key: 'customer', label: 'Customer', sort: row => row.customer },
          { key: 'items', label: 'Items', sort: countItems, render: countItems },
          { key: 'total', label: 'Total', sort: row => row.total, render: row => money(row.total) },
          { key: 'status', label: 'Status', sort: row => row.status, render: row => <StatusBadge status={row.status} /> }
        ]}
      />
    </>
  }}</ScreenState>
}

function countItems(order) {
  return order.items.reduce((sum, item) => sum + item.qty, 0)
}
