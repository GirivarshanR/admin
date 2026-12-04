import { listCustomOrderRecords, updateCompletedCustomOrder } from './customDrafts.js'
import { amountInPaise, asCustomOrder, getCustomOrderRecord } from './customOrders.js'
import { checkFields, clean, makeId, whole } from '../utils/validate.js'

export const customReturnPath = id => '/returns/custom/' + encodeURIComponent(id)
export const newCustomReturnPath = id => '/returns/new?custom=' + encodeURIComponent(id)

function options(draft) {
  const order = asCustomOrder(draft)
  const cases = draft.returns ?? []
  const [item] = order.items
  const reserved = cases.filter(entry => entry.status !== 'REJECTED')
  const availableQty = item.qty - reserved.reduce((sum, record) => sum + record.items[0].qty, 0)
  const availablePaise = (amountInPaise(order.total) ?? 0) - reserved.reduce((sum, record) => sum + record.maxRefundPaise, 0)
  return { order, cases, availableItems: [{
    name: item.productName, category: item.category, color: item.color, size: item.size,
    lineIndex: 0, availableQty, availablePaise
  }] }
}

function move(record, status, detail = '', at = new Date().toISOString()) {
  record.status = status
  record.updatedAt = at
  record.timeline.push({ status, at, detail })
  return record
}

function update(orderId, id, allowed, apply) {
  return updateCompletedCustomOrder(orderId, draft => {
    const record = draft.returns?.find(entry => entry.id === id)
    if (!record) throw new Error('Return not found.')
    if (!allowed.includes(record.status)) throw new Error('This return has already moved to another stage. Reload its details.')
    return apply(record, draft)
  })
}

export const customReturns = {
  list: async () => (await listCustomOrderRecords()).completedOrders.flatMap(draft => draft.returns ?? []),
  async options(id) {
    const draft = await getCustomOrderRecord(id)
    return draft && options(draft)
  },
  eligibleOrders: async () => (await listCustomOrderRecords()).completedOrders.map(options)
    .filter(({ order, availableItems }) => order.status === 'DELIVERED' && availableItems[0].availableQty > 0)
    .map(({ order }) => order),
  create: ({ orderId, reason: inputReason, quantities }) => updateCompletedCustomOrder(orderId, draft => {
    const { order, cases, availableItems: [item] } = options(draft)
    if (order.status !== 'DELIVERED') throw new Error('Returns can be created after delivery or pickup.')
    const reason = clean(inputReason)
    const input = quantities?.[0]
    const qty = Number(input)
    checkFields({
      ...(!reason && { reason: 'Enter the reason for the return.' }),
      ...(!whole(input) || qty < 1 || qty > item.availableQty || Object.keys(quantities ?? {}).some(key => key !== '0')
        ? { 'quantity-0': 'Enter a whole quantity from 1 to ' + item.availableQty + '.' } : {})
    })
    const { availablePaise, availableQty, ...line } = item
    const maxRefundPaise = Number(BigInt(availablePaise) * BigInt(qty) / BigInt(availableQty))
    const at = new Date().toISOString()
    const record = {
      id: makeId('RET-CUSTOM'), local: true, orderId, customer: order.customer, reason,
      items: [{ ...line, qty, maxRefundPaise }], maxRefundPaise, refund: null, createdAt: at, timeline: []
    }
    draft.returns = [...cases, record]
    return move(record, 'REQUESTED', '', at)
  }),
  approve: (orderId, id) => update(orderId, id, ['REQUESTED'], record => move(record, 'APPROVED')),
  reject: (orderId, id, input) => update(orderId, id, ['REQUESTED', 'APPROVED'], record => {
    const reason = clean(input)
    checkFields(reason ? {} : { reason: 'Enter a rejection reason.' })
    return move(record, 'REJECTED', reason)
  }),
  receive: (orderId, id) => update(orderId, id, ['APPROVED'], record => move(record, 'RECEIVED')),
  refund: (orderId, id, input) => update(orderId, id, ['RECEIVED'], (record, draft) => {
    if (asCustomOrder(draft).total == null) throw new Error('A valid saved quote is required to record a refund.')
    const paise = amountInPaise(input)
    const min = record.maxRefundPaise > 0 ? 1 : 0
    checkFields(paise != null && paise >= min && paise <= record.maxRefundPaise
      ? {} : { amount: 'Enter a refund within the refundable amount, with up to two decimal places.' })
    const at = new Date().toISOString()
    record.refund = { amountPaise: paise, at, reference: 'DEMO-' + record.id }
    return move(record, 'REFUNDED', '', at)
  })
}
