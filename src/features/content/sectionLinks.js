const supportedPath = /^\/(?:shop|collections)\/?(?:[?#]|$)/

export function supportsSectionProducts(link) {
  return supportedPath.test(link)
}

export function readSectionLink(link) {
  if (!link || !supportsSectionProducts(link)) return { link, productIds: [] }
  const url = new URL(link, 'https://storefront.invalid')
  if (!url.searchParams.has('products')) return { link, productIds: [] }

  const productIds = [...new Set(url.searchParams.get('products').split(',').map(id => id.trim()).filter(Boolean))]
  url.searchParams.delete('products')
  return { link: url.pathname + url.search + url.hash, productIds }
}

export function writeSectionLink(link, productIds) {
  if (!supportsSectionProducts(link)) return link
  const { link: base } = readSectionLink(link)
  if (!productIds.length) return base

  const url = new URL(base, 'https://storefront.invalid')
  url.searchParams.set('products', productIds.join(','))
  return url.pathname + url.search + url.hash
}
