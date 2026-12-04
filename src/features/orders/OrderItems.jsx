import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import ArtworkGallery from '../../components/ArtworkGallery.jsx'
import DesignReference from '../../components/DesignReference.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import { useQuery } from '../../components/useScreen.js'
import { readArtwork } from '../../services/browserArtwork.js'
import { orderArtworkUrl } from '../../services/operations.js'
import { money } from '../../utils/money.js'

export function orderItemDesign(item, product) {
  return item.kind === 'custom' ? undefined : item.designId || product?.designId
}

export default function OrderItems({ order, productsById, categoryNames, numbers }) {
  const showDesignIds = order.items.some(item => item.kind !== 'custom')
  return <div className="table-scroll" tabIndex={0} role="region" aria-label="Order items">
    <table>
      <thead><tr>{['Product', 'Category', ...(showDesignIds ? ['Design ID'] : []), 'Colour', 'Size', 'Quantity', 'Unit price', 'Line total'].map(column =>
        <th scope="col" key={column}>{column}</th>)}</tr></thead>
      <tbody>{order.items.map((item, index) => {
        const product = productsById[item.productId]
        const name = item.productName || product?.name || (item.kind === 'custom' ? 'Custom print' : item.productId)
        const category = item.category || product?.category
        const path = '/products/' + encodeURIComponent(item.productId)
        return <tr key={index}>
          <td>{order.local ? <strong>{name}</strong> : <Link className="table-link" to={path}>{name}</Link>}
            {item.kind !== 'custom' && <small className="block"><Link className="text-link" to={path}>{item.productId}</Link>{item.sku && ' · ' + item.sku}</small>}
            {order.local ? <div className="mt-2 whitespace-normal">
              <p className="mb-2 whitespace-pre-wrap break-words">{item.custom.instructions}</p>
              <ArtworkGallery images={item.custom.images} />
            </div> : item.kind === 'custom' && <OrderArtwork orderId={order.orderId} index={index} custom={item.custom} />}
          </td>
          <td>{categoryNames[category] || category || '—'}</td>
          {showDesignIds && <td><DesignReference id={orderItemDesign(item, product)} numbers={numbers} /></td>}
          <td>{item.color || '—'}</td><td>{item.size}</td><td>{item.qty}</td>
          <td>{item.price == null ? '—' : money(item.price)}</td>
          <td>{item.price == null ? '—' : money(item.lineTotal ?? item.price * item.qty)}</td>
        </tr>
      })}</tbody>
    </table>
  </div>
}

function OrderArtwork({ orderId, index, custom }) {
  const load = useCallback(() => readArtwork('order:' + orderId + ':' + index), [orderId, index])
  const query = useQuery(load)
  const primary = custom?.artworkId ? { url: orderArtworkUrl(custom.artworkId), name: custom.name || 'Artwork', downloadUrl: orderArtworkUrl(custom.artworkId, true) }
    : custom?.imageUrl ? { url: custom.imageUrl, name: custom.name || 'Artwork' } : null
  return <details className="mt-2 max-w-xs whitespace-normal">
    <summary className="text-link">Custom print details</summary>
    {custom?.instructions && <p className="whitespace-pre-wrap break-words">{custom.instructions}</p>}
    <ScreenState query={query}>{files => <ArtworkGallery images={primary ? [primary, ...files] : files} />}</ScreenState>
  </details>
}
