import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useQuery, useUrlFilters } from '../../components/useScreen.js'
import { canCancel, orders, ORDER_FLOW } from '../../services/index.js'
import { displayDate, localDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import { orderSource, orderStatusLabel, sourceOptions } from './orderOptions.js'

export const orderStatusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'fulfil', label: 'To fulfil' },
  ...[...ORDER_FLOW, 'CANCELLED'].map(value => ({ value, label: value[0] + value.slice(1).toLowerCase() }))
]

const sortOptions = [
  { value: 'placedAt-desc', label: 'Newest first' },
  { value: 'placedAt-asc', label: 'Oldest first' },
  { value: 'customer-asc', label: 'Customer A–Z' },
  { value: 'customer-desc', label: 'Customer Z–A' },
  { value: 'total-asc', label: 'Total low to high' },
  { value: 'total-desc', label: 'Total high to low' }
]

export default function OrderList() {
  const query = useQuery(orders.list)
  const filters = useUrlFilters()
  const status = filters.get('status')
  const source = filters.get('source')
  const from = filters.get('from')
  const to = filters.get('to')
  const excludeCancelled = filters.get('sales') === '1'
  return <ScreenState query={query}>{all => {
    const rows = all.filter(order => {
      const date = localDate(order.placedAt)
      return (!from || date >= from) && (!to || date <= to)
        && (!status || (status === 'fulfil' ? canCancel(order.status) : order.status === status))
        && (!excludeCancelled || order.status !== 'CANCELLED')
        && (!source || (order.source || 'unrecorded') === source)
    })
    return <>
      <PageAction><Link className="button primary" to="/orders/new"><Plus size={16} /> New order</Link></PageAction>
      <div className="section-intro"><p>Review orders, manage fulfilment, and track deliveries.</p></div>
      <ContinuousTable label="Orders" rows={rows} getId={row => row.orderId} emptyTitle="No orders found"
        sortOptions={sortOptions} resultLabel="order"
        search={filters.get('q')} onSearch={value => filters.put('q', value)} searchBy={row => [row.orderId, row.customer, row.phone, orderSource(row)].join(' ')}
        filters={[
          { label: 'Status', options: orderStatusOptions, value: status, onChange: value => filters.put('status', value) },
          { label: 'Source', options: [{value: '', label: 'All sources'}, ...sourceOptions, {value: 'unrecorded', label: 'Not recorded'}], value: source, onChange: value => filters.put('source', value) },
          { label: 'From', type: 'date', value: from, onChange: value => filters.put('from', value) },
          { label: 'To', type: 'date', value: to, onChange: value => filters.put('to', value) }
        ]}
        toolbar={excludeCancelled && <button type="button" className="button small" onClick={() => filters.put('sales', '')}>Include cancelled orders</button>}
        columns={[
          { key: 'orderId', label: 'Order ID', sort: row => row.orderId, render: row => <Link className="table-link" to={'/orders/' + row.orderId}>{row.orderId}</Link> },
          { key: 'placedAt', label: 'Date', sort: row => Date.parse(row.placedAt), render: row => displayDate(row.placedAt) },
          { key: 'customer', label: 'Customer', sort: row => row.customer },
          { key: 'source', label: 'Source', sort: orderSource, render: orderSource },
          { key: 'items', label: 'Items', sort: countItems, render: countItems },
          { key: 'total', label: 'Total', sort: row => row.total, render: row => money(row.total) },
          { key: 'status', label: 'Status', sort: orderStatusLabel, render: row => <StatusBadge status={orderStatusLabel(row)} /> }
        ]}
      />
    </>
  }}</ScreenState>
}

function countItems(order) {
  return order.items.reduce((sum, item) => sum + item.qty, 0)
}
