import { collectionService, findRecord, writeData } from './database.js'
import { ADJUSTMENT_REASONS } from './seed.js'
import { checkFields, clean, imageUrlAllowed, makeId, numeric, SIZES, whole } from '../utils/validate.js'
import { slugify, uniqueValue } from '../utils/slug.js'
import { nextProductSku } from '../utils/sku.js'

function productRecord(data, input, current) {
  const name = clean(input.name)
  const slug = clean(input.slug)
  const category = clean(input.category)
  const designId = clean(input.designId) || null
  const group = data.categories.find(item => item.slug === category)
  const sku = clean(input.sku).toUpperCase() || (!current ? nextProductSku(group?.skuPrefix, data.products) : '')
  const images = (input.images ?? []).map(image => ({
    url: clean(typeof image === 'string' ? image : image.url),
    fileName: clean(image.fileName)
  })).filter(image => image.url || image.fileName)
  const fields = {}
  if (name.length < 3 || name.length > 80) fields.name = 'Enter a name from 3 to 80 characters.'
  if (!slug || slug !== slugify(slug)) fields.slug = 'Use lowercase letters, numbers, and hyphens.'
  else if (data.products.some(item => item.id !== current?.id && item.slug === slug)) fields.slug = 'This slug is already in use.'
  if (!sku) fields.sku = 'Enter a SKU.'
  else if (data.products.some(item => item.id !== current?.id && item.sku.toUpperCase() === sku)) fields.sku = 'This SKU is already in use.'
  if (!group) fields.category = 'Choose a category.'
  if (designId && !data.designs.some(item => item.id === designId)) fields.designId = 'Choose an existing print design.'
  if (!numeric(input.price) || Number(input.price) <= 0) fields.price = 'Price must be above zero.'
  if (!numeric(input.mrp) || Number(input.mrp) <= 0) fields.mrp = 'Enter an MRP above zero.'
  else if (!fields.price && Number(input.price) > Number(input.mrp)) fields.price = 'Price cannot exceed MRP.'
  for (const size of SIZES) {
    if (!whole(input.stock?.[size]) || Number(input.stock[size]) < 0) fields[size] = 'Enter a whole number of zero or more.'
  }
  if (images.length > 6 || images.some(image => !imageUrlAllowed(image.url))) fields.images = 'Use up to six images with valid URLs.'
  if (!['draft', 'published'].includes(input.status)) fields.status = 'Choose draft or published.'
  checkFields(fields)
  const now = new Date().toISOString()
  return {
    id: current?.id ?? makeId('p'), name, slug, sku, description: clean(input.description),
    category, designId, color: clean(input.color), price: Number(input.price), mrp: Number(input.mrp),
    stock: Object.fromEntries(SIZES.map(size => [size, Number(input.stock[size])])),
    tags: [...new Set((input.tags ?? []).map(clean).filter(Boolean))], images,
    imageUrl: images[0]?.url ?? '', status: input.status, createdAt: current?.createdAt ?? now, updatedAt: now
  }
}

export const products = collectionService('products', 'id', productRecord, (data, product) => {
  if (data.orders.some(order => order.items.some(item => item.productId === product.id))) {
    const error = new Error('This product is in an order. You can unpublish it instead.')
    error.code = 'PRODUCT_IN_ORDER'
    throw error
  }
  for (const collection of data.collections) collection.productIds = collection.productIds.filter(id => id !== product.id)
})

products.update = (id, changes, expectedStock = {}) => writeData(data => {
  const current = findRecord(data.products, 'id', id)
  const conflicts = Object.fromEntries(Object.entries(expectedStock)
    .filter(([size, units]) => current.stock[size] !== units)
    .map(([size]) => [size, 'This size changed to ' + current.stock[size] + ' units. Reopen the product and review its stock before saving.']))
  checkFields(conflicts)
  const next = productRecord(data, {
    ...current, ...changes, stock: { ...current.stock, ...changes.stock }
  }, current)
  Object.assign(current, next)
  return current
})

products.duplicate = id => writeData(data => {
  const original = findRecord(data.products, 'id', id)
  const copy = productRecord(data, {
    ...original,
    name: original.name.slice(0, 73).trimEnd() + ' (copy)',
    slug: uniqueValue(original.slug + '-copy', new Set(data.products.map(item => item.slug))),
    sku: uniqueValue(original.sku + '-COPY', new Set(data.products.map(item => item.sku.toUpperCase()))),
    status: 'draft'
  })
  data.products.push(copy)
  return copy
})

products.setStatus = (ids, status) => writeData(data => {
  if (!['draft', 'published'].includes(status)) throw new Error('Choose draft or published.')
  const now = new Date().toISOString()
  return [...new Set(ids)].map(id => {
    const item = findRecord(data.products, 'id', id)
    Object.assign(item, { status, updatedAt: now })
    return item
  })
})

function groupingRecord(type, data, input, current) {
  const name = clean(input.name)
  const slug = clean(input.slug)
  const imageUrl = clean(input.imageUrl)
  const fields = {}
  if (!name) fields.name = 'Enter a name.'
  if (!slug || slug !== slugify(slug)) fields.slug = 'Use lowercase letters, numbers, and hyphens.'
  else if (current && current.slug !== slug) fields.slug = 'The slug is locked after creation.'
  else if (data[type].some(item => item.slug !== current?.slug && item.slug === slug)) fields.slug = 'This slug is already in use.'
  if (!imageUrlAllowed(imageUrl)) fields.imageUrl = 'Enter a valid image URL.'
  const row = { slug, name, imageUrl, order: current?.order ?? Math.max(-1, ...data[type].map(item => item.order)) + 1, imageFileName: clean(input.imageFileName) }
  if (type === 'categories') {
    const defaultPrice = clean(input.defaultPrice)
    const skuPrefix = clean(input.skuPrefix).toUpperCase()
    if (defaultPrice && (!numeric(defaultPrice) || Number(defaultPrice) <= 0)) {
      fields.defaultPrice = 'Enter a default price above zero or leave it blank.'
    }
    if (skuPrefix && !/^[A-Z0-9]{1,12}$/.test(skuPrefix)) fields.skuPrefix = 'Use up to 12 letters or numbers.'
    else if (skuPrefix && data.categories.some(item => item.slug !== current?.slug && item.skuPrefix === skuPrefix)) {
      fields.skuPrefix = 'This SKU prefix is already in use.'
    }
    row.defaultPrice = defaultPrice ? Number(defaultPrice) : null
    row.skuPrefix = skuPrefix
  }
  if (type === 'collections') {
    row.description = clean(input.description)
    row.productIds = [...new Set(input.productIds ?? [])]
    if (row.productIds.some(id => !data.products.some(product => product.id === id))) fields.productIds = 'One of the selected products is no longer available.'
  }
  checkFields(fields)
  return row
}

export const categories = collectionService('categories', 'slug', (...args) => groupingRecord('categories', ...args), (data, category) => {
  if (data.products.some(product => product.category === category.slug)) throw new Error('Move the products to another category before deleting this category.')
})
export const collections = collectionService('collections', 'slug', (...args) => groupingRecord('collections', ...args))

export const reorder = (type, ids) => writeData(data => {
  if (!['categories', 'collections'].includes(type)) throw new Error('This list cannot be reordered here.')
  if (new Set(ids).size !== data[type].length || ids.length !== data[type].length) throw new Error('The list changed. Reload it and try reordering again.')
  data[type] = ids.map((id, order) => ({ ...findRecord(data[type], 'slug', id), order }))
  return data[type]
})

export const inventoryLog = collectionService('inventory-log', 'id', (_data, input, current) => {
  const fields = {}
  if (!SIZES.includes(input.size)) fields.size = 'Choose a size.'
  if (!whole(input.change) || Number(input.change) === 0) fields.change = 'Enter a nonzero whole adjustment.'
  if (!clean(input.reason)) fields.reason = 'Enter a reason.'
  checkFields(fields)
  return {
    id: current?.id ?? makeId('adjustment'), productId: clean(input.productId), size: input.size, change: Number(input.change),
    reason: clean(input.reason), at: clean(input.at) || new Date().toISOString()
  }
})

export function changeStock(data, productId, size, change, reason, at = new Date().toISOString()) {
  const product = findRecord(data.products, 'id', productId)
  const next = product.stock[size] + change
  if (!Number.isSafeInteger(next) || next < 0) checkFields({ quantity: 'This adjustment would leave an invalid stock level.' })
  product.stock[size] = next
  product.updatedAt = at
  data['inventory-log'].push({ id: makeId('adjustment'), productId, size, change, reason, at })
  return product
}

export const adjustStock = (productId, size, change, reason) => writeData(data => {
  const fields = {}
  if (!SIZES.includes(size)) fields.size = 'Choose a size.'
  if (!whole(change) || Number(change) === 0) fields.quantity = 'Enter a whole quantity above zero.'
  if (!ADJUSTMENT_REASONS.includes(reason)) fields.reason = 'Choose an adjustment reason.'
  checkFields(fields)
  return changeStock(data, productId, size, Number(change), reason)
})
