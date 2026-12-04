import { useCallback, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { returns } from '../../services/index.js'
import { customReturnPath, customReturns } from '../../services/customReturns.js'

export function itemVariant(item) {
  return [item.color, 'Size ' + item.size, item.sku].filter(Boolean).join(' · ')
}

export default function ReturnCreate() {
  const [params, setParams] = useSearchParams()
  const customId = params.get('custom') ?? ''
  const orderId = params.get('order') ?? ''
  const selectedValue = customId ? 'custom=' + customId : orderId ? 'order=' + orderId : ''
  const load = useCallback(() => Promise.all([
    returns.eligibleOrders(), customReturns.eligibleOrders(),
    customId ? customReturns.options(customId) : orderId ? returns.options(orderId) : null
  ]), [customId, orderId])
  const query = useQuery(load)

  return <ScreenState query={query}>{([orders, customOrders, selected]) => {
    const options = [...orders, ...customOrders].map(order => ({
      value: (order.local ? 'custom=' : 'order=') + order.orderId,
      label: order.orderId + ' · ' + order.customer + (order.local ? ' (this browser only)' : '')
    }))
    if (selectedValue && !options.some(option => option.value === selectedValue)) {
      options.push({ value: selectedValue, label: customId || orderId })
    }
    const items = selected?.order.status === 'DELIVERED' ? selected.availableItems.filter(item => item.availableQty > 0) : []

    return <div className="grid gap-4">
      <FormSection title="Delivered order">
        <FormField label="Order" required>
          <Select value={selectedValue} options={[{ value: '', label: 'Choose an order' }, ...options]}
            onChange={event => {
              const [key, ...value] = event.target.value.split('=')
              setParams(key ? { [key]: value.join('=') } : {})
            }} />
        </FormField>
      </FormSection>
      {items.length ? <RequestForm key={selectedValue} orderId={customId || orderId} local={Boolean(customId)} items={items} /> : <div className="card">
        <EmptyState title={selectedValue ? 'No items available to return' : options.length ? 'Choose a delivered order' : 'No eligible orders'}>
          {selectedValue ? 'Choose a delivered order with items available for return.' : 'Available quantities appear here when you select an order.'}
        </EmptyState>
      </div>}
    </div>
  }}</ScreenState>
}

function RequestForm({ orderId, items, local }) {
  const [quantities, setQuantities] = useState({})
  const [reason, setReason] = useState('')
  const mutation = useMutation()
  const guard = useUnsaved(Boolean(reason) || Object.values(quantities).some(value => value && value !== '0'))
  const navigate = useNavigate()

  return <>
    <form noValidate onSubmit={event => {
      event.preventDefault()
      mutation.run(() => (local ? customReturns : returns).create({ orderId, reason, quantities }), 'Return created.', record => {
        guard.allow()
        navigate(local ? customReturnPath(record.id) : '/returns/' + record.id)
      })
    }}>
      <FormSection title="Items to return">
        <div className="grid gap-3">
          {items.map(item => <div className="form-grid items-center border-b border-border pb-3" key={item.lineIndex}>
            <div><p className="font-bold">{item.name}</p><p className="muted">{itemVariant(item)}</p></div>
            <FormField label={'Return quantity for ' + item.name + (item.color ? ', ' + item.color : '') + ', size ' + item.size}
              error={mutation.errors['quantity-' + item.lineIndex]}
              hint={item.availableQty + ' available'}>
              <input type="number" min="0" max={item.availableQty} step="1" placeholder="0" disabled={mutation.busy}
                value={quantities[item.lineIndex] ?? ''} onChange={event => {
                  const value = event.target.value
                  setQuantities(previous => ({ ...previous, [item.lineIndex]: value }))
                }} />
            </FormField>
          </div>)}
          {mutation.errors.items && <p className="field-error" role="alert">{mutation.errors.items}</p>}
          <FormField label="Return reason" required error={mutation.errors.reason}>
            <textarea value={reason} disabled={mutation.busy} onChange={event => setReason(event.target.value)} />
          </FormField>
        </div>
        <div className="form-actions">
          {!mutation.busy && <Link className="button" to="/returns">Cancel</Link>}
          <button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Create return'}</button>
        </div>
      </FormSection>
    </form>
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
