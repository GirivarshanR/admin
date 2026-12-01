import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import Modal from '../../components/Modal.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import FormField from '../../components/FormField.jsx'
import Select from '../../components/Select.jsx'
import { useMutation, useQuery, useUnsaved, useUrlFilters } from '../../components/useScreen.js'
import { ADJUSTMENT_REASONS, adjustStock, inventoryLog, products, settings } from '../../services/index.js'
import { isLow, SIZES, whole, FieldError } from '../../utils/validate.js'
import { variantStock } from '../../utils/variants.js'
import AdjustmentHistory from './AdjustmentHistory.jsx'

const load = () => Promise.all([products.list(), settings.get(), inventoryLog.list()])

export default function InventoryTable() {
  const query = useQuery(load)
  const filters = useUrlFilters()
  const [active, setActive] = useState(null)
  const low = filters.get('stock') === 'low'
  return <ScreenState query={query}>{([all, configuration, history]) => <div className="grid gap-6">
    <div className="section-intro mb-0"><p>Low stock is 1–{configuration.lowStockLimit} units per colour and size.</p></div>
    <DataTable label="Inventory" getId={row => row.productId + '-' + row.id}
      rows={all.flatMap(product => product.variants.map(variant => ({ ...variant, productId: product.id, name: product.name })))
        .filter(variant => !low || SIZES.some(size => isLow(variant.stock[size], configuration.lowStockLimit)))}
      searchBy={row => [row.name, row.color, row.sku].join(' ')} search={filters.get('q')} onSearch={value => filters.put('q', value)}
      filters={[{ label: 'Stock level', value: low ? 'low' : '', onChange: value => filters.put('stock', value), options: [{ value: '', label: 'All stock' }, { value: 'low', label: 'Low stock' }] }]}
      emptyTitle={low ? 'No low-stock colours' : 'No inventory found'}
      columns={[
        { key: 'name', label: 'Product', sort: row => row.name, render: row => <Link className="table-link" to={'/products/' + row.productId}>{row.name}</Link> },
        { key: 'color', label: 'Colour', sort: row => row.color },
        { key: 'sku', label: 'SKU', sort: row => row.sku },
        ...SIZES.map(size => ({ key: size, label: size, sort: row => row.stock[size], render: row => <span className={isLow(row.stock[size], configuration.lowStockLimit) ? 'stock-low' : undefined}>
          {row.stock[size]}{isLow(row.stock[size], configuration.lowStockLimit) && <span className="sr-only">, low stock</span>}
        </span> })),
        { key: 'total', label: 'Total', sort: variantStock, render: variantStock },
        { key: 'actions', label: 'Actions', align: 'right', render: row => <button className="button small" type="button" onClick={() => setActive(row)} aria-label={'Adjust stock for ' + row.name + ', ' + row.color}><SlidersHorizontal size={14} /> Adjust</button> }
      ]}
    />
    <AdjustmentHistory rows={history} products={all} />
    {active && <AdjustModal variant={active} onClose={() => setActive(null)} onSaved={() => { setActive(null); query.retry() }} />}
  </div>}</ScreenState>
}

function AdjustModal({ variant, onClose, onSaved }) {
  const [size, setSize] = useState('S')
  const [direction, setDirection] = useState('add')
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')
  const [discard, setDiscard] = useState(false)
  const dirty = size !== 'S' || direction !== 'add' || Boolean(quantity || reason)
  const guard = useUnsaved(dirty)
  const mutation = useMutation()
  const requestClose = () => dirty ? setDiscard(true) : onClose()
  return <>
    <Modal title="Adjust stock" onClose={requestClose} busy={mutation.busy}>
      <p className="mb-4"><strong>{variant.name}, {variant.color}</strong> <span className="muted">· {variant.stock[size]} units in size {size}</span></p>
      <form noValidate onSubmit={event => {
        event.preventDefault()
        mutation.run(async () => {
          if (!whole(quantity) || Number(quantity) < 1) throw new FieldError({ quantity: 'Enter a whole quantity above zero.' })
          return adjustStock(variant.productId, variant.id, size, Number(quantity) * (direction === 'add' ? 1 : -1), reason)
        }, 'Stock adjusted.', onSaved)
      }}>
        <div className="form-grid">
          <FormField label="Size" required error={mutation.errors.size}><Select options={SIZES} value={size} onChange={event => setSize(event.target.value)} /></FormField>
          <FormField label="Change" required><Select options={[{ value: 'add', label: 'Add' }, { value: 'remove', label: 'Remove' }]} value={direction} onChange={event => setDirection(event.target.value)} /></FormField>
          <FormField label="Quantity" required error={mutation.errors.quantity}><input type="number" min="1" step="1" value={quantity} onChange={event => setQuantity(event.target.value)} /></FormField>
          <FormField label="Reason" required error={mutation.errors.reason}><Select options={[{ value: '', label: 'Choose reason' }, ...ADJUSTMENT_REASONS]} value={reason} onChange={event => setReason(event.target.value)} /></FormField>
        </div>
        <div className="form-actions"><button className="button" type="button" disabled={mutation.busy} onClick={requestClose}>Close</button>
          <button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Save adjustment'}</button></div>
      </form>
    </Modal>
    {discard && <ConfirmDialog title="Discard stock adjustment?" label="Discard adjustment" onCancel={() => setDiscard(false)} onConfirm={onClose} />}
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
