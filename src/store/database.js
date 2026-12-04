import { createStore } from 'zustand/vanilla'
import { createJSONStorage, persist } from 'zustand/middleware'
import { createSeed } from '../services/seed.js'
import { migrateVariants } from '../utils/variants.js'
import { migrateCatalogueMedia } from '../utils/catalogueImages.js'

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
  version: 13,
  migrate: (saved, version) => {
    if (![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(version) || !saved?.data) return { data: createSeed() }
    const data = saved.data
    const requests = data['custom-requests'] ??= []
    const existingRequests = new Set(requests.map(request => request.id))
    requests.push(...createSeed()['custom-requests'].filter(request => ['CR7', 'CR8'].includes(request.id) && !existingRequests.has(request.id)))
    if (version === 12) return { data }
    data.returns ??= []
    delete data.banners
    if (data.content) {
      delete data.content.topBar
      delete data.content.menu
    }
    if (version >= 8) return { data: migrateCatalogueMedia(data) }
    const seedData = createSeed()
    if (version === 1) {
      for (const key of ['categories', 'collections']) {
        data[key] = data[key].map(row => ({ imageFileName: '', ...row }))
      }
      data['inventory-log'] = data['inventory-log'].map((row, index) => ({
        id: 'adjustment-migrated-' + index, ...row
      }))
    }
    data.designs ??= []
    const savedDesignIds = new Set(data.designs.map(design => design.id))
    data.designs.push(...seedData.designs.filter(design => !savedDesignIds.has(design.id)))
    if (version < 5) {
      const seedCategories = new Map(seedData.categories.map(category => [category.slug, category]))
      data.categories = data.categories.map(category => {
        const seed = seedCategories.get(category.slug)
        return { defaultPrice: seed?.defaultPrice ?? null, skuPrefix: seed?.skuPrefix ?? '', ...category }
      })
    }
    if (version < 6) {
      data.products = data.products.map(product => ({ ...product, designId: product.designId ?? null }))
    }
    return { data: migrateCatalogueMedia(migrateVariants(data)) }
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
