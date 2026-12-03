import { readData } from './database.js'
import { isOpenReturn } from './returns.js'
import { canCancel, isRequestFinal } from './workflows.js'
import { localDate } from '../utils/date.js'
import { isLow, SIZES } from '../utils/validate.js'
import { totalStock } from '../utils/variants.js'
import { operation } from './operations.js'

export async function getDashboard(day = localDate()) {
  if (typeof window !== 'undefined') {
    const [dashboard, openRequests] = await Promise.all([
      operation('dashboard', day),
      readData(data => data['custom-requests'].filter(request => !isRequestFinal(request.status)).length)
    ])
    return { ...dashboard, counts: { ...dashboard.counts, openRequests } }
  }
  return readData(data => {
    const today = data.orders.filter(order => localDate(order.placedAt) === day)
    return {
      day,
      counts: {
        todayOrders: today.length,
        todaySales: today.filter(order => order.status !== 'CANCELLED').reduce((sum, order) => sum + order.total, 0),
        pendingOrders: data.orders.filter(order => order.status === 'PLACED').length,
        toFulfil: data.orders.filter(order => canCancel(order.status)).length,
        cancelledOrders: data.orders.filter(order => order.status === 'CANCELLED').length,
        openRequests: data['custom-requests'].filter(request => !isRequestFinal(request.status)).length,
        outOfStockProducts: data.products.filter(product => product.status === 'published' && totalStock(product) === 0).length,
        openReturns: data.returns.filter(record => isOpenReturn(record.status)).length,
        refundsToRecord: data.returns.filter(record => record.status === 'RECEIVED').length
      },
      recent: [...data.orders].sort((a, b) => Date.parse(b.placedAt) - Date.parse(a.placedAt)).slice(0, 5),
      lowStock: data.products.flatMap(product => product.variants.flatMap(variant => SIZES
        .filter(size => isLow(variant.stock[size], data.settings.lowStockLimit))
        .map(size => ({
          id: product.id, name: product.name, variantId: variant.id, color: variant.color, size, units: variant.stock[size]
        }))))
        .sort((a, b) => a.units - b.units || a.name.localeCompare(b.name))
    }
  })
}
