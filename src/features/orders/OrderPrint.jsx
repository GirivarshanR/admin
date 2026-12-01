import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'

export function OrderLines({ order, productsById, prices = true }) {
  return <div className="table-scroll" tabIndex={0} role="region" aria-label="Order items">
    <table>
      <thead><tr><th scope="col">Product</th><th scope="col">Colour</th><th scope="col">Size</th><th scope="col">Quantity</th>
        {prices && <><th scope="col" className="align-right">Unit price</th><th scope="col" className="align-right">Line total</th></>}
      </tr></thead>
      <tbody>{order.items.map((item, index) => <tr key={index}>
        <td><strong>{productsById[item.productId]?.name ?? item.productId}</strong>
          {item.sku && <small className="muted block">{item.sku}</small>}</td>
        <td>{item.color || '—'}</td><td>{item.size}</td><td>{item.qty}</td>
        {prices && <><td className="align-right">{money(item.price)}</td><td className="align-right">{money(item.price * item.qty)}</td></>}
      </tr>)}</tbody>
    </table>
  </div>
}

export function OrderTotals({ order }) {
  return <dl className="order-totals">
    {[
      ['Subtotal', money(order.subtotal)], ['Discount', order.discount ? '−' + money(order.discount) : money(0)],
      ['Shipping', money(order.shipping)], ['Total', money(order.total)]
    ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
}

export default function OrderPrint({ mode, order, productsById, store }) {
  const invoice = mode === 'invoice'
  return <section className="print-sheet" aria-label={invoice ? 'Invoice' : 'Packing slip'}>
    <h1>{invoice ? 'Invoice' : 'Packing slip'}</h1>
    <div className="print-meta">
      <div><strong>{store.storeName}</strong><p>{store.address}</p><p>{store.email}</p><p>{store.phone}</p></div>
      <div><strong>{order.orderId}</strong><p>{displayDate(order.placedAt)}</p></div>
    </div>
    <div className="print-meta">
      <div><strong>Ship to</strong><p>{order.customer}</p><p>{order.address}</p><p>{order.city}</p></div>
      {order.courier && <div><strong>{order.courier}</strong><p>{order.tracking}</p></div>}
    </div>
    <OrderLines order={order} productsById={productsById} prices={invoice} />
    {invoice && <OrderTotals order={order} />}
  </section>
}
