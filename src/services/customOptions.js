import { apiDelete, apiGet, apiPut, apiRequest } from './api.js'

const path = '/api/custom-options'

export const customOptions = {
  list: () => apiGet(path),
  save: (categorySlug, data) => apiPut(`${path}/${encodeURIComponent(categorySlug)}`, data),
  remove: (categorySlug) => apiDelete(`${path}/${encodeURIComponent(categorySlug)}`),
  uploadImage: (categorySlug, file, replace = false) => {
    const formData = new FormData()
    formData.append('file', file)
    return apiRequest(`${path}/${encodeURIComponent(categorySlug)}/image`, {
      method: replace ? 'PUT' : 'POST',
      body: formData,
    })
  },
  removeImage: (categorySlug) => apiDelete(`${path}/${encodeURIComponent(categorySlug)}/image`),
  uploadPreviewImage: (categorySlug, color, side, file, replace = false) => {
    const formData = new FormData()
    formData.append('file', file)
    return apiRequest(`${path}/${encodeURIComponent(categorySlug)}/preview/${encodeURIComponent(color)}/${side}`, {
      method: replace ? 'PUT' : 'POST',
      body: formData,
    })
  },
  removePreviewImage: (categorySlug, color, side) =>
    apiDelete(`${path}/${encodeURIComponent(categorySlug)}/preview/${encodeURIComponent(color)}/${side}`),
}
