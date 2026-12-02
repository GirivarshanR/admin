import { apiGet, apiPost, apiUpload } from './api.js'

export const heroBanner = {
  list: () => apiGet('/api/hero-banners'),
  save: banner => apiPost('/api/hero-banners', banner),
  upload: file => apiUpload('/api/uploads', file)
}
