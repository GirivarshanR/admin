import { apiGet, apiPost, apiUpload } from './api.js'

export const categoryContent = {
  list: () => apiGet('/api/categories'),
  save: category => apiPost('/api/categories', category),
  upload: file => apiUpload('/api/uploads', file)
}
