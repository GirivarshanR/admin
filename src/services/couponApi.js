import { apiDelete, apiGet, apiPost, apiPut } from './api.js'

const path = '/api/coupons'
export const couponApi = {
  list: () => apiGet(path),
  create: data => apiPost(path, data),
  update: (code, data) => apiPut(`${path}/${encodeURIComponent(code)}`, data),
  remove: code => apiDelete(`${path}/${encodeURIComponent(code)}`),
}
