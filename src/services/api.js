import { FieldError } from '../utils/validate.js'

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
