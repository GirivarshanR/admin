import * as catalogue from './catalog.js'
import * as workflows from './workflows.js'
import { content as localContent, settings as localSettings } from './marketing.js'
import { saveCatalogueMedia as localSaveMedia, exportStorefrontCatalogue as localCatalogueExport } from './storefrontCatalogue.js'
import { designs as localDesigns } from './designs.js'
import { returns as localReturns } from './returns.js'
import { exportAll as localExportAll } from './database.js'
import { operation, remoteMethod, workspaceStatus } from './operations.js'

const shared = typeof window !== 'undefined'
const remote = (name, local) => shared ? remoteMethod(name) : local
const service = (name, local, methods = Object.keys(local)) => shared
  ? Object.fromEntries(methods.map(method => [method, remoteMethod(name + '.' + method)]))
  : local

export const products = service('products', catalogue.products)
export const categories = service('categories', catalogue.categories)
export const collections = service('collections', catalogue.collections)
export const inventoryLog = service('inventoryLog', catalogue.inventoryLog, ['list'])
export const adjustStock = remote('adjustStock', catalogue.adjustStock)
export const adjustVariantStock = remote('adjustVariantStock', catalogue.adjustVariantStock)
export const reorder = remote('reorder', catalogue.reorder)
export const orders = service('orders', workflows.orders, ['list', 'get', 'create'])
export const cancelOrder = remote('cancelOrder', workflows.cancelOrder)
export const updateOrderStatus = remote('updateOrderStatus', workflows.updateOrderStatus)
export const recordOrderPayment = remoteMethod('recordOrderPayment')
export const settings = service('settings', localSettings, ['get', 'update'])
export const designs = service('designs', localDesigns)
export const returns = service('returns', localReturns)
export const exportStorefrontCatalogue = remote('exportStorefrontCatalogue', localCatalogueExport)
export const saveCatalogueMedia = remote('saveCatalogueMedia', localSaveMedia)

async function withSharedMedia(value) {
  return { ...value, ...await operation('catalogueMedia') }
}

export const content = shared ? {
  ...localContent,
  get: async () => withSharedMedia(await localContent.get()),
  update: async input => withSharedMedia(await localContent.update(input))
} : localContent

export async function exportAll() {
  const local = await localExportAll()
  if (!shared || !(await workspaceStatus()).ready) return local
  const { 'content.json': media, ...records } = await operation('snapshot')
  return { ...local, ...records, 'content.json': { ...local['content.json'], ...media } }
}

export { localExportAll as exportBrowserData }
export { customRequests, canCancel, nextOrderStatus, isRequestFinal, nextRequestStatus } from './workflows.js'
export { banners, coupons, couponStatus } from './marketing.js'
export { products, categories, collections, inventoryLog, adjustStock, adjustVariantStock, reorder } from './catalog.js'
export { orders, customRequests, canCancel, nextOrderStatus, nextRequestStatus, isRequestFinal, updateOrderStatus, cancelOrder } from './workflows.js'
export { content, coupons, settings, couponStatus } from './marketing.js'
export { heroBanners } from './heroBanners.js'
export { topBar } from './topBar.js'
export { menu } from './menu.js'
export { RETURN_STATUSES, isOpenReturn } from './returns.js'
export { resetDemoData, resetBrowserDemoData } from './database.js'
export { categoryContent } from './categoryContent.js'
export { exportStorefrontCatalogue, saveCatalogueMedia } from './storefrontCatalogue.js'
export { designs } from './designs.js'
export { returns, RETURN_STATUSES } from './returns.js'
export { exportAll, resetDemoData } from './database.js'
export { ADJUSTMENT_REASONS, ORDER_FLOW, REQUEST_FLOW } from './seed.js'
