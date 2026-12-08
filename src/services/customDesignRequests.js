import { apiGet } from './api.js'

export const customDesignRequests = {
  list: () => apiGet('/api/custom-designs')
}
