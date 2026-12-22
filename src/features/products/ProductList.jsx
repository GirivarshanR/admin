import { useState } from 'react'
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import DesignReference from '../../components/DesignReference.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import { useMutation, useQuery, useUrlFilters } from '../../components/useScreen.js'
import { categories, designs, products, settings } from '../../services/index.js'
import { displayDesignId, loadDesignNumbers } from '../../services/adminDetails.js'
import { isLow, SIZES } from '../../utils/validate.js'
import { productSkus, totalStock, variantImage, variantMrp, variantPrice } from '../../utils/variants.js'
import { money } from '../../utils/money.js'

const load = () => Promise.all([products.list(), categories.list(), settings.get(), designs.list(), loadDesignNumbers()])

const sortOptions = [
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
  { value: 'created-desc', label: 'Newest first' },
  { value: 'created-asc', label: 'Oldest first' },
  { value: 'price-asc', label: 'Price low to high' },
  { value: 'price-desc', label: 'Price high to low' },
  { value: 'stock-asc', label: 'Stock low to high' },
  { value: 'stock-desc', label: 'Stock high to low' }
]

const sortAccessors = { created: row => Date.parse(row.createdAt) || 0, stock: totalStock }

function range(product, value) {
  const values = product.variants.map(variant => value(product, variant))
  const min = Math.min(...values)
  const max = Math.max(...values)
  return { min, label: min === max ? money(min) : money(min) + '–' + money(max) }
}

export default function ProductList() {
  const navigate = useNavigate()
  const query = useQuery(load)
  const filters = useUrlFilters()
  const mutation = useMutation()
  const [selected, setSelected] = useState([])
  const [remove, setRemove] = useState(null)
  const [blocked, setBlocked] = useState(null)

  function changeStatus(ids, status) {
    mutation.run(() => products.setStatus(ids, status), status === 'published' ? 'Products published.' : 'Products unpublished.', () => {
      setBlocked(null)
      setSelected([])
      query.retry()
    })
  }

  return <>
    <PageAction><Link className="button primary" to="/products/new"><Plus size={16} /> New product</Link></PageAction>
    <div className="section-intro"><p>Manage products, availability, and publishing.</p></div>
    <ScreenState query={query}>{([all, groups, configuration, artwork, numbers]) => {
      const category = filters.get('category')
      const requestedDesign = filters.get('design')
      const design = artwork.some(item => item.id === requestedDesign) ? requestedDesign : ''
      const status = filters.get('status')
      const stock = filters.get('stock')
      const names = Object.fromEntries(groups.map(group => [group.slug, group.name]))
      const rows = all.filter(product => (!category || product.category === category) && (!status || product.status === status)
        && (!design || product.designId === design)
        && (!stock || (stock === 'out' ? totalStock(product) === 0 : stock === 'low'
          ? product.variants.some(variant => SIZES.some(size => isLow(variant.stock[size], configuration.lowStockLimit))) : totalStock(product) > 0)))
      const columns = [
        { key: 'image', label: 'Image', render: row => <ImagePreview src={variantImage(row, row.variants[0])} alt="" /> },
        { key: 'name', label: 'Name', sort: row => row.name, render: row => <Link className="table-link" to={'/products/' + row.id}>{row.name}</Link> },
        { key: 'sku', label: 'SKU', sort: row => row.sku },
        { key: 'designId', label: 'Design ID', sort: row => numbers[row.designId] ?? 0, render: row => <DesignReference id={row.designId} numbers={numbers} /> },
        { key: 'category', label: 'Category', sort: row => names[row.category] ?? '', render: row => names[row.category] ?? '—' },
        { key: 'price', label: 'Price', sort: row => range(row, variantPrice).min, render: row => range(row, variantPrice).label },
        { key: 'mrp', label: 'MRP', sort: row => range(row, variantMrp).min, render: row => range(row, variantMrp).label },
        { key: 'status', label: 'Status', sort: row => row.status, render: row => <StatusBadge status={row.status} /> },
        { key: 'actions', label: 'Actions', align: 'right', render: row => <div className="inline-flex gap-1">
          <Link className="icon-button subtle" aria-label={'Edit ' + row.name} title="Edit" to={'/products/' + row.id + '/edit'}><Pencil size={15} /></Link>
          <button className="icon-button subtle" type="button" aria-label={'Duplicate ' + row.name} title="Duplicate" disabled={mutation.busy}
            onClick={() => mutation.run(() => products.duplicate(row.id), 'Draft copy created.', query.retry)}><Copy size={15} /></button>
          <button className="icon-button subtle" type="button" aria-label={'Delete ' + row.name} title="Delete" disabled={mutation.busy}
            onClick={() => setRemove(row)}><Trash2 size={15} /></button>
        </div> }
      ]
      return <ContinuousTable label="Products" rows={rows} columns={columns} getId={row => row.id} resultLabel="product"
        onRowClick={row => navigate('/products/' + encodeURIComponent(row.id))}
        sortOptions={sortOptions} sortAccessors={sortAccessors}
        search={filters.get('q')} onSearch={value => { setSelected([]); filters.put('q', value) }}
        searchBy={row => [row.name, row.id, displayDesignId(row.designId, numbers), ...productSkus(row), ...row.variants.map(variant => variant.color)].join(' ')}
        filters={[
          { label: 'Category', options: [{value: '', label: 'All categories'}, ...groups.map(group => ({value: group.slug, label: group.name}))], value: category, onChange: value => { setSelected([]); filters.put('category', value) } },
          { label: 'Print design', options: [{value: '', label: 'All print designs'}, ...artwork.map(item => ({value: item.id, label: item.name}))], value: design, onChange: value => { setSelected([]); filters.put('design', value) } },
          { label: 'Status', options: [{value: '', label: 'All statuses'}, {value: 'published', label: 'Published'}, {value: 'draft', label: 'Draft'}], value: status, onChange: value => { setSelected([]); filters.put('status', value) } },
          { label: 'Stock', options: [{value: '', label: 'All stock'}, {value: 'in', label: 'In stock'}, {value: 'low', label: 'Low stock'}, {value: 'out', label: 'Out of stock'}], value: stock, onChange: value => { setSelected([]); filters.put('stock', value) } }
        ]}
        selected={selected} onSelection={setSelected} emptyTitle="No products found"
        toolbar={selected.length > 0 && <div className="table-bulk-actions flex items-center gap-2 ml-auto">
          <span className="muted" aria-live="polite">{selected.length} selected</span>
          <button className="button small primary" type="button" disabled={mutation.busy} onClick={() => changeStatus(selected, 'published')}>Publish</button>
          <button className="button small" type="button" disabled={mutation.busy} onClick={() => changeStatus(selected, 'draft')}>Unpublish</button>
        </div>}
      />
    }}</ScreenState>
    {remove && <ConfirmDialog title="Delete product?" label="Delete product" onCancel={() => setRemove(null)} busy={mutation.busy}
      onConfirm={() => mutation.run(() => products.remove(remove.id), 'Product deleted.', () => {
        setSelected(ids => ids.filter(id => id !== remove.id)); setRemove(null); query.retry()
      }, error => { if (error.code === 'PRODUCT_IN_ORDER') { setBlocked(remove); setRemove(null) } })}>
      <p>Delete <strong>{remove.name}</strong> and remove it from any collections?</p>
    </ConfirmDialog>}
    {blocked && <ConfirmDialog title="Product appears in an order" label="Unpublish product" busy={mutation.busy} onCancel={() => setBlocked(null)}
      onConfirm={() => changeStatus([blocked.id], 'draft')}>
      <p>Unpublish <strong>{blocked.name}</strong> to hide it from the storefront catalogue.</p>
    </ConfirmDialog>}
  </>
}
