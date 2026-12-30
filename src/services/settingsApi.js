import { apiGet, apiPut } from './api.js'

export const settingsApi = {
  get: () => apiGet('/api/settings'),
  update: data => apiPut('/api/settings', data),
}
