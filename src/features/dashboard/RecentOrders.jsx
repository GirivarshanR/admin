import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'

export default function RecentOrders({ rows }) {
  return <section className="card dashboard-panel">
    <div className="card-heading"><h2>Recent orders</h2><Link className="text-link" to="/orders">View all orders</Link></div>
    <DataTable label="Recent orders" rows={rows} getId={row => row.orderId} showSearch={false} footer={false}
      emptyTitle="No orders yet" emptyText="The latest orders will appear here."
      columns={[
        { key: 'orderId', label: 'Order', render: row => <><Link className="table-link" to={'/orders/' + row.orderId}>{row.orderId}</Link><small className="block muted">{row.customer}</small></> },
        { key: 'date', label: 'Date', render: row => displayDate(row.placedAt) },
        { key: 'total', label: 'Total', align: 'right', render: row => money(row.total) },
        { key: 'status', label: 'Status', align: 'right', render: row => <StatusBadge status={row.status} /> }
      ]}
    />
  </section>
}
