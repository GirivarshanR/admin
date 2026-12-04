import { customRequests, orders, updateOrderStatus } from './index.js'
import { readAdminDetail, requestOrderKey, writeAdminDetail } from './adminDetails.js'
import { readArtwork, saveArtwork } from './browserArtwork.js'
import { uploadOrderArtwork } from './operations.js'
import { checkFields, clean, SIZES, whole } from '../utils/validate.js'

const draftKey = id => 'request-order:' + id
const rupees = /^\d{1,9}(?:\.\d{1,2})?$/

export function readRequestOrderDraft(request) {
  const saved = readAdminDetail(draftKey(request.id))
  const quotePaise = Math.round(Number(request.quote) * 100)
  const unitPrice = quotePaise > 0 && request.qty > 0 && quotePaise % request.qty === 0
    ? String(quotePaise / request.qty / 100) : ''
  return {
    customer: request.name ?? '', phone: request.phone ?? '', productId: '', variantId: '',
    size: request.size ?? '', qty: String(request.qty ?? ''), price: unitPrice,
    fulfilment: request.fulfilment === 'pickup' ? 'pickup' : 'delivery', address: request.address ?? '',
    city: request.city ?? '', shipping: '0', ...saved?.details
  }
}

export async function findRequestOrder(id) {
  return (await orders.list()).find(order => order.requestKey === requestOrderKey(id)) ?? null
}

function validateOrder(details, catalogue, placement, images) {
  const product = catalogue.find(item => item.id === details.productId)
  const variant = product?.variants.find(item => item.id === details.variantId)
  const quantity = Number(details.qty)
  const delivery = details.fulfilment === 'delivery'
  const phone = clean(details.phone)
  const customer = clean(details.customer)
  const address = clean(details.address)
  const city = clean(details.city)
  const placementText = clean(placement)
  checkFields({
    ...((!customer || customer.length > 160) && { customer: 'Enter a customer name up to 160 characters.' }),
    ...((delivery || phone) && !/^[+\d][\d\s()-]{6,19}$/.test(phone) && { phone: 'Enter a valid phone number.' }),
    ...(!product && { 'items.0.productId': 'Choose a product.' }),
    ...(!variant && { 'items.0.variantId': 'Choose a colour.' }),
    ...(!SIZES.includes(details.size) && { 'items.0.size': 'Choose a size.' }),
    ...(!whole(details.qty) || quantity < 1 || quantity > 10000
      ? { 'items.0.qty': 'Enter a whole quantity from 1 to 10,000.' }
      : (variant && quantity > variant.stock[details.size] && { 'items.0.qty': 'Only ' + variant.stock[details.size] + ' units are available.' })),
    ...(!rupees.test(clean(details.price)) && { 'items.0.price': 'Enter a unit price with up to two decimal places.' }),
    ...(!['delivery', 'pickup'].includes(details.fulfilment) && { fulfilment: 'Choose Delivery or Pickup.' }),
    ...(delivery && (!address || address.length > 500) && { address: 'Enter a shipping address up to 500 characters.' }),
    ...(delivery && (!city || city.length > 100) && { city: 'Enter a city up to 100 characters.' }),
    ...(delivery && !rupees.test(clean(details.shipping) || '0') && { shipping: 'Enter a shipping amount with up to two decimal places.' }),
    ...(!placementText || placementText.length > 1989 ? { placement: 'Enter a placement of up to 1,989 characters.' } : {}),
    ...(!images[0]?.file && { artwork: 'Attach at least one customer image before completing the order.' })
  })
}

export async function completeRequestOrder({ request, details, catalogue, placement, images, quote, persistRequest, onCompleted, onOrder }) {
  const key = draftKey(request.id)
  async function complete() {
    let order = await findRequestOrder(request.id)
    if (!order) {
      validateOrder(details, catalogue, placement, images)
      const latest = await customRequests.get(request.id)
      if (!['PRINTING', 'COMPLETED'].includes(latest?.status)) throw new Error('This request is no longer ready to complete.')
      await persistRequest()
      const previous = readAdminDetail(key) ?? {}
      const file = images[0].file
      const signature = JSON.stringify([file.name, file.size, file.type, file.lastModified])
      const upload = previous.signature === signature && previous.upload?.id ? previous.upload : await uploadOrderArtwork(file)
      const placedAt = previous.placedAt ?? new Date().toISOString()
      writeAdminDetail(key, { details, signature, upload, placedAt })
      await saveArtwork(key, images.slice(1))

      const completed = latest.status === 'COMPLETED' ? latest
        : await customRequests.update(request.id, { status: 'COMPLETED', ...(quote !== undefined && { quote }) })
      onCompleted(completed)

      try {
        order = await orders.create({
          requestKey: requestOrderKey(request.id), placedAt, source: 'other', sourceDetail: 'Custom request',
          customer: clean(details.customer), phone: clean(details.phone), fulfilment: details.fulfilment,
          address: details.fulfilment === 'delivery' ? clean(details.address) : '', city: details.fulfilment === 'delivery' ? clean(details.city) : '',
          orderNote: 'Custom request ' + request.id, paymentStatus: 'unpaid', paymentMethod: '', discount: '0',
          shipping: details.fulfilment === 'delivery' ? clean(details.shipping) || '0' : '0',
          items: [{ kind: 'custom', productId: details.productId, variantId: details.variantId, size: details.size,
            qty: details.qty, price: clean(details.price), artworkId: upload.id, instructions: 'Placement: ' + clean(placement) }]
        })
      } catch (error) {
        if (error.fields?.['items.0.artwork']) writeAdminDetail(key, { details, placedAt })
        if (error.status !== 409) throw error
        order = await findRequestOrder(request.id)
        if (!order) throw error
      }
    }

    onOrder(order)
    if (order.status !== 'PLACED') return order
    const staged = readAdminDetail(key)
    if (staged?.upload?.id && staged.upload.id === order.items[0]?.custom?.artworkId) {
      const extraImages = await readArtwork(key)
      if (extraImages.length) await saveArtwork('order:' + order.orderId + ':0', extraImages)
    }
    return updateOrderStatus(order.orderId, 'PACKED')
  }

  return navigator.locks ? navigator.locks.request(key, complete) : complete()
}
