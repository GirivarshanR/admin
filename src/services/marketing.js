import { collectionService, readData, writeData } from './database.js'
import { checkFields, clean, numeric, whole } from '../utils/validate.js'
import { localDate, validDate } from '../utils/date.js'

function couponRecord(data, input, current) {
  const code = clean(input.code).toUpperCase()
  const { type, start, end } = input
  const fields = {}
  if (!/^[A-Z0-9]+$/.test(code)) fields.code = 'Use letters and numbers only.'
  else if (data.coupons.some(row => row.code === code && row.code !== current?.code)) fields.code = 'This code is already in use.'
  if (!['percent', 'flat'].includes(type)) fields.type = 'Choose a discount type.'
  if (type === 'percent' && (!numeric(input.percent) || Number(input.percent) < 1 || Number(input.percent) > 90)) fields.percent = 'Enter a percentage from 1 to 90.'
  if (type === 'flat' && (!numeric(input.amount) || Number(input.amount) <= 0)) fields.amount = 'Enter an amount above zero.'
  if (!numeric(input.minOrder) || Number(input.minOrder) < 0) fields.minOrder = 'Enter zero or a positive amount.'
  if (!validDate(start)) fields.start = 'Enter a start date.'
  if (!validDate(end)) fields.end = 'Enter an end date.'
  else if (validDate(start) && end < start) fields.end = 'End date cannot be before the start date.'
  if (!whole(input.limit) || Number(input.limit) < 1) fields.limit = 'Enter a whole usage limit above zero.'
  checkFields(fields)
  return {
    code, type, percent: type === 'percent' ? Number(input.percent) : null,
    amount: type === 'flat' ? Number(input.amount) : null, minOrder: Number(input.minOrder),
    start, end, limit: Number(input.limit), active: Boolean(input.active)
  }
}

export const coupons = collectionService('coupons', 'code', couponRecord)
export function couponStatus(coupon, today = localDate()) {
  if (!coupon.active) return 'Off'
  if (today < coupon.start) return 'Scheduled'
  if (today > coupon.end) return 'Expired'
  return 'Active'
}

const emptyContent = () => ({ categoryMedia: {}, collectionMedia: {} })
const emptySettings = () => ({ storeName: '', email: '', phone: '', address: '', lowStockLimit: 3, shippingFee: 79, freeShippingThreshold: 999 })

function singleton(name, empty, prepare) {
  const get = () => readData(data => data[name])
  const update = input => writeData(data => {
    data[name] = prepare({ ...data[name], ...input })
    return data[name]
  })
  return {
    list: get, get, update,
    create: input => writeData(data => {
      data[name] = prepare({ ...empty(), ...input })
      return data[name]
    }),
    remove: () => writeData(data => { data[name] = empty(); return data[name] })
  }
}

export const content = singleton('content', emptyContent, input => ({
  categoryMedia: input.categoryMedia, collectionMedia: input.collectionMedia
}))

export const settings = singleton('settings', emptySettings, input => {
  const { storeName, email, phone, address } = Object.fromEntries(['storeName', 'email', 'phone', 'address'].map(key => [key, clean(input[key])]))
  const limit = Number(input.lowStockLimit)
  const shippingFee = Number(input.shippingFee)
  const freeShippingThreshold = Number(input.freeShippingThreshold)
  checkFields({
    ...(!storeName && { storeName: 'Enter the store name.' }),
    ...(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && { email: 'Enter a valid email address.' }),
    ...(!/^[+\d][\d\s()-]{6,19}$/.test(phone) && { phone: 'Enter a valid phone number.' }),
    ...(!address && { address: 'Enter the store address.' }),
    ...((!whole(input.lowStockLimit) || limit < 1 || limit > 50) && { lowStockLimit: 'Enter a whole number from 1 to 50.' }),
    ...((!numeric(input.shippingFee) || shippingFee < 0) && { shippingFee: 'Enter a delivery charge of 0 or more.' }),
    ...((!numeric(input.freeShippingThreshold) || freeShippingThreshold < 0) && { freeShippingThreshold: 'Enter an order value of 0 or more.' })
  })
  return { storeName, email, phone, address, lowStockLimit: limit, shippingFee, freeShippingThreshold }
})
