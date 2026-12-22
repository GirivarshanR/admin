import { apiDelete, apiGet, apiPost, apiPut } from './api.js'
import { remoteMethod } from './operations.js'

const path = '/api/products'

export const products = {
  list: () => apiGet(path),
  get: id => apiGet(`${path}/${id}`),
  create: input => apiPost(path, input),
  update: (id, changes, options) => apiPut(`${path}/${id}`, { changes, options }),
  remove: id => apiDelete(`${path}/${id}`),
  // Bulk operations stay on the existing workspace command dispatcher —
  // out of scope for the REST migration, kept here so callers don't change.
  duplicate: remoteMethod('products.duplicate'),
  setStatus: (ids, status) => remoteMethod('products.setStatus')(ids, status)
}
