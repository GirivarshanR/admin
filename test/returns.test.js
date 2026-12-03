import assert from 'node:assert/strict'
import test from 'node:test'
import { exportAll, inventoryLog, orders, products, resetDemoData, returns, updateOrderStatus } from '../src/services/index.js'
import { getDashboard } from '../src/services/dashboard.js'
import { createSeed } from '../src/services/seed.js'

test('demo returns cover every stage and link to delivered variants', () => {
  const data = createSeed()
  assert.deepEqual(data.returns.map(record => record.status).sort(), ['APPROVED', 'RECEIVED', 'REFUNDED', 'REJECTED', 'REQUESTED'])
  for (const record of data.returns) {
    const order = data.orders.find(row => row.orderId === record.orderId)
    assert.equal(order.status, 'DELIVERED')
    assert.equal(record.customer, order.customer)
    assert.ok(Date.parse(record.createdAt) >= Date.parse(order.timeline.at(-1).at))
    assert.equal(record.timeline.at(-1).status, record.status)
    assert.ok(record.timeline.every((entry, index) => !index || Date.parse(entry.at) >= Date.parse(record.timeline[index - 1].at)))
    for (const item of record.items) {
      assert.equal(item.variantId, order.items[item.lineIndex].variantId)
      assert.equal(item.color, order.items[item.lineIndex].color)
      assert.ok(item.qty <= order.items[item.lineIndex].qty)
      const stockEntry = data['inventory-log'].find(entry => entry.reason === 'Return ' + record.id && entry.variantId === item.variantId)
      assert.equal(Boolean(stockEntry), item.restocked)
      if (stockEntry) assert.equal(stockEntry.change, item.qty)
    }
    if (record.refund) assert.ok(record.refund.amountPaise <= record.maxRefundPaise)
  }
})

test('returns reserve delivered units and release rejected requests', async () => {
  await resetDemoData()
  assert.deepEqual((await returns.eligibleOrders()).map(order => order.orderId),
    ['ORD1002', 'ORD1006', 'ORD1007', 'ORD1009', 'ORD1010'])
  const input = { orderId: 'ORD1002', reason: 'Wrong fit', quantities: { 0: 1 } }
  await assert.rejects(returns.create({ ...input, orderId: 'ORD1001' }), /delivered orders/)
  await assert.rejects(returns.create({ ...input, quantities: { 0: 1.5 } }), /whole quantity/)
  await assert.rejects(returns.create({ ...input, quantities: { 0: 0 } }), /at least one item/)
  const results = await Promise.allSettled([returns.create(input), returns.create(input)])
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
  const first = results.find(result => result.status === 'fulfilled').value
  assert.equal(first.status, 'REQUESTED')
  assert.equal((await returns.options(input.orderId)).availableItems[0].availableQty, 0)
  await assert.rejects(returns.receive(first.id), /another stage/)
  await assert.rejects(returns.reject(first.id, ''), /rejection reason/)
  assert.equal((await returns.reject(first.id, 'Items were kept')).status, 'REJECTED')
  assert.equal((await returns.options(input.orderId)).availableItems[0].availableQty, 1)
  assert.equal((await returns.create(input)).status, 'REQUESTED')
  await assert.rejects(orders.remove(input.orderId), /return records/)
})

test('partial returns restock selected variants once and cap refunds at discounted merchandise paid', async () => {
  await resetDemoData()
  const initialCounts = (await getDashboard()).counts
  const orderId = 'RETURN-TEST'
  const product = await products.get('p5')
  const [black, white] = product.variants
  await orders.create({
    orderId, customer: 'Demo buyer',
    items: [
      { productId: product.id, variantId: black.id, size: 'M', qty: 2 },
      { productId: product.id, variantId: white.id, size: 'M', qty: 1 }
    ],
    subtotal: 2747, discount: 123.45, shipping: 79, total: 2702.55
  })
  await updateOrderStatus(orderId, 'PACKED')
  await updateOrderStatus(orderId, 'SHIPPED', { courier: 'Demo Courier', tracking: 'DEMO' })
  await updateOrderStatus(orderId, 'DELIVERED')

  const first = await returns.create({ orderId, reason: 'Fit', quantities: { 0: 1 } })
  const balance = await returns.create({ orderId, reason: 'Colour and fit', quantities: { 0: 1, 1: 1 } })
  assert.equal(first.maxRefundPaise + balance.maxRefundPaise, 262355)
  assert.equal(balance.items[1].sku, white.sku)
  assert.equal(balance.items[1].color, 'White')
  assert.ok(!(await returns.eligibleOrders()).some(order => order.orderId === orderId))

  await returns.approve(balance.id)
  await assert.rejects(returns.refund(balance.id, 1), /another stage/)
  await assert.rejects(returns.receive(balance.id, [99]), /items from this return/)
  const intakes = await Promise.allSettled([
    returns.receive(balance.id, [1]), returns.receive(balance.id, [1])
  ])
  assert.equal(intakes.filter(result => result.status === 'fulfilled').length, 1)
  const received = await returns.get(balance.id)
  assert.equal(received.status, 'RECEIVED')
  const receivedCounts = (await getDashboard()).counts
  assert.equal(receivedCounts.openReturns, initialCounts.openReturns + 2)
  assert.equal(receivedCounts.refundsToRecord, initialCounts.refundsToRecord + 1)
  assert.deepEqual(received.items.map(item => item.restocked), [false, true])
  const stock = (await products.get(product.id)).variants
  assert.equal(stock.find(row => row.id === white.id).stock.M, white.stock.M)
  assert.equal(stock.find(row => row.id === black.id).stock.M, black.stock.M - 2)
  const history = (await inventoryLog.list()).filter(record => record.reason === 'Return ' + balance.id)
  assert.deepEqual(history.map(record => [record.variantId, record.change]), [[white.id, 1]])

  await assert.rejects(returns.refund(balance.id, (balance.maxRefundPaise + 1) / 100), /refundable amount/)
  await assert.rejects(returns.refund(balance.id, '1.005'), /two decimal places/)
  const refunds = await Promise.allSettled([returns.refund(balance.id, '300.25'), returns.refund(balance.id, '300.25')])
  assert.equal(refunds.filter(result => result.status === 'fulfilled').length, 1)
  const saved = (await exportAll())['returns.json'].find(record => record.id === balance.id)
  assert.equal(saved.refund.amountPaise, 30025)
  const refundedCounts = (await getDashboard()).counts
  assert.equal(refundedCounts.openReturns, receivedCounts.openReturns - 1)
  assert.equal(refundedCounts.refundsToRecord, initialCounts.refundsToRecord)
  assert.equal(saved.refund.reference, 'DEMO-' + balance.id)
  assert.deepEqual(saved.timeline.map(entry => entry.status), ['REQUESTED', 'APPROVED', 'RECEIVED', 'REFUNDED'])
  assert.equal((await orders.get(orderId)).total, 2702.55)
  await resetDemoData()
  assert.deepEqual(await returns.list(), createSeed().returns)
})
