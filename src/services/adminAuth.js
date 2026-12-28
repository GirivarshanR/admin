import { apiDelete, apiGet, apiPost, apiRequest } from './api.js'

const authPath = '/api/admin/auth'
const usersPath = '/api/admin/users'

export const adminAuth = {
  me: signal => apiRequest(authPath + '/me', { signal }),
  login: credentials => apiPost(authPath + '/login', credentials),
  logout: () => apiRequest(authPath + '/logout', { method: 'POST' }),
  changePassword: credentials => apiPost(authPath + '/password', credentials)
}

export const adminUsers = {
  list: () => apiGet(usersPath),
  create: input => apiPost(usersPath, input),
  update: (id, patch) => apiRequest(usersPath + '/' + id, { method: 'PATCH', body: JSON.stringify(patch) }),
  setActive: (id, active) => apiRequest(usersPath + '/' + id, { method: 'PATCH', body: JSON.stringify({ active }) }),
  resetPassword: id => apiRequest(usersPath + '/' + id + '/reset-password', { method: 'POST' }),
  transferOwner: (id, currentPassword) => apiPost(usersPath + '/' + id + '/transfer-owner', { currentPassword }),
  remove: id => apiDelete(usersPath + '/' + id)
}
