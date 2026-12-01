import DataTable from '../../components/DataTable.jsx'
import { displayDate } from '../../utils/date.js'

export default function AdjustmentHistory({ rows, products }) {
  const names = Object.fromEntries(products.map(product => [product.id, product.name]))
  return <section className="grid gap-3" aria-labelledby="adjustment-history">
    <h2 id="adjustment-history" className="uppercase">Adjustment history</h2>
    <DataTable label="Adjustment history" showSearch={false}
      rows={[...rows].reverse().sort((a, b) => Date.parse(b.at) - Date.parse(a.at))}
      getId={row => row.id} emptyTitle="No stock adjustments" emptyText="Stock changes will appear here."
      columns={[
        { key: 'at', label: 'Date', sort: row => Date.parse(row.at), render: row => displayDate(row.at) },
        { key: 'product', label: 'Product', sort: row => names[row.productId] ?? row.productId, render: row => names[row.productId] ?? row.productId },
        { key: 'color', label: 'Colour', sort: row => row.color, render: row => row.color || '—' },
        { key: 'size', label: 'Size' },
        { key: 'change', label: 'Change', sort: row => row.change, render: row => row.change > 0 ? '+' + row.change : row.change },
        { key: 'reason', label: 'Reason' }
      ]}
    />
  </section>
}
