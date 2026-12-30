import * as catalogue from './catalog.js'
import * as workflows from './workflows.js'
import { content as localContent, settings as localSettings } from './marketing.js'
import { settingsApi } from './settingsApi.js'
import { coupons as localCoupons, couponStatus } from './marketing.js'
import { couponApi } from './couponApi.js'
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

export const categories = service('categories', catalogue.categories)
export const collections = service('collections', catalogue.collections)
export const sections = service('sections', catalogue.sections)
export const inventoryLog = service('inventoryLog', catalogue.inventoryLog, ['list'])
export const adjustStock = remote('adjustStock', catalogue.adjustStock)
export const adjustVariantStock = remote('adjustVariantStock', catalogue.adjustVariantStock)
export const reorder = remote('reorder', catalogue.reorder)
export const orders = service('orders', workflows.orders, ['list', 'get', 'create'])
export const cancelOrder = remote('cancelOrder', workflows.cancelOrder)
export const updateOrderStatus = remote('updateOrderStatus', workflows.updateOrderStatus)
export const recordOrderPayment = remoteMethod('recordOrderPayment')
export const recordSelfDelivery = remoteMethod('recordSelfDelivery')
export const addOrderNote = remoteMethod('addOrderNote')
export const setEstimatedDelivery = remoteMethod('setEstimatedDelivery')
export const settings = shared ? settingsApi : localSettings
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
export { canCancel, nextOrderStatus } from './workflows.js'
export const coupons = shared ? couponApi : localCoupons
export { couponStatus }
export { products } from './products.js'
export { heroBanners } from './heroBanners.js'
export { topBar } from './topBar.js'
export { menu } from './menu.js'
export { pages } from './pages.js'
export { faq } from './faq.js'
export { contactMessages } from './contactMessages.js'
export { customOptions } from './customOptions.js'
export { RETURN_STATUSES, isOpenReturn } from './returns.js'
export { resetDemoData, resetBrowserDemoData } from './database.js'
export { categoryContent } from './categoryContent.js'
export { ADJUSTMENT_REASONS, ORDER_FLOW } from './seed.js'
