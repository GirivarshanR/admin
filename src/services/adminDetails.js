import { designs } from './index.js'

const prefix = 'dripp-admin-detail:'

export function readAdminDetail(key) {
  return JSON.parse(window.localStorage.getItem(prefix + key) ?? 'null')
}

export function writeAdminDetail(key, value) {
  try {
    window.localStorage.setItem(prefix + key, JSON.stringify(value))
  } catch {
    throw new Error('Could not save these details in this browser.')
  }
}

export async function loadDesignNumbers() {
  const records = await designs.list()
  const assign = () => {
    const numbers = readAdminDetail('design-numbers') ?? {}
    let next = Math.max(0, ...Object.values(numbers)) + 1
    const missing = records.filter(({ id }) => !Object.hasOwn(numbers, id))
    for (const { id } of missing) numbers[id] = next++
    if (missing.length) writeAdminDetail('design-numbers', numbers)
    return numbers
  }
  return navigator.locks ? navigator.locks.request(prefix + 'design-numbers', assign) : assign()
}

export const displayDesignId = (id, numbers) => numbers[id] ? String(numbers[id]).padStart(3, '0') : id

export function requestOrderKey(id) {
  return 'custom-request-' + id
}

export function orderRequestId(order) {
  return order.requestKey?.match(/^custom-request-(.+)$/)?.[1] ?? ''
}
