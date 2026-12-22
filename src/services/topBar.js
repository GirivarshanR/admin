import { apiGet, apiPost } from './api.js'

export const topBar = {
  list: () => apiGet('/api/topbar'),
  save: message => apiPost('/api/topbar', message)
}
