import assert from 'node:assert/strict'
import test from 'node:test'
import {
  adjustStock, adjustVariantStock, banners, cancelOrder, categories, collections, content, couponStatus, coupons,
  customRequests, designs, exportAll, inventoryLog, orders, products, reorder, resetDemoData, settings, updateOrderStatus
} from '../src/services/index.js'
import { getDashboard } from '../src/services/dashboard.js'

test('catalogue validates identities and prices and protects referenced records', async () => {
  const [classic, oversized] = await Promise.all([products.get('p1'), products.get('p2')])
  await Promise.all([
    assert.rejects(products.update('p2', { sku: classic.sku.toLowerCase() }), { fields: { sku: 'This SKU is already in use.' } }),
    assert.rejects(products.update('p2', { slug: classic.slug }), { fields: { slug: 'This slug is already in use.' } }),
    assert.rejects(products.update('p2', { price: oversized.mrp + 1 }), { fields: { price: 'Price cannot exceed MRP.' } }),
    assert.rejects(products.remove('p1'), { code: 'PRODUCT_IN_ORDER' }),
    assert.rejects(categories.remove('regular-fit'), /another category/)
  ])
  const copy = await products.duplicate('p1')
  assert.equal(copy.status, 'draft')
  for (const field of ['id', 'slug', 'sku']) assert.notEqual(copy[field], classic[field])
  await products.setStatus([copy.id], 'published')
  assert.equal((await products.get(copy.id)).status, 'published')

  const collection = await collections.get('everyday-basics')
  await collections.update(collection.slug, { productIds: [copy.id, ...collection.productIds] })
  await products.remove(copy.id)
  assert.deepEqual((await collections.get(collection.slug)).productIds, collection.productIds)

  const rows = await categories.list()
  const ids = rows.map(row => row.slug).reverse()
  assert.deepEqual((await reorder('categories', ids)).map(row => row.slug), ids)
  await assert.rejects(categories.update(ids[0], { slug: 'replacement' }), /locked/)
})

test('inventory rejects invalid adjustments and preserves changes when an editor is stale', async () => {
  const before = await products.get('p1')
  const variant = before.variants[0]
  const stock = product => product.variants[0].stock
  await Promise.all([
    assert.rejects(adjustStock('p1', variant.id, 'S', -variant.stock.S - 1, 'Correction'), /invalid stock/),
    assert.rejects(adjustStock('p1', variant.id, 'S', 1.5, 'Restock'), /whole quantity/)
  ])
  const adjusted = await adjustStock('p1', variant.id, 'S', 2, 'Restock')
  assert.equal(stock(adjusted).S, variant.stock.S + 2)
  const edited = await products.update('p1', { description: 'Updated description' })
  assert.equal(stock(edited).S, stock(adjusted).S)
  await assert.rejects(products.update('p1', { variants: [{ id: variant.id, stock: { S: 3 } }] },
    { expectedStock: { [variant.id]: { S: variant.stock.S } } }), /Stock changed/)
  const beside = await products.update('p1', { variants: [{ id: variant.id, stock: { M: 3 } }] },
    { expectedStock: { [variant.id]: { M: variant.stock.M } } })
  assert.equal(stock(beside).S, stock(adjusted).S)
  assert.equal((await inventoryLog.list()).at(-1).reason, 'Restock')
})

test('inventory saves multiple sizes together and protects concurrent stock changes', async () => {
  const product = await products.get('p5')
  const [black, white] = product.variants
  const { stock } = white
  const update = changes => adjustVariantStock(product.id, white.id, changes, 'Correction')
  const edited = (size, quantity) => ({ expected: stock[size], quantity })

  await adjustStock(product.id, white.id, 'XL', 1, 'Restock')
  const saved = await update({ S: edited('S', 0), M: edited('M', stock.M + 3) })
  assert.deepEqual(saved.variants[0].stock, black.stock)
  assert.deepEqual(saved.variants[1].stock, { ...stock, S: 0, M: stock.M + 3, XL: stock.XL + 1 })
  const entries = (await inventoryLog.list()).slice(-2)
  assert.deepEqual(entries.map(entry => [entry.variantId, entry.size, entry.change, entry.reason]), [
    [white.id, 'S', -stock.S, 'Correction'], [white.id, 'M', 3, 'Correction']
  ])
  assert.equal(entries[0].at, entries[1].at)

  await assert.rejects(update({ M: edited('M', stock.M + 1), L: edited('L', stock.L + 1) }), {
    fields: { M: 'Stock changed. Close and reopen the adjustment to see the latest count.' }
  })
  await assert.rejects(update({ L: edited('L', -1), XL: { expected: stock.XL + 1, quantity: 1.5 } }), {
    fields: { L: 'Enter a whole number of zero or more.', XL: 'Enter a whole number of zero or more.' }
  })
  await assert.rejects(update({ L: edited('L', stock.L) }), /Change at least one stock count/)
  assert.deepEqual((await products.get(product.id)).variants[1].stock, saved.variants[1].stock)
  assert.deepEqual((await inventoryLog.list()).slice(-2), entries)
})

test('category starting prices are validated and can be changed or cleared', async () => {
  assert.equal((await categories.get('oversized')).defaultPrice, 699)
  await assert.rejects(categories.update('oversized', { defaultPrice: 0 }), /default price above zero/)
  await categories.update('oversized', { defaultPrice: '749.50' })
  assert.equal((await categories.get('oversized')).defaultPrice, 749.5)
  await categories.update('oversized', { defaultPrice: '' })
  assert.equal((await categories.get('oversized')).defaultPrice, null)
})

test('new product MRP defaults to its price and accepts an override', async () => {
  const template = await products.get('p1')
  const create = (suffix, mrp) => products.create({
    ...template, name: 'MRP test ' + suffix, slug: 'mrp-test-' + suffix.toLowerCase(), sku: 'MRP-' + suffix,
    price: 500, mrp, variants: template.variants.map(variant => ({ ...variant, id: '', sku: '' }))
  })
  const automatic = await create('AUTO', '')
  assert.equal(automatic.mrp, 500)
  const manual = await create('MANUAL', 750)
  assert.equal(manual.mrp, 750)
  await assert.rejects(create('INVALID', 499), /Price cannot exceed MRP/)
  const edited = await products.update(manual.id, { price: 600 })
  assert.equal(edited.mrp, 750)
})

test('category SKU prefixes generate unique SKUs and preserve manual SKUs', async () => {
  await assert.rejects(categories.update('oversized', { skuPrefix: ' reg ' }), /already in use/)
  await assert.rejects(categories.update('oversized', { skuPrefix: 'OVS-NEW' }), /letters or numbers/)
  const category = await categories.update('oversized', { skuPrefix: ' tee ' })
  assert.equal(category.skuPrefix, 'TEE')
  const template = await products.get('p2')
  const create = (number, sku = '') => products.create({
    ...template, name: 'SKU test ' + number, slug: 'sku-test-' + number, sku,
    variants: template.variants.map(variant => ({ ...variant, id: '', sku: '' }))
  })
  assert.equal((await create(1, 'tee-009')).sku, 'TEE-009')
  const results = await Promise.all([create(2), create(3)])
  assert.deepEqual(results.map(product => product.sku).sort(), ['TEE-010', 'TEE-011'])
  assert.equal((await products.get(template.id)).sku, template.sku)
  await categories.update('oversized', { skuPrefix: '' })
  await assert.rejects(create(4), /Enter a SKU/)
})

test('order transitions are sequential, and concurrent cancellation restores each size once', async () => {
  await resetDemoData()
  const initialCounts = (await getDashboard()).counts
  assert.equal(initialCounts.pendingOrders, 1)
  assert.equal(initialCounts.toFulfil, 2)
  assert.equal(initialCounts.cancelledOrders, 1)
  const packed = await orders.get('ORD1005')
  assert.deepEqual(packed.timeline.map(entry => entry.status), ['PLACED', 'PACKED'])
  await assert.rejects(updateOrderStatus(packed.orderId, 'DELIVERED'), /cannot move/)
  await assert.rejects(updateOrderStatus(packed.orderId, 'SHIPPED', { courier: 'Demo Courier' }), /tracking number/)
  await assert.rejects(cancelOrder(packed.orderId, ' '), /reason/)
  const outcomes = await Promise.allSettled([
    cancelOrder(packed.orderId, 'First attempt'),
    cancelOrder(packed.orderId, 'Second attempt')
  ])
  assert.equal(outcomes.filter(outcome => outcome.status === 'fulfilled').length, 1)
  const [hoodie, tee, cancelled, history] = await Promise.all([
    products.get('p12'), products.get('p8'), orders.get(packed.orderId), inventoryLog.list()
  ])
  assert.equal(hoodie.variants[0].stock.M, 5)
  assert.equal(tee.variants[0].stock.L, 5)
  assert.equal(cancelled.status, 'CANCELLED')
  assert.equal(cancelled.timeline.at(-1).status, 'CANCELLED')
  assert.equal(cancelled.total, packed.total)
  assert.equal(history.filter(row => row.reason.startsWith('Cancelled ORD1005')).length, 2)
  assert.equal(new Set(history.map(row => row.id)).size, history.length)
  await assert.rejects(updateOrderStatus(packed.orderId, 'SHIPPED', { courier: 'Courier', tracking: 'ABC' }), /cannot move/)

  await updateOrderStatus('ORD1003', 'PACKED')
  const packedCounts = (await getDashboard()).counts
  assert.equal(packedCounts.pendingOrders, 0)
  assert.equal(packedCounts.toFulfil, 1)
  assert.equal(packedCounts.cancelledOrders, initialCounts.cancelledOrders + 1)
  const shipped = await updateOrderStatus('ORD1003', 'SHIPPED', { courier: 'Courier', tracking: 'ABC' })
  assert.equal(shipped.timeline.at(-1).detail, 'Courier · ABC')
  assert.equal((await updateOrderStatus('ORD1003', 'DELIVERED')).status, 'DELIVERED')
})

test('custom request transitions validate quote and rejection inputs', async () => {
  await assert.rejects(customRequests.update('CR1', { status: 'APPROVED' }), /cannot move/)
  await assert.rejects(customRequests.update('CR1', { status: 'QUOTED' }), /quote/)
  await assert.rejects(customRequests.update('CR1', { status: 'REJECTED' }), /reason/)
  const quoted = await customRequests.update('CR1', { status: 'QUOTED', quote: 1000, note: 'Awaiting approval' })
  assert.equal(quoted.quote, 1000)
  assert.equal(quoted.notes[0].text, 'Awaiting approval')
  await customRequests.update('CR1', { status: 'REJECTED', rejectReason: 'Sample reason' })
  await assert.rejects(customRequests.update('CR1', { note: 'Late update' }), /final/)
})

test('marketing, dashboard, and settings follow seed and validation rules', async () => {
  const sample = await coupons.get('FLAT100')
  assert.equal(couponStatus(sample, '2026-11-30'), 'Scheduled')
  assert.equal(couponStatus(sample, sample.start), 'Active')
  assert.equal(couponStatus(sample, sample.end), 'Active')
  assert.equal(couponStatus(sample, '2026-12-16'), 'Expired')
  assert.equal(couponStatus({ ...sample, active: false }, sample.start), 'Off')
  await Promise.all([
    assert.rejects(coupons.create({ ...sample, code: 'flat100' }), /already in use/),
    assert.rejects(coupons.update(sample.code, { end: '2026-11-01' }), /before the start/),
    assert.rejects(settings.update({ lowStockLimit: 51 }), /from 1 to 50/)
  ])
  const [first, second] = await banners.list()
  await assert.rejects(banners.replace([first, { ...second, placement: first.placement }]), /one banner/)
  const before = await content.get()
  const saved = await content.update({ topBar: 'New storefront message' })
  assert.deepEqual(saved.pages, before.pages)

  const day = await getDashboard('2026-11-12')
  assert.equal(day.counts.todayOrders, 1)
  assert.equal(day.counts.todaySales, 0)
  const currentDemoDay = await getDashboard('2026-12-02')
  assert.equal(currentDemoDay.counts.todayOrders, 1)
  assert.equal(currentDemoDay.counts.todaySales, 528)
  assert.equal((await getDashboard('2000-01-01')).counts.todayOrders, 0)
  assert.ok(day.lowStock.every(row => row.units >= 1 && row.units <= 3))
  await settings.update({ lowStockLimit: 20 })
  const exported = JSON.parse(JSON.stringify(await exportAll()))
  assert.equal(Object.keys(exported).length, 12)
  assert.equal(exported['settings.json'].lowStockLimit, 20)
  await resetDemoData()
  const attention = (await getDashboard()).counts
  assert.equal(attention.outOfStockProducts, 1)
  assert.equal(attention.openReturns, 3)
  assert.equal(attention.refundsToRecord, 1)
  assert.equal((await settings.get()).lowStockLimit, 3)
  assert.equal((await orders.get('ORD1005')).status, 'PACKED')
  assert.equal((await products.get('p12')).variants[0].stock.M, 4)
})

test('designs require an image, export with demo data, and reset to the sample designs', async () => {
  const demoDesigns = await designs.list()
  assert.equal(demoDesigns.length, 4)
  await Promise.all([
    assert.rejects(designs.create({ name: ' ' }), /design name/),
    assert.rejects(designs.create({ name: 'Missing artwork' }), /image URL or choose/),
    assert.rejects(designs.create({ name: 'Invalid URL', imageUrl: 'blob:temporary' }), /valid image URL/)
  ])
  const [linked, uploaded] = await Promise.all([
    designs.create({ name: ' Wing print ', imageUrl: '/designs/CR1.png' }),
    designs.create({ name: 'File preview', imageFileName: 'artwork.png' })
  ])
  assert.equal(linked.name, 'Wing print')
  assert.equal(uploaded.imageUrl, '')
  assert.equal(uploaded.imageFileName, 'artwork.png')
  const exportedDesigns = (await exportAll())['designs.json']
  assert.equal(exportedDesigns.length, demoDesigns.length + 2)
  assert.deepEqual(exportedDesigns.find(row => row.id === linked.id), linked)
  assert.deepEqual(exportedDesigns.find(row => row.id === uploaded.id), uploaded)
  await resetDemoData()
  assert.deepEqual(await designs.list(), demoDesigns)
})

test('one print design can be shared by products without duplicating the artwork', async () => {
  const design = await designs.create({ name: 'Wing artwork', imageUrl: '/designs/CR1.png' })
  const legacy = await products.get('p1')
  assert.equal(legacy.designId, null)
  const created = await products.create({
    ...legacy, name: 'Wing print tee', slug: 'wing-print-tee', sku: 'PRINT-001', designId: design.id,
    variants: legacy.variants.map(variant => ({ ...variant, id: '', sku: '' }))
  })
  await products.update(legacy.id, { designId: design.id })
  assert.equal(created.designId, design.id)
  await assert.rejects(products.update(created.id, { designId: 'missing' }),
    { fields: { designId: 'Choose an existing print design.' } })
  await assert.rejects(designs.remove(design.id), /linked products/)
  const copy = await products.duplicate(created.id)
  assert.equal(copy.designId, design.id)

  await products.update(legacy.id, { designId: null })
  const exported = await exportAll()
  assert.equal(exported['products.json'].find(row => row.id === legacy.id).designId, null)
  assert.equal(exported['products.json'].find(row => row.id === created.id).designId, design.id)
  assert.deepEqual(exported['designs.json'].find(row => row.id === design.id), design)
  await products.remove(created.id)
  await assert.rejects(designs.remove(design.id), /linked products/)
  await products.remove(copy.id)
  await designs.remove(design.id)
  await resetDemoData()
  const shared = (await products.list()).filter(row => row.designId === 'demo-wing-print')
  assert.deepEqual(shared.map(row => row.id), ['p5', 'p28'])
  assert.equal((await products.get(legacy.id)).designId, null)
})

test('colour pricing, stock, orders, and SKU generation use the selected variant', async () => {
  const product = await products.get('p5')
  const [black, white] = product.variants
  assert.equal(black.sku, 'DS-P5')
  assert.equal(white.priceOverride, 949)
  assert.equal((await orders.get('ORD1002')).items[0].variantId, black.id)
  assert.equal((await inventoryLog.list())[0].variantId, 'p3-default')
  await assert.rejects(products.update(product.id, { variants: [{ id: white.id, color: 'black' }] }), /already on the product/)
  await assert.rejects(products.update(product.id, { variants: [{ id: white.id, sku: 'ds-p1' }] }), /SKU is already in use/)
  await assert.rejects(products.update(product.id, { mrp: 925 }), /colour’s price cannot exceed/)
  await assert.rejects(products.update(product.id, {}, { removedVariantIds: [black.id] }), /used in an order/)
  await assert.rejects(orders.create({ items: [{ productId: product.id, size: 'L', qty: 1 }] }), /valid colour/)
  const ordering = {
    orderId: 'ORD-WHITE', items: [{ productId: product.id, variantId: white.id, size: 'L', qty: 1 }],
    subtotal: 949, total: 949
  }
  const order = await orders.create(ordering)
  assert.deepEqual(order.items[0], { ...ordering.items[0], color: 'White', sku: white.sku, price: 949 })
  let variants = (await products.get(product.id)).variants
  assert.equal(variants[0].stock.L, black.stock.L)
  assert.equal(variants[1].stock.L, white.stock.L - 1)
  await cancelOrder(order.orderId, 'Test colour restoration')
  await assert.rejects(cancelOrder(order.orderId, 'Already cancelled'), /Only placed or packed/)
  variants = (await products.get(product.id)).variants
  assert.equal(variants[0].stock.L, black.stock.L)
  assert.equal(variants[1].stock.L, white.stock.L)
  const history = (await inventoryLog.list()).at(-1)
  assert.equal(history.variantId, white.id)
  assert.equal(history.color, white.color)
  const copy = await products.duplicate(product.id)
  assert.deepEqual(copy.variants.map(value => value.sku), [copy.sku, copy.sku + '-WHITE'])
  assert.deepEqual(copy.variants.map(value => value.stock), product.variants.map(value => value.stock))
  assert.equal(copy.designId, product.designId)
  const exported = (await exportAll())['products.json'].find(row => row.id === product.id)
  assert.equal(exported.variants[1].sku, white.sku)
})
