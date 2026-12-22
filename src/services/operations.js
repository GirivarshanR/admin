import { API_URL, apiGet, apiPost, apiRequest } from './api.js'

const root = '/api/admin/workspace'
export const operation = (command, ...args) => apiPost(root + '/command', { command, args })
export const remoteMethod = command => (...args) => operation(command, ...args)
export const workspaceStatus = () => apiGet(root + '/status')
export const importWorkspace = (data, confirm) => apiPost(root + '/import', { data, confirm })

export function uploadOrderArtwork(file) {
  const body = new FormData()
  body.append('file', file)
  return apiRequest(root + '/artwork', { method: 'POST', body })
}

export const orderArtworkUrl = (id, download = false) =>
  API_URL + root + '/artwork/' + encodeURIComponent(id) + (download ? '?download=1' : '')
