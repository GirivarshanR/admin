import { apiDelete, apiGet, apiPost, apiPut } from './api.js'

const path = '/api/hero-banners'

export const heroBanners = {
  list: () => apiGet(path),
  save: ({ _id, ...banner }) => _id ? apiPut(`${path}/${_id}`, banner) : apiPost(path, banner),
  remove: id => apiDelete(`${path}/${id}`)
}
