import { getCustomDraft, isCompletedCustomOrder, updateCompletedCustomOrder } from './customDrafts.js'
import { canCancel, nextOrderStatus } from './workflows.js'
import { checkFields, clean } from '../utils/validate.js'

export function amountInPaise(value) {
  const paise = Math.round(Number(value) * 100)
  return /^\d+(?:\.\d{1,2})?$/.test(clean(value).replace(/^\./, '0.')) && Number.isSafeInteger(paise) ? paise : null
}

export function asCustomOrder(draft) {
  const placedAt = draft.placedAt || draft.updatedAt
  const quotedPaise = amountInPaise(draft.quote)
  const total = quotedPaise > 0 ? quotedPaise / 100 : null
  const { images, returns, ...details } = draft
  return {
    ...details, local: true, orderId: draft.id, placedAt, status: draft.status || 'PACKED',
    courier: draft.courier || '', tracking: draft.tracking || '', total, subtotal: total, discount: 0, shipping: 0,
    paymentStatus: draft.paymentStatus || 'unpaid',
    timeline: draft.timeline || [{ status: 'PACKED', at: placedAt, detail: 'Custom request completed.' }],
    items: [{
      kind: 'custom', productName: 'Custom print', category: draft.category, qty: Number(draft.qty),
      color: draft.color, size: draft.size, price: total == null ? null : total / Number(draft.qty), lineTotal: total,
      custom: { instructions: draft.note, images }
    }]
  }
}

export function customPrintOrder(order) {
  if (order.total == null) return order
  const [item] = order.items
  const paise = amountInPaise(order.total)
  const base = Math.floor(paise / item.qty)
  const remainder = paise % item.qty
  const items = [{ ...item, qty: item.qty - remainder, price: base / 100 }]
  if (remainder) items.push({ ...item, qty: remainder, price: (base + 1) / 100 })
  return { ...order, items }
}

export async function getCustomOrderRecord(id) {
  const draft = await getCustomDraft(id)
  return await isCompletedCustomOrder(draft) ? draft : null
}

function changeOrder(id, change) {
  return updateCompletedCustomOrder(id, draft => {
    const order = asCustomOrder(draft)
    const { status = order.status, detail, ...fields } = change(order)
    const at = new Date().toISOString()
    Object.assign(draft, fields, {
      status, placedAt: order.placedAt,
      timeline: [...order.timeline, { status: fields.paymentStatus ? 'Paid' : status, detail, at,
        ...(fields.deliveryMode === 'self' && { label: status === 'SHIPPED' ? 'Out for delivery' : 'Self-delivered' }) }]
    })
    return asCustomOrder(draft)
  })
}

export const customOrderActions = {
  updateStatus: (id, status, input) => changeOrder(id, order => {
    if (!status || status !== nextOrderStatus(order.status, order.fulfilment) || order.deliveryMode === 'self') {
      throw new Error('This order cannot move to that status.')
    }
    if (status !== 'SHIPPED') return { status }
    const courier = clean(input?.courier)
    const tracking = clean(input?.tracking)
    checkFields({ ...(!courier && { courier: 'Enter a courier.' }), ...(!tracking && { tracking: 'Enter a tracking number.' }) })
    return { status, courier, tracking, detail: courier + ' · ' + tracking }
  }),
  cancel: (id, reason) => changeOrder(id, order => {
    if (!canCancel(order.status)) throw new Error('Only placed or packed orders can be cancelled.')
    const cancelReason = clean(reason)
    checkFields(cancelReason ? {} : { reason: 'Enter a cancellation reason.' })
    return { status: 'CANCELLED', cancelReason, detail: cancelReason }
  }),
  recordPayment: (id, { paymentMethod }) => changeOrder(id, order => {
    if (order.status === 'CANCELLED' || order.paymentStatus !== 'unpaid') throw new Error('This order cannot be marked paid.')
    if (order.total == null) throw new Error('A valid saved quote is required to record payment.')
    const methods = ['cash', 'upi', 'bankTransfer', 'card', 'other', ...(order.fulfilment === 'pickup' ? [] : ['cod'])]
    checkFields(methods.includes(paymentMethod) ? {} : { paymentMethod: 'Choose a payment method.' })
    return { paymentStatus: 'paid', paymentMethod, detail: 'Payment recorded.' }
  }),
  selfDeliver: (id, fromStatus) => changeOrder(id, order => {
    if (order.fulfilment === 'pickup' || order.status !== fromStatus) throw new Error('This order cannot move to that status.')
    if (order.status === 'PACKED') return { status: 'SHIPPED', deliveryMode: 'self', courier: 'Self-delivery' }
    if (order.status === 'SHIPPED' && order.deliveryMode === 'self') return { status: 'DELIVERED', deliveryMode: 'self' }
    throw new Error('This order cannot move to that status.')
  })
}
