import { Link } from 'react-router-dom'
import DesignReference from '../../components/DesignReference.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import TableScroll from '../../components/TableScroll.jsx'
import { STANDARD_COLOUR_HEX } from '../products/ProductVariants.jsx'
import { resolveAssetUrl } from '../../services/api.js'
import { variantImage } from '../../utils/variants.js'
import { money } from '../../utils/money.js'

export function orderItemDesign(item, product) {
  return item.kind === 'custom' ? undefined : item.designId || product?.designId
}

// Prefers the image of the colour actually ordered (matched by variantId),
// falling back to the product's first variant/shared gallery — same
// fallback chain used for the product list and returns, just resolved
// server-relative /uploads paths through resolveAssetUrl so they load from
// the backend origin rather than the admin's own.
function orderItemImage(item, product) {
  if (!product) return ''
  const variant = product.variants.find(row => row.id === item.variantId) ?? product.variants[0]
  const url = variant ? variantImage(product, variant) : product.imageUrl
  return resolveAssetUrl(url || product.imageUrl)
}

function ColourSwatch({ item, product }) {
  if (!item.color) return '—'
  const variant = product?.variants.find(row => row.id === item.variantId)
  const hex = variant?.hex || STANDARD_COLOUR_HEX[item.color]
  return <span className="inline-flex items-center gap-2">
    {hex && <span className="swatch-dot" style={{ background: hex }} aria-hidden="true" />}
    {item.color}
  </span>
}

export default function OrderItems({ order, productsById, categoryNames, numbers }) {
  const showDesignIds = order.items.some(item => item.kind !== 'custom')
  const showCustomCharge = order.items.some(item => item.kind === 'custom')
  return <TableScroll label="Order items">
    <table>
      <thead><tr>{['Image', 'Product', 'Category', ...(showDesignIds ? ['Design ID'] : []), 'Colour', 'Size', 'Quantity',
        'Unit price', ...(showCustomCharge ? ['Customization'] : []), 'Line total'].map(column =>
        <th scope="col" key={column}>{column}</th>)}</tr></thead>
      <tbody>{order.items.map((item, index) => {
        const product = productsById[item.productId]
        const name = item.productName || product?.name || (item.kind === 'custom' ? 'Custom print' : item.productId)
        const category = item.category || product?.category
        const path = '/products/' + encodeURIComponent(item.productId)
        return <tr key={index}>
          <td><ImagePreview src={item.kind !== 'custom' ? orderItemImage(item, product) : ''} alt={item.kind === 'custom' ? 'Custom print' : ''} /></td>
          <td>{item.productId ? <Link className="table-link" to={path}>{name}</Link> : <strong>{name}</strong>}
            {item.kind !== 'custom' && <small className="block"><Link className="text-link" to={path}>{item.productId}</Link>{item.sku && ' · ' + item.sku}</small>}
          </td>
          <td>{categoryNames[category] || category || '—'}</td>
          {showDesignIds && <td><DesignReference id={orderItemDesign(item, product)} numbers={numbers} /></td>}
          <td><ColourSwatch item={item} product={product} /></td><td>{item.size}</td><td>{item.qty}</td>
          <td>{item.price == null ? '—' : money(item.price)}</td>
          {showCustomCharge && <td>{item.kind === 'custom' ? 'Included in price' : '—'}</td>}
          <td>{item.price == null ? '—' : money(item.lineTotal ?? item.price * item.qty)}</td>
        </tr>
      })}</tbody>
    </table>
  </TableScroll>
}
