import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable.jsx'

export default function LowStockList({ rows }) {
  return <section className="card dashboard-panel">
    <div className="card-heading"><h2>Low stock</h2><Link className="text-link" to="/inventory?stock=low">View inventory</Link></div>
    <DataTable label="Low stock" rows={rows}
      getId={row => row.id + '-' + row.variantId + '-' + row.size} showSearch={false} footer={rows.length > 10}
      emptyTitle="No low-stock sizes" emptyText="Stock levels are above the low-stock limit or sold out."
      columns={[
        { key: 'name', label: 'Product', render: row => <Link className="table-link" to={'/products/' + row.id}>{row.name}</Link> },
        { key: 'color', label: 'Colour' },
        { key: 'size', label: 'Size' },
        { key: 'units', label: 'Units', align: 'right', render: row => <span className="stock-low">{row.units}</span> }
      ]}
    />
  </section>
}
