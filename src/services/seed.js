import products from '../data/products.json' with { type: 'json' }
import categories from '../data/categories.json' with { type: 'json' }
import collections from '../data/collections.json' with { type: 'json' }
import designs from '../data/designs.json' with { type: 'json' }
import orders from '../data/orders.json' with { type: 'json' }
import returns from '../data/returns.json' with { type: 'json' }
import requests from '../data/custom-requests.json' with { type: 'json' }
import banners from '../data/banners.json' with { type: 'json' }
import coupons from '../data/coupons.json' with { type: 'json' }
import content from '../data/content.json' with { type: 'json' }
import inventoryLog from '../data/inventory-log.json' with { type: 'json' }
import settings from '../data/settings.json' with { type: 'json' }
import { migrateVariants } from '../utils/variants.js'

export const ORDER_FLOW = ['PLACED', 'PACKED', 'SHIPPED', 'DELIVERED']
export const REQUEST_FLOW = ['NEW', 'QUOTED', 'APPROVED', 'PRINTING', 'COMPLETED']
export const ADJUSTMENT_REASONS = ['Restock', 'Damaged', 'Correction', 'Other']

export function createSeed() {
  const now = new Date().toISOString()
  return migrateVariants(structuredClone({
    products: products.map(product => ({ ...product, createdAt: product.createdAt || now, updatedAt: product.updatedAt || now })),
    categories, collections, designs, returns,
    orders: orders.map(order => ({
      ...order,
      timeline: order.timeline?.length ? order.timeline
        : (order.status === 'CANCELLED' ? ['PLACED', 'CANCELLED'] : ORDER_FLOW.slice(0, ORDER_FLOW.indexOf(order.status) + 1))
        .map(status => ({ status, at: order.placedAt, detail: status === 'CANCELLED' ? order.cancelReason : status === 'SHIPPED' ? [order.courier, order.tracking].filter(Boolean).join(' · ') : '' }))
    })),
    'custom-requests': requests.map(request => ({ ...request, createdAt: request.createdAt || now })),
    banners, coupons, content, 'inventory-log': inventoryLog, settings
  }))
}
