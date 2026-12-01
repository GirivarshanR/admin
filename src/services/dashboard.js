import { readData } from './database.js'
import { canCancel, isRequestFinal } from './workflows.js'
import { localDate } from '../utils/date.js'
import { isLow, SIZES } from '../utils/validate.js'

export function getDashboard(day = localDate()) {
  return readData(data => {
    const today = data.orders.filter(order => localDate(order.placedAt) === day)
    return {
      day,
      counts: {
        todayOrders: today.length,
        todaySales: today.filter(order => order.status !== 'CANCELLED').reduce((sum, order) => sum + order.total, 0),
        pendingOrders: data.orders.filter(order => order.status === 'PLACED').length,
        toFulfil: data.orders.filter(order => canCancel(order.status)).length,
        openRequests: data['custom-requests'].filter(request => !isRequestFinal(request.status)).length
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
