import { apiDelete, apiGet, apiPut } from './api.js'

const path = '/api/custom-options'

export const customOptions = {
  list: () => apiGet(path),
  save: (categorySlug, data) => apiPut(`${path}/${encodeURIComponent(categorySlug)}`, data),
  remove: (categorySlug) => apiDelete(`${path}/${encodeURIComponent(categorySlug)}`),
}
