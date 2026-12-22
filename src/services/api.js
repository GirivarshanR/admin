import { FieldError } from '../utils/validate.js'
import { cataloguePreviewUrl } from '../utils/catalogueImages.js'

export const API_URL = import.meta.env?.VITE_API_URL ?? 'http://localhost:4000'
const sessionEvents = new EventTarget()

export function onSessionInvalid(listener) {
  sessionEvents.addEventListener('invalid', listener)
  return () => sessionEvents.removeEventListener('invalid', listener)
}

async function parseResponse(response, path) {
  if (response.status === 204) return null
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    if (path !== '/api/admin/auth/me' && ['SIGN_IN_REQUIRED', 'PASSWORD_CHANGE_REQUIRED'].includes(body?.code)) {
      sessionEvents.dispatchEvent(new Event('invalid'))
    }
    const error = body?.fields
      ? new FieldError(body.fields)
      : new Error(body?.message || 'The request failed. Please try again.')
    throw Object.assign(error, { status: response.status, code: body?.code })
  }
  return body
}

export async function apiRequest(path, options = {}) {
  const response = await fetch(API_URL + path, {
    credentials: 'include',
    ...options,
    headers: { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers }
  })
  return parseResponse(response, path)
}

export const apiGet = path => apiRequest(path)
export const apiPost = (path, data) => apiRequest(path, { method: 'POST', body: JSON.stringify(data) })
export const apiPut = (path, data) => apiRequest(path, { method: 'PUT', body: JSON.stringify(data) })
export const apiPatch = (path, data) => apiRequest(path, { method: 'PATCH', body: JSON.stringify(data) })
export const apiDelete = path => apiRequest(path, { method: 'DELETE' })

export async function apiUpload(path, file) {
  const formData = new FormData()
  formData.append('file', file)
  const response = await fetch(API_URL + path, { method: 'POST', body: formData, credentials: 'include' })
  return parseResponse(response, path)
}

// Uploaded files are served by the backend, while seeded /images/... paths are
// storefront assets the admin mirrors under its own /demo/ folder for preview.
export function resolveAssetUrl(url) {
  if (!url) return url
  return (url.startsWith('/uploads/') || url.startsWith('/api/')) ? API_URL + url : cataloguePreviewUrl(url)
}

// A plain <a download> is ignored by the browser for a cross-origin resource
// (admin and API are different origins) unless the response itself sets
// Content-Disposition — only our own /uploads/<id> route supports that
// (?download=1), so only append it there; an external/typed URL is left as-is.
export function downloadableAssetUrl(url) {
  const resolved = resolveAssetUrl(url)
  return resolved && url?.startsWith('/uploads/') ? resolved + '?download=1' : resolved
}
