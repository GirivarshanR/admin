import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import DataTable from '../../components/DataTable.jsx'
import DesignReference from '../../components/DesignReference.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import Modal from '../../components/Modal.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import FormField from '../../components/FormField.jsx'
import Select from '../../components/Select.jsx'
import { useMutation, useQuery, useUnsaved, useUrlFilters } from '../../components/useScreen.js'
import { ADJUSTMENT_REASONS, adjustVariantStock, inventoryLog, products, settings } from '../../services/index.js'
import { loadDesignNumbers } from '../../services/adminDetails.js'
import { isLow, SIZES, whole } from '../../utils/validate.js'
import { variantStock } from '../../utils/variants.js'
import AdjustmentHistory from './AdjustmentHistory.jsx'

const load = () => Promise.all([products.list(), settings.get(), inventoryLog.list(), loadDesignNumbers()])

export default function InventoryTable() {
  const query = useQuery(load)
  const filters = useUrlFilters()
  const [active, setActive] = useState(null)
  const opening = useMutation()
  const low = filters.get('stock') === 'low'

  function openAdjustment(row) {
    opening.run(async () => {
      const product = await products.get(row.productId)
      const variant = product?.variants.find(item => item.id === row.id)
      if (!variant) throw new Error('This colour variant could not be found.')
      return { ...variant, productId: product.id, name: product.name }
    }, null, setActive, query.retry)
  }

  function closeAdjustment() {
    setActive(null)
    query.retry()
  }

  return <ScreenState query={query}>{([all, configuration, history, numbers]) => <div className="grid gap-6">
    <div className="section-intro mb-0"><p>Low stock is 1–{configuration.lowStockLimit} units per colour and size.</p></div>
    <DataTable label="Inventory" getId={row => row.productId + '-' + row.id}
      rows={all.flatMap(product => product.variants.map(variant => ({ ...variant, productId: product.id, name: product.name, designId: product.designId })))
        .filter(variant => !low || SIZES.some(size => isLow(variant.stock[size], configuration.lowStockLimit)))}
      searchBy={row => [row.name, row.color, row.sku].join(' ')} search={filters.get('q')} onSearch={value => filters.put('q', value)}
      filters={[{ label: 'Stock level', value: low ? 'low' : '', onChange: value => filters.put('stock', value), options: [{ value: '', label: 'All stock' }, { value: 'low', label: 'Low stock' }] }]}
      emptyTitle={low ? 'No low-stock colours' : 'No inventory found'}
      columns={[
        { key: 'name', label: 'Product', sort: row => row.name, render: row => <Link className="table-link" to={'/products/' + row.productId}>{row.name}</Link> },
        { key: 'color', label: 'Colour', sort: row => row.color },
        { key: 'sku', label: 'SKU', sort: row => row.sku },
        { key: 'designId', label: 'Design ID', sort: row => numbers[row.designId] ?? 0, render: row => <DesignReference id={row.designId} numbers={numbers} /> },
        ...SIZES.map(size => ({ key: size, label: size, sort: row => row.stock[size], render: row => <span className={isLow(row.stock[size], configuration.lowStockLimit) ? 'stock-low' : undefined}>
          {row.stock[size]}{isLow(row.stock[size], configuration.lowStockLimit) && <span className="sr-only">, low stock</span>}
        </span> })),
        { key: 'total', label: 'Total', sort: variantStock, render: variantStock },
        { key: 'actions', label: 'Actions', align: 'right', render: row => <button className="button small" type="button"
          onClick={() => openAdjustment(row)} disabled={opening.busy}
          aria-label={'Adjust stock for ' + row.name + ', ' + row.color}><SlidersHorizontal size={14} /> Adjust</button> }
      ]}
    />
    <AdjustmentHistory rows={history} products={all} />
    {active && <AdjustModal variant={active} onClose={closeAdjustment} />}
  </div>}</ScreenState>
}

function AdjustModal({ variant, onClose }) {
  const [stock, setStock] = useState(variant.stock)
  const [reason, setReason] = useState('')
  const [discard, setDiscard] = useState(false)
  const changedSizes = SIZES.filter(size => !whole(stock[size]) || Number(stock[size]) !== variant.stock[size])
  const dirty = changedSizes.length > 0 || Boolean(reason)
  const guard = useUnsaved(dirty)
  const mutation = useMutation()
  const requestClose = () => dirty ? setDiscard(true) : onClose()
  return <>
    <Modal title="Adjust stock" onClose={requestClose} busy={mutation.busy}>
      <p className="mb-1 font-bold">{variant.name}, {variant.color}</p>
      <p className="mb-4 muted">Enter the new stock totals. The reason applies to all changed sizes.</p>
      <form className="grid gap-4" noValidate onSubmit={event => {
        event.preventDefault()
        if (!changedSizes.length || !reason) return
        const changes = Object.fromEntries(changedSizes.map(size => [size, { expected: variant.stock[size], quantity: stock[size] }]))
        mutation.run(() => adjustVariantStock(variant.productId, variant.id, changes, reason), 'Stock adjusted.', onClose)
      }}>
        <div className="form-grid four">{SIZES.map(size => <FormField key={size} label={'Size ' + size} required error={mutation.errors[size]}>
          <input type="number" min="0" step="1" value={stock[size]} disabled={mutation.busy} onChange={event => {
            const value = event.target.value
            setStock(previous => ({ ...previous, [size]: value }))
          }} />
        </FormField>)}</div>
        {mutation.errors.stock && <p className="field-error" role="alert">{mutation.errors.stock}</p>}
        <FormField label="Reason" required error={mutation.errors.reason}>
          <Select options={[{ value: '', label: 'Choose reason' }, ...ADJUSTMENT_REASONS]} value={reason}
            disabled={mutation.busy} onChange={event => setReason(event.target.value)} />
        </FormField>
        <div className="form-actions mt-0"><button className="button" type="button" disabled={mutation.busy} onClick={requestClose}>Close</button>
          <button className="button primary" type="submit" disabled={mutation.busy || !changedSizes.length || !reason}>{mutation.busy ? 'Saving…' : 'Save adjustment'}</button></div>
      </form>
    </Modal>
    {discard && <ConfirmDialog title="Discard stock adjustment?" label="Discard adjustment" onCancel={() => setDiscard(false)} onConfirm={onClose} />}
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
