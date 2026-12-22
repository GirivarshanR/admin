export const sourceOptions = [
  { value: 'website', label: 'Website' }, { value: 'instagram', label: 'Instagram' }, { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'phone', label: 'Phone' }, { value: 'facebook', label: 'Facebook' },
  { value: 'inPerson', label: 'In person' }, { value: 'customRequest', label: 'Custom request' }, { value: 'other', label: 'Other' }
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
  if (order.deliveryMode === 'self' && order.status === 'SHIPPED') return 'Out for delivery'
  if (order.deliveryMode === 'self' && order.status === 'DELIVERED') return 'Self-delivered'
  return orderStatusLabel(order)
}

const orderTones = {
  PLACED: 'warning', PACKED: 'info', SHIPPED: 'info', 'Out for delivery': 'info',
  DELIVERED: 'success', 'Self-delivered': 'success', 'Ready for pickup': 'info', 'Picked up': 'success',
  CANCELLED: 'danger'
}
export const orderStatusTone = order => orderTones[adminOrderStatus(order)] ?? 'neutral'
export const paymentStatusTone = status => status === 'paid' ? 'success' : status === 'unpaid' ? 'warning' : 'neutral'
