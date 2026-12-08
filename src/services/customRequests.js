import { API_URL, apiGet } from './api.js'

const path = '/api/custom-requests'

export const customRequests = {
  list: () => apiGet(path),
  downloadUrl: (id) => API_URL + path + '/' + encodeURIComponent(id) + '/download',
}
