import { apiGet } from './api.js'

export const contactMessages = {
  list: () => apiGet('/api/contact')
}
