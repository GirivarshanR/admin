export function nextProductSku(prefix, products) {
  if (!prefix) return ''
  const stem = prefix + '-'
  let latest = 0n
  for (const product of products) {
    const sku = product.sku.toUpperCase()
    if (!sku.startsWith(stem)) continue
    const suffix = sku.slice(stem.length)
    if (/^[0-9]+$/.test(suffix)) {
      const sequence = BigInt(suffix)
      if (sequence > latest) latest = sequence
    }
  }
  return stem + String(latest + 1n).padStart(3, '0')
}
