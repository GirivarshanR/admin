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
  const packed = []
  for (const record of records) {
    if (completed.has(record.requestId)) packed.push(record)
    else drafts.push(record)
  }
  return { drafts, packed }
}

export async function isPackedCustomOrder(record) {
  return Boolean(record?.requestId && (await customRequests.get(record.requestId))?.status === 'COMPLETED')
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
  checkFields(customDraftProblems(draft, categories))
  const saved = { ...draft, id: draft.id || makeId('draft'), address: clean(draft.address), color: clean(draft.color),
    note: clean(draft.note), updatedAt: new Date().toISOString() }
  await artworkTransaction('readwrite', entries => entries.put(saved, saved.id), store)
  return saved
}
