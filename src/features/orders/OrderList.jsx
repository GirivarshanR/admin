import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import DesignReference from '../../components/DesignReference.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useQuery, useUrlFilters } from '../../components/useScreen.js'
import { canCancel, orders, products, ORDER_FLOW } from '../../services/index.js'
import { loadDesignNumbers, orderRequestId } from '../../services/adminDetails.js'
import { customOrderPath, listCustomOrderRecords } from '../../services/customDrafts.js'
import { displayDate, localDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import { adminOrderStatus, orderSource, sourceOptions } from './orderOptions.js'
import { orderItemDesign } from './OrderItems.jsx'

export const orderStatusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'fulfil', label: 'To fulfil' },
  { value: 'Out for delivery', label: 'Out for delivery (self-delivery)' },
  { value: 'Self-delivered', label: 'Self-delivered' },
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

const load = () => Promise.all([orders.list(), products.list(), loadDesignNumbers(), listCustomOrderRecords()])
const requestId = row => row.requestId || orderRequestId(row)
const statusLabel = row => row.local ? 'Packed' : adminOrderStatus(row)
const sourceLabel = row => row.local ? 'Custom request' : orderSource(row)

export default function OrderList() {
  const query = useQuery(load)
  const filters = useUrlFilters()
  const status = filters.get('status')
  const source = filters.get('source')
  const from = filters.get('from')
  const to = filters.get('to')
  const excludeCancelled = filters.get('sales') === '1'
  return <ScreenState query={query}>{([all, catalogue, numbers, { packed }]) => {
    const byId = Object.fromEntries(catalogue.map(product => [product.id, product]))
    const designIds = order => [...new Set(order.items.map(item => orderItemDesign(item, byId[item.productId])).filter(Boolean))]
    const sharedRequests = new Set(all.map(orderRequestId).filter(Boolean))
    const local = packed.filter(draft => !sharedRequests.has(draft.requestId)).map(draft => ({
      ...draft, local: true, orderId: draft.id, status: 'PACKED', placedAt: draft.updatedAt,
      total: draft.quote ?? null, items: [{ qty: Number(draft.qty) || 0 }]
    }))
    const rows = [...all, ...local].filter(order => {
      const date = localDate(order.placedAt)
      return (!from || date >= from) && (!to || date <= to)
        && (!status || (status === 'fulfil' ? canCancel(order.status) : order.status === status || statusLabel(order) === status))
        && (!excludeCancelled || (!order.local && order.status !== 'CANCELLED'))
        && (!source || (order.local ? 'local-custom' : order.source || 'unrecorded') === source)
    })
    return <>
      <PageAction><div className="flex flex-wrap gap-2"><Link className="button" to="/orders/custom-drafts">Custom drafts</Link>
        <Link className="button primary" to="/orders/new"><Plus size={16} /> New order</Link></div></PageAction>
      <div className="section-intro"><p>Review orders, manage fulfilment, and track deliveries.</p></div>
      <ContinuousTable label="Orders" rows={rows} getId={row => row.orderId} emptyTitle="No orders found"
        sortOptions={sortOptions} resultLabel="order"
        search={filters.get('q')} onSearch={value => filters.put('q', value)} searchBy={row => [row.orderId, requestId(row), row.customer, row.phone, sourceLabel(row)].join(' ')}
        filters={[
          { label: 'Status', options: orderStatusOptions, value: status, onChange: value => filters.put('status', value) },
          { label: 'Source', options: [{value: '', label: 'All sources'}, ...sourceOptions, {value: 'local-custom', label: 'Custom request (this browser)'}, {value: 'unrecorded', label: 'Not recorded'}], value: source, onChange: value => filters.put('source', value) },
          { label: 'From', type: 'date', value: from, onChange: value => filters.put('from', value) },
          { label: 'To', type: 'date', value: to, onChange: value => filters.put('to', value) }
        ]}
        toolbar={excludeCancelled && <button type="button" className="button small" onClick={() => filters.put('sales', '')}>Include cancelled orders</button>}
        columns={[
          { key: 'orderId', label: 'Order ID', sort: row => row.orderId, render: row => <>
            <Link className="table-link" to={row.local ? customOrderPath(row.orderId) : '/orders/' + row.orderId}>{row.orderId}</Link>
            {requestId(row) && <small className="block muted">{requestId(row)}</small>}
            {row.local && <small className="block muted">This browser only</small>}
          </> },
          { key: 'placedAt', label: 'Date', sort: row => Date.parse(row.placedAt), render: row => displayDate(row.placedAt) },
          { key: 'customer', label: 'Customer', sort: row => row.customer },
          { key: 'source', label: 'Source', sort: sourceLabel, render: sourceLabel },
          { key: 'items', label: 'Items', sort: countItems, render: countItems },
          { key: 'designId', label: 'Design ID', render: row => designIds(row).length
            ? <div className="flex flex-wrap gap-2">{designIds(row).map(id => <DesignReference key={id} id={id} numbers={numbers} />)}</div> : '—' },
          { key: 'total', label: 'Total', sort: row => row.total ?? -1, render: row => row.total == null ? '—' : money(row.total) },
          { key: 'status', label: 'Status', sort: statusLabel, render: row => <StatusBadge status={statusLabel(row)} /> }
        ]}
      />
    </>
  }}</ScreenState>
}

function countItems(order) {
  return order.items.reduce((sum, item) => sum + item.qty, 0)
}
