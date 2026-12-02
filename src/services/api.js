import { FieldError } from '../utils/validate.js'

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

export async function apiUpload(path, file) {
  const formData = new FormData()
  formData.append('file', file)
  const response = await fetch(API_URL + path, { method: 'POST', body: formData })
  return parseResponse(response)
}

export function resolveAssetUrl(url) {
  if (!url || /^(https?:)?\/\//i.test(url)) return url
  return API_URL + url
}
