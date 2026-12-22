import { ArrowLeft, Printer } from 'lucide-react'
import { Link } from 'react-router-dom'
import CopyButton from '../../components/CopyButton.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { canCancel } from '../../services/index.js'
import { displayDate } from '../../utils/date.js'
import { adminOrderStatus, orderSource, paymentStatusTone, orderStatusTone } from './orderOptions.js'

export default function OrderHeader({ order, onPrint, onCancel, cancelling }) {
  return <div className="detail-heading no-print">
    <div>
      <Link className="inline-flex items-center gap-1 muted" to="/orders"><ArrowLeft size={14} /> Orders</Link>
      <div className="flex flex-wrap items-center gap-3 mt-2">
        <h2>{order.orderId}</h2>
        <CopyButton value={order.orderId} label="Copy order ID" />
        {order.source === 'customRequest' && <StatusBadge status="Custom order" tone="info" />}
        <StatusBadge status={adminOrderStatus(order)} tone={orderStatusTone(order)} />
        {order.paymentStatus && <StatusBadge status={order.paymentStatus} tone={paymentStatusTone(order.paymentStatus)} />}
      </div>
      <p className="muted mt-1">Placed {displayDate(order.placedAt)} · {orderSource(order)}</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <button className="button" type="button" onClick={() => onPrint('invoice')}><Printer size={15} /> Print invoice</button>
      <button className="button" type="button" onClick={() => onPrint('packing')}><Printer size={15} /> Print packing slip</button>
      {canCancel(order.status) && <button className="button" type="button" disabled={cancelling} onClick={onCancel}>Cancel order</button>}
    </div>
  </div>
}
