import { artworkTransaction } from './browserArtwork.js'
import { customRequests } from './index.js'
import { checkFields, clean, makeId, SIZES } from '../utils/validate.js'

const store = 'custom-order-drafts'
export const listCustomDrafts = () => artworkTransaction('readonly', entries => entries.getAll(), store)
export const getCustomDraft = id => artworkTransaction('readonly', entries => entries.get(id), store)
export const requestDraftId = id => 'draft-request-' + id
export const customOrderPath = id => '/orders/custom/' + encodeURIComponent(id)

export async function listCustomOrderRecords() {
  const [records, requests] = await Promise.all([listCustomDrafts(), customRequests.list()])
  const completed = new Set(requests.filter(request => request.status === 'COMPLETED').map(request => request.id))
  const drafts = []
  const completedOrders = []
  for (const record of records) {
    if (completed.has(record.requestId)) completedOrders.push(record)
    else drafts.push(record)
  }
  return { drafts, completedOrders }
}

export async function isCompletedCustomOrder(record) {
  return Boolean(record?.requestId && (await customRequests.get(record.requestId))?.status === 'COMPLETED')
}

export async function updateCompletedCustomOrder(id, update) {
  if (!await isCompletedCustomOrder(await getCustomDraft(id))) throw new Error('Custom order not found.')
  let failure
  let result
  try {
    await artworkTransaction('readwrite', entries => {
      const request = entries.get(id)
      request.onsuccess = () => {
        try {
          if (!request.result) throw new Error('Custom order not found.')
          result = update(request.result)
          entries.put(request.result, id)
        } catch (error) {
          failure = error
          entries.transaction.abort()
        }
      }
      return request
    }, store)
  } catch (error) {
    throw failure ?? error
  }
  return result
}

export function customDraftProblems(draft, categories) {
  return {
    ...(!clean(draft.address) && { address: 'Enter the customer address.' }),
    ...(!clean(draft.color) && { color: 'Enter the colour.' }),
    ...(!SIZES.includes(draft.size) && { size: 'Choose a size.' }),
    ...(!categories.some(category => category.slug === draft.category) && { category: 'Choose a category.' }),
    ...(!draft.images?.length && { artwork: 'Add at least one image.' }),
    ...(!clean(draft.note) && { note: 'Enter a print note.' })
  }
}

export async function saveCustomDraft(draft, categories) {
  if (draft.id && await isCompletedCustomOrder(await getCustomDraft(draft.id))) {
    throw new Error('This draft has already moved to Orders.')
  }
  checkFields(customDraftProblems(draft, categories))
  const saved = { ...draft, id: draft.id || makeId('draft'), address: clean(draft.address), color: clean(draft.color),
    note: clean(draft.note), updatedAt: new Date().toISOString() }
  await artworkTransaction('readwrite', entries => entries.put(saved, saved.id), store)
  return saved
}
