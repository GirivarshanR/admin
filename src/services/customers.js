import { apiGet, apiPatch, apiPost } from './api.js'

export const customers = {
  list: () => apiGet('/api/admin/customers?pageSize=500').then(result => result.items),
  get: id => apiGet(`/api/admin/customers/${id}`),
  setStatus: (id, status) => apiPatch(`/api/admin/customers/${id}/status`, { status }),
  revokeSessions: id => apiPost(`/api/admin/customers/${id}/revoke-sessions`)
}
