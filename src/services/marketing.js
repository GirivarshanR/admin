import { collectionService, readData, writeData } from './database.js'
import { checkFields, clean, imageUrlAllowed, makeId, numeric, whole } from '../utils/validate.js'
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

function bannerRecord(input, id = input.id || makeId('banner')) {
  const title = clean(input.title)
  const placement = clean(input.placement).toLowerCase()
  const imageUrl = clean(input.imageUrl)
  const link = clean(input.link)
  const fields = {}
  if (!placement) fields.placement = 'Enter a placement.'
  if (!title) fields.title = 'Enter a title.'
  if (!imageUrlAllowed(imageUrl)) fields.imageUrl = 'Enter a valid image URL.'
  if (!imageUrlAllowed(link)) fields.link = 'Enter a valid page link.'
  checkFields(fields)
  return {
    id, placement, eyebrow: clean(input.eyebrow), title, text: clean(input.text), link, imageUrl,
    imageFileName: clean(input.imageFileName), active: Boolean(input.active)
  }
}

function checkPlacements(rows) {
  const active = rows.filter(row => row.active).map(row => row.placement)
  if (new Set(active).size !== active.length) checkFields({ placement: 'Only one banner can be active at each placement.' })
}

export const banners = collectionService('banners', 'id', (data, input, current) => {
  const row = bannerRecord(input, current?.id)
  checkPlacements([...data.banners.filter(item => item.id !== current?.id), row])
  return row
})
banners.replace = rows => writeData(data => {
  const next = rows.map(input => {
    try {
      return bannerRecord(input)
    } catch (error) {
      if (error.fields) error.fields = Object.fromEntries(Object.entries(error.fields).map(([key, value]) => [input.id + '.' + key, value]))
      throw error
    }
  })
  checkPlacements(next)
  data.banners = next
  return next
})

const emptyContent = () => ({ topBar: '', menu: [], pages: [], faq: [], categoryMedia: {}, collectionMedia: {} })
const emptySettings = () => ({ storeName: '', email: '', phone: '', address: '', lowStockLimit: 3 })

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

export const content = singleton('content', emptyContent, input => {
  const fields = {}
  const topBar = clean(input.topBar)
  const pages = input.pages.map(page => {
    if (!clean(page.title)) fields[page.slug + '.title'] = 'Enter a page title.'
    return { slug: page.slug, title: clean(page.title), body: String(page.body ?? '') }
  })
  const faq = input.faq.map(item => {
    if (!clean(item.question)) fields[item.id + '.question'] = 'Enter a question.'
    if (!clean(item.answer)) fields[item.id + '.answer'] = 'Enter an answer.'
    return { id: item.id, question: clean(item.question), answer: clean(item.answer) }
  })
  checkFields(fields)
  return {
    topBar,
    menu: input.menu.map(({ id, label, link, visible }) => ({ id, label: clean(label), link: clean(link), visible: Boolean(visible) })),
    pages, faq, categoryMedia: input.categoryMedia, collectionMedia: input.collectionMedia
  }
})

export const settings = singleton('settings', emptySettings, input => {
  const { storeName, email, phone, address } = Object.fromEntries(['storeName', 'email', 'phone', 'address'].map(key => [key, clean(input[key])]))
  const limit = Number(input.lowStockLimit)
  checkFields({
    ...(!storeName && { storeName: 'Enter the store name.' }),
    ...(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && { email: 'Enter a valid email address.' }),
    ...(!/^[+\d][\d\s()-]{6,19}$/.test(phone) && { phone: 'Enter a valid phone number.' }),
    ...(!address && { address: 'Enter the store address.' }),
    ...((!whole(input.lowStockLimit) || limit < 1 || limit > 50) && { lowStockLimit: 'Enter a whole number from 1 to 50.' })
  })
  return { storeName, email, phone, address, lowStockLimit: limit }
})
