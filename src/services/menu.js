import { apiGet, apiPost } from './api.js'

export const menu = {
  list: () => apiGet('/api/menu'),
  save: item => apiPost('/api/menu', item)
}
