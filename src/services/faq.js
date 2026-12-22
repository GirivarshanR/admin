import { apiGet, apiPut } from './api.js'

export const faq = {
  list: () => apiGet('/api/faq'),
  replace: rows => apiPut('/api/faq', rows)
}
