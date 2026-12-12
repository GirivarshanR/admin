import { CreditCard, IndianRupee, PackageCheck, Truck } from 'lucide-react'
import { money } from '../../utils/money.js'
import { adminOrderStatus, paymentMethods } from './orderOptions.js'

function Card({ icon: Icon, label, value, sub }) {
  return <div className="card overview-card">
    <div className="overview-label"><Icon size={14} aria-hidden="true" /> {label}</div>
    <div className="overview-value">{value}</div>
    {sub && <div className="overview-sub">{sub}</div>}
  </div>
}

export default function OrderOverviewCards({ order }) {
  const pickup = order.fulfilment === 'pickup'
  const methodLabel = paymentMethods.find(option => option.value === order.paymentMethod)?.label
  const deliveryValue = pickup ? 'Pickup' : order.deliveryMode === 'self' ? 'Self-delivery' : order.courier || 'Courier delivery'
  return <div className="order-overview-grid">
    <Card icon={IndianRupee} label="Order total" value={money(order.total)} />
    <Card icon={CreditCard} label="Payment" value={order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'} sub={methodLabel} />
    <Card icon={PackageCheck} label="Fulfilment" value={adminOrderStatus(order)} />
    <Card icon={Truck} label="Delivery" value={deliveryValue} sub={!pickup && order.tracking ? order.tracking : undefined} />
  </div>
}
