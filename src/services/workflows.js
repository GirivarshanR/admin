import { collectionService, findRecord, writeData } from './database.js'
import { ORDER_FLOW, REQUEST_FLOW } from './seed.js'
import { changeStock } from './catalog.js'
import { checkFields, clean, makeId, numeric, SIZES, whole } from '../utils/validate.js'
import { variantPrice, variantSnapshot } from '../utils/variants.js'

const timelineEntry = (status, detail = '', at = new Date().toISOString()) => ({ status, at, detail })

function orderRecord(data, input, current) {
  if (current) throw new Error('Use the order actions to update this order.')
  const orderId = clean(input.orderId) || makeId('ORD')
  const items = (input.items ?? []).map(item => {
    const product = data.products.find(row => row.id === item.productId)
    const variants = product?.variants ?? []
    const variant = item.variantId ? variants.find(row => row.id === item.variantId)
      : variants.length === 1 ? variants[0] : null
    if (!variant) throw new Error('Choose a valid colour for each order item.')
    const price = item.price ?? variantPrice(product, variant)
    if (!SIZES.includes(item.size) || !whole(item.qty) || Number(item.qty) < 1 || !numeric(price) || Number(price) < 0) {
      throw new Error('An order requires valid line items.')
    }
    return { productId: product.id, ...variantSnapshot(variant), size: item.size, qty: Number(item.qty), price: Number(price) }
  })
  if (!items.length) throw new Error('An order requires valid line items.')
  if (data.orders.some(order => order.orderId === orderId)) throw new Error('This order ID is already in use.')
  const placedAt = clean(input.placedAt) || new Date().toISOString()
  const totals = Object.fromEntries(['subtotal', 'discount', 'shipping', 'total'].map(key => [key, Number(input[key] ?? 0)]))
  if (Object.values(totals).some(value => !Number.isFinite(value) || value < 0)) throw new Error('Enter valid order totals.')
  for (const item of items) changeStock(data, item.productId, item.variantId, item.size, -item.qty, 'Order ' + orderId, placedAt)
  return {
    orderId, customer: clean(input.customer), address: clean(input.address), city: clean(input.city), placedAt,
    status: 'PLACED', items,
    ...totals, courier: '', tracking: '', cancelReason: '', timeline: [timelineEntry('PLACED', '', placedAt)]
  }
}

export const canCancel = status => status === 'PLACED' || status === 'PACKED'
export const nextOrderStatus = (status, fulfilment) => {
  const flow = fulfilment === 'pickup' ? ['PLACED', 'PACKED', 'DELIVERED'] : ORDER_FLOW
  return flow.includes(status) ? flow[flow.indexOf(status) + 1] : undefined
}

export const updateOrderStatus = (id, status, input = {}) => writeData(data => {
  const order = findRecord(data.orders, 'orderId', id)
  if (!status || status !== nextOrderStatus(order.status)) throw new Error('This order cannot move to that status.')
  let detail = ''
  if (status === 'SHIPPED') {
    const courier = clean(input.courier)
    const tracking = clean(input.tracking)
    checkFields({ ...(!courier && { courier: 'Enter a courier.' }), ...(!tracking && { tracking: 'Enter a tracking number.' }) })
    Object.assign(order, { courier, tracking })
    detail = courier + ' · ' + tracking
  }
  order.status = status
  order.timeline.push(timelineEntry(status, detail))
  return order
})

export const cancelOrder = (id, reason) => writeData(data => {
  const order = findRecord(data.orders, 'orderId', id)
  if (!canCancel(order.status)) throw new Error('Only placed or packed orders can be cancelled.')
  const cancelReason = clean(reason)
  checkFields(cancelReason ? {} : { reason: 'Enter a cancellation reason.' })
  const at = new Date().toISOString()
  for (const item of order.items) {
    changeStock(data, item.productId, item.variantId, item.size, item.qty, 'Cancelled ' + id + ': ' + cancelReason, at)
  }
  Object.assign(order, { status: 'CANCELLED', cancelReason })
  order.timeline.push(timelineEntry('CANCELLED', cancelReason, at))
  return order
})

export const orders = collectionService('orders', 'orderId', orderRecord, (data, order) => {
  if (!['DELIVERED', 'CANCELLED'].includes(order.status)) throw new Error('Only finalized orders can be archived.')
  if (data.returns.some(record => record.orderId === order.orderId)) throw new Error('Orders with return records cannot be archived.')
})
orders.update = (id, input) => input.status === 'CANCELLED'
  ? cancelOrder(id, input.cancelReason)
  : updateOrderStatus(id, input.status, input)

export const isRequestFinal = status => ['COMPLETED', 'REJECTED'].includes(status)
export const nextRequestStatus = status => REQUEST_FLOW.includes(status) ? REQUEST_FLOW[REQUEST_FLOW.indexOf(status) + 1] : undefined

function requestRecord(_data, input) {
  return {
    id: clean(input.id) || makeId('CR'), name: clean(input.name), phone: clean(input.phone), size: clean(input.size),
    color: clean(input.color), qty: Number(input.qty ?? 0), designUrl: clean(input.designUrl),
    notes: [], quote: null, status: 'NEW', rejectReason: '', createdAt: new Date().toISOString()
  }
}

export const customRequests = collectionService('custom-requests', 'id', requestRecord)

customRequests.update = (id, input) => writeData(data => {
  const request = findRecord(data['custom-requests'], 'id', id)
  if (isRequestFinal(request.status)) throw new Error('This request is final.')
  const fields = {}
  const status = input.status
  if (status && status !== 'REJECTED' && status !== nextRequestStatus(request.status)) throw new Error('This request cannot move to that status.')
  const hasQuote = Object.hasOwn(input, 'quote')
  if ((status === 'QUOTED' || hasQuote) && (!numeric(hasQuote ? input.quote : request.quote) || Number(hasQuote ? input.quote : request.quote) <= 0)) {
    fields.quote = 'Enter a quote above zero.'
  }
  if (status === 'REJECTED' && !clean(input.rejectReason)) fields.reason = 'Enter a rejection reason.'
  if (Object.hasOwn(input, 'note') && !clean(input.note)) fields.note = 'Enter an internal note.'
  checkFields(fields)
  if (hasQuote) request.quote = Number(input.quote)
  if (input.note) request.notes.push({ text: clean(input.note), at: new Date().toISOString() })
  if (status) request.status = status
  if (status === 'REJECTED') request.rejectReason = clean(input.rejectReason)
  return request
})
