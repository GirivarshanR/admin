import { apiDelete, apiGet, apiPost } from './api.js'

export const categoryContent = {
  list: () => apiGet('/api/categories'),
  save: category => apiPost('/api/categories', category),
  remove: idOrSlug => apiDelete(`/api/categories/${idOrSlug}`)
}
