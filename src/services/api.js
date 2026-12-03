import { FieldError } from '../utils/validate.js'
import { cataloguePreviewUrl } from '../utils/catalogueImages.js'

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

async function parseResponse(response) {
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    if (body?.fields) throw new FieldError(body.fields)
    throw new Error(body?.message || 'The request failed. Please try again.')
  }
  return body
}

export async function apiRequest(path, options = {}) {
  const response = await fetch(API_URL + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  })
  return parseResponse(response)
}

export const apiGet = path => apiRequest(path)
export const apiPost = (path, data) => apiRequest(path, { method: 'POST', body: JSON.stringify(data) })
export const apiPut = (path, data) => apiRequest(path, { method: 'PUT', body: JSON.stringify(data) })
export const apiDelete = path => apiRequest(path, { method: 'DELETE' })

export async function apiUpload(path, file) {
  const formData = new FormData()
  formData.append('file', file)
  const response = await fetch(API_URL + path, { method: 'POST', body: formData })
  return parseResponse(response)
}

// Uploaded files are served by the backend, while seeded /images/... paths are
// storefront assets the admin mirrors under its own /demo/ folder for preview.
export function resolveAssetUrl(url) {
  if (!url) return url
  return url.startsWith('/uploads/') ? API_URL + url : cataloguePreviewUrl(url)
}
