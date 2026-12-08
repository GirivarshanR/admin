import { apiGet, apiPut } from './api.js'

export const pages = {
  get: () => apiGet('/api/pages'),
  update: rows => apiPut('/api/pages', rows)
}
