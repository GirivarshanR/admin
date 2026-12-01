import { createStore } from 'zustand/vanilla'
import { createJSONStorage, persist } from 'zustand/middleware'
import { createSeed } from '../services/seed.js'

export const databaseKey = 'dripp-admin-cms-v1'

const memory = new Map()
const storage = createJSONStorage(() => typeof window !== 'undefined' ? window.localStorage : {
  getItem: key => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, value),
  removeItem: key => memory.delete(key)
})

export const database = createStore(persist(set => ({
  data: createSeed(),
  commit: data => set({ data })
}), {
  name: databaseKey,
  version: 2,
  migrate: (saved, version) => {
    if (version !== 1 || !saved?.data) return { data: createSeed() }
    const data = saved.data
    for (const key of ['categories', 'collections', 'banners']) {
      data[key] = data[key].map(row => ({ imageFileName: '', ...row }))
    }
    data['inventory-log'] = data['inventory-log'].map((row, index) => ({
      id: 'adjustment-migrated-' + index, ...row
    }))
    return { data }
  },
  storage,
  partialize: state => ({ data: state.data })
}))

export function commitData(next) {
  const before = database.getState().data
  try {
    database.getState().commit(next)
  } catch {
    try {
      database.getState().commit(before)
    } catch {
      // Zustand restores the in-memory state before attempting persistence.
    }
    throw new Error('Could not save demo data in this browser. Check that local storage is available and try again.')
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === databaseKey && event.newValue) void database.persist?.rehydrate()
  })
}
