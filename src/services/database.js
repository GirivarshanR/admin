import { commitData, database, databaseKey } from '../store/database.js'
import { createSeed } from './seed.js'

export const later = (duration = 300) => new Promise(resolve => setTimeout(resolve, duration))

let initialized = false

async function initialize() {
  if (initialized) return
  if (!database.persist) throw new Error('Local storage is unavailable. Enable it and try again.')
  await database.persist.rehydrate()
  const existing = typeof window === 'undefined' ? true : window.localStorage.getItem(databaseKey)
  if (!existing || !database.persist.hasHydrated()) commitData(database.getState().data)
  initialized = true
}

function locked(operation) {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(databaseKey, operation)
  }
  return operation()
}

export async function readData(select) {
  await later()
  return locked(async () => {
    await initialize()
    return structuredClone(select(database.getState().data))
  })
}

export async function writeData(mutate) {
  await later()
  return locked(async () => {
    await initialize()
    if (typeof window !== 'undefined' && navigator.locks) await database.persist.rehydrate()
    const draft = structuredClone(database.getState().data)
    const value = mutate(draft)
    commitData(draft)
    return structuredClone(value)
  })
}

export function findRecord(rows, key, id) {
  const row = rows.find(record => record[key] === id)
  if (!row) throw new Error('This record could not be found.')
  return row
}

export function collectionService(name, key, prepare, beforeRemove) {
  return {
    list: () => readData(data => data[name]),
    get: id => readData(data => data[name].find(row => row[key] === id) ?? null),
    create: input => writeData(data => {
      const row = prepare(data, input)
      if (!row[key] || data[name].some(record => record[key] === row[key])) {
        throw new Error('This record already exists or has an invalid identifier.')
      }
      data[name].push(row)
      return row
    }),
    update: (id, input) => writeData(data => {
      const current = findRecord(data[name], key, id)
      const next = prepare(data, { ...current, ...input }, current)
      Object.assign(current, next)
      return current
    }),
    remove: id => writeData(data => {
      const row = findRecord(data[name], key, id)
      beforeRemove?.(data, row)
      data[name] = data[name].filter(record => record !== row)
      return row
    })
  }
}

export const exportAll = () => readData(data => Object.fromEntries(
  Object.entries(data).map(([name, content]) => [name + '.json', content])
))

export const resetDemoData = () => writeData(data => Object.assign(data, createSeed()))

export const resetBrowserDemoData = () => writeData(data => {
  const seed = createSeed()
  data.banners = seed.banners
  data.coupons = seed.coupons
  data['custom-requests'] = seed['custom-requests']
  data.content = { ...data.content, pages: seed.content.pages, faq: seed.content.faq }
})
