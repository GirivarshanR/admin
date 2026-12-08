import { readAdminDetail } from '../../services/adminDetails.js'

export const sourceOptions = [
  { value: 'website', label: 'Website' }, { value: 'instagram', label: 'Instagram' }, { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'phone', label: 'Phone' }, { value: 'facebook', label: 'Facebook' },
  { value: 'inPerson', label: 'In person' }, { value: 'other', label: 'Other' }
]

export const paymentMethods = [
  { value: '', label: 'Choose a method' }, { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' }, { value: 'bankTransfer', label: 'Bank transfer' },
  { value: 'card', label: 'Card' }, { value: 'cod', label: 'Cash on delivery' },
  { value: 'online', label: 'Online payment' }, { value: 'other', label: 'Other' }
]

export const orderSource = order =>
  (order.source === 'other' && order.sourceDetail) ||
  sourceOptions.find(option => option.value === order.source)?.label || 'Not recorded'

export function orderStatusLabel(order, status = order.status) {
  if (order.fulfilment === 'pickup' && status === 'PACKED') return 'Ready for pickup'
  if (order.fulfilment === 'pickup' && status === 'DELIVERED') return 'Picked up'
  return status
}
export function adminOrderStatus(order) {
  if (order.local && order.deliveryMode === 'self') return order.status === 'SHIPPED' ? 'Out for delivery' : 'Self-delivered'
  const delivery = order.status === 'PACKED' && order.fulfilment !== 'pickup' && readAdminDetail('delivery:' + order.orderId)
  if (delivery?.deliveredAt) return 'Self-delivered'
  if (delivery?.outAt) return 'Out for delivery'
  return orderStatusLabel(order)
}
