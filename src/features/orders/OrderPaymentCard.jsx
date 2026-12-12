import FormSection from '../../components/FormSection.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { paymentMethods, paymentStatusTone } from './orderOptions.js'

export default function OrderPaymentCard({ order, onPay }) {
  return <FormSection title="Payment">
    <dl className="detail-values">
      <div><dt>Status</dt><dd>{order.paymentStatus ? <StatusBadge status={order.paymentStatus} tone={paymentStatusTone(order.paymentStatus)} /> : 'Not recorded'}</dd></div>
      {order.paymentMethod && <div><dt>Method</dt><dd>{paymentMethods.find(option => option.value === order.paymentMethod)?.label}</dd></div>}
    </dl>
    {order.paymentStatus === 'unpaid' && order.status !== 'CANCELLED' && <div className="form-actions">
      <button type="button" className="button" onClick={onPay}>Mark paid</button>
    </div>}
  </FormSection>
}
