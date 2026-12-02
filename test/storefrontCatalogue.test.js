import assert from 'node:assert/strict'
import test from 'node:test'
import { categories, collections, content, exportStorefrontCatalogue, reorder, saveCatalogueMedia } from '../src/services/index.js'
import { migrateCatalogueMedia } from '../src/utils/catalogueImages.js'

test('catalogue migration preserves old images and moves them out of the records', () => {
  const data = {
    categories: [
      { slug: 'hoodies', name: 'Hoodies', imageUrl: '/demo/categories/hoodies.webp', imageFileName: 'preview.png' },
      { slug: 'tees', name: 'Tees', imageUrl: 'https://example.com/old.png', status: 'inactive' }
    ],
    collections: [{ slug: 'prints', imageUrl: 'https://example.com/prints.webp', productIds: ['p5'] }],
    content: { topBar: 'Previous message', categoryMedia: { tees: { imageUrl: 'https://example.com/current.png' } } }
  }
  migrateCatalogueMedia(data)
  assert.deepEqual(data.categories, [
    { slug: 'hoodies', name: 'Hoodies', status: 'active' },
    { slug: 'tees', name: 'Tees', status: 'inactive' }
  ])
  assert.equal(data.collections[0].status, 'active')
  assert.deepEqual(data.collections[0].productIds, ['p5'])
  assert.equal(data.content.topBar, 'Previous message')
  assert.deepEqual(data.content.categoryMedia.hoodies, { imageUrl: '/images/categories/hoodies.webp', imageFileName: 'preview.png' })
  assert.equal(data.content.categoryMedia.tees.imageUrl, 'https://example.com/current.png')
  assert.equal(data.content.collectionMedia.prints.imageUrl, 'https://example.com/prints.webp')
})

test('catalogue status and content images are saved independently and export public fields', async () => {
  const hoodie = await categories.get('hoodies')
  const prints = await collections.get('print-edit')
  assert.ok(!Object.hasOwn(hoodie, 'imageUrl'))
  assert.ok(!Object.hasOwn(prints, 'imageUrl'))
  await categories.update(hoodie.slug, { status: 'inactive' })
  const media = await saveCatalogueMedia('categories', { hoodies: { imageUrl: '/demo/categories/regular.webp' } })
  assert.equal(media.hoodies.imageUrl, '/images/categories/regular.webp')
  await saveCatalogueMedia('collections', { 'print-edit': { imageUrl: '', imageFileName: 'preview.png' } })
  assert.deepEqual(await collections.get(prints.slug), prints)
  assert.equal((await categories.get(hoodie.slug)).status, 'inactive')
  const savedContent = await content.update({ topBar: 'A separate edit' })
  assert.equal(savedContent.categoryMedia.hoodies.imageUrl, '/images/categories/regular.webp')
  await assert.rejects(saveCatalogueMedia('categories', { hoodies: { imageUrl: 'http://example.com/image.png' } }),
    /HTTPS URL/)
  const reversed = (await categories.list()).reverse().map(row => row.slug)
  await reorder('categories', reversed)
  const published = await exportStorefrontCatalogue()
  assert.deepEqual(Object.keys(published), ['version', 'categories', 'collections'])
  assert.deepEqual(published.categories.map(row => row.slug), reversed)
  const hoodieDisplay = published.categories.find(row => row.slug === 'hoodies')
  assert.deepEqual(hoodieDisplay, { slug: 'hoodies', name: hoodie.name, order: reversed.indexOf('hoodies'),
    status: 'inactive', imageUrl: '/images/categories/regular.webp' })
  const printDisplay = published.collections.find(row => row.slug === 'print-edit')
  assert.equal(printDisplay.imageUrl, '')
  assert.ok(!Object.hasOwn(printDisplay, 'imageFileName'))
  assert.deepEqual(printDisplay.productIds, prints.productIds)
})

test('deleting a category or collection removes its saved storefront image', async () => {
  for (const [service, kind, key] of [
    [categories, 'categories', 'categoryMedia'], [collections, 'collections', 'collectionMedia']
  ]) {
    const row = await service.create({ slug: 'temporary', name: 'Temporary' })
    assert.equal(row.status, 'active')
    await saveCatalogueMedia(kind, { temporary: { imageUrl: 'https://example.com/image.png' } })
    await service.remove(row.slug)
    assert.ok(!Object.hasOwn((await content.get())[key], row.slug))
    await assert.rejects(saveCatalogueMedia(kind, { temporary: { imageUrl: 'https://example.com/image.png' } }), /removed/)
  }
})
