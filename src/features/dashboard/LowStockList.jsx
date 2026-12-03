import { Link } from 'react-router-dom'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import { SIZES } from '../../utils/validate.js'

const sortOptions = [
  { value: 'units-asc', label: 'Fewest units first' },
  { value: 'units-desc', label: 'Most units first' },
  { value: 'name-asc', label: 'Product A–Z' },
  { value: 'name-desc', label: 'Product Z–A' },
  { value: 'color-asc', label: 'Colour A–Z' },
  { value: 'size-asc', label: 'Smallest size first' }
]

export default function LowStockList({ rows }) {
  return <section className="card dashboard-panel">
    <div className="card-heading"><h2>Low stock</h2><Link className="text-link" to="/inventory?stock=low">View inventory</Link></div>
    <ContinuousTable label="Low stock" rows={rows} sortOptions={sortOptions} sortParam="lowStockSort" resultLabel="low-stock size"
      getId={row => row.id + '-' + row.variantId + '-' + row.size} showSearch={false} scrollRows
      emptyTitle="No low-stock sizes" emptyText="Stock levels are above the low-stock limit or sold out."
      columns={[
        { key: 'name', label: 'Product', sort: row => row.name, render: row => <Link className="table-link" to={'/products/' + row.id}>{row.name}</Link> },
        { key: 'color', label: 'Colour', sort: row => row.color },
        { key: 'size', label: 'Size', sort: row => SIZES.indexOf(row.size) },
        { key: 'units', label: 'Units', sort: row => row.units, align: 'right', render: row => <span className="stock-low">{row.units}</span> }
      ]}
    />
  </section>
}
