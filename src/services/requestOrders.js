import { customRequests, orders } from './index.js'
import { requestOrderKey } from './adminDetails.js'
import { customDraftProblems, getCustomDraft, requestDraftId, saveCustomDraft } from './customDrafts.js'
import { checkFields, clean, imageUrlAllowed, SIZES } from '../utils/validate.js'

const supportedImages = ['image/jpeg', 'image/png', 'image/webp']
const maxImageSize = 5 * 1024 * 1024

export function demoRequestArtwork(request) {
  return /^CR[1-5]$/.test(request.id) && request.designUrl === 'https://placehold.co/600x600/png?text=Design+' + request.id
    ? '/designs/' + request.id + '.png' : ''
}

export function requestArtwork(request) {
  const gallery = new Map()
  const images = Array.isArray(request.images) ? request.images : []
  for (const image of [...images, request.frontImageUrl, request.backImageUrl, demoRequestArtwork(request) ? '' : request.designUrl]) {
    const url = clean(image?.url ?? image)
    if (url && imageUrlAllowed(url) && !gallery.has(url)) {
      gallery.set(url, { url, name: clean(image?.name) || url.split(/[?#]/)[0].split('/').pop() || request.id + '-artwork' })
    }
  }
  return [...gallery.values()]
}

export async function findRequestOrder(id) {
  return (await orders.list()).find(order => order.requestKey === requestOrderKey(id)) ?? null
}

async function getCustomerFile(image) {
  const response = await fetch(image.url, { credentials: 'omit' }).catch(() => null)
  checkFields(response?.ok ? {} : { artwork: 'Unable to load customer artwork ' + image.name + '.' })
  const blob = await response.blob()
  checkFields(supportedImages.includes(blob.type) && blob.size > 0 && blob.size <= maxImageSize ? {}
    : { artwork: 'Customer artwork must be JPG, PNG, or WEBP and up to 5 MB.' })
  return { name: image.name, file: new File([blob], image.name, { type: blob.type }) }
}

export function customDraftFromRequest(request, supplement, groups, images) {
  const draft = {
    id: requestDraftId(request.id), requestId: request.id, customer: request.name, phone: request.phone,
    fulfilment: request.fulfilment || supplement.fulfilment || 'delivery', qty: request.qty, quote: request.quote,
    city: request.city || supplement.city, address: clean(request.address) || supplement.address,
    color: clean(request.color) || supplement.color, size: SIZES.includes(request.size) ? request.size : supplement.size,
    category: groups.some(group => group.slug === request.category) ? request.category : supplement.category,
    note: clean(request.placement) || supplement.note || supplement.placement, images
  }
  return draft
}

export async function completeRequestDraft(requestId, supplement, groups, staffImages, useStaffImages) {
  const id = requestDraftId(requestId)
  async function complete() {
    const request = await customRequests.get(requestId)
    if (!['PRINTING', 'COMPLETED'].includes(request?.status)) throw new Error('This request is no longer ready to complete.')
    let draft = await getCustomDraft(id)
    if (!draft) {
      const artwork = requestArtwork(request)
      const sources = useStaffImages || !artwork.length ? staffImages : artwork
      const candidate = customDraftFromRequest(request, supplement, groups, sources)
      checkFields(customDraftProblems(candidate, groups))
      const images = await Promise.all(sources.map(image => image.file ? image : getCustomerFile(image)))
      draft = await saveCustomDraft({ ...candidate, images }, groups)
    }
    if (request.status === 'PRINTING') await customRequests.update(request.id, { status: 'COMPLETED' })
    return draft
  }
  return navigator.locks ? navigator.locks.request(id, complete) : complete()
}
