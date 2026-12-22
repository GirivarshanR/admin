import FormSection from '../../components/FormSection.jsx'
import { money } from '../../utils/money.js'
import { OrderTotals } from './OrderPrint.jsx'

export default function OrderPriceSummary({ order }) {
  const paid = order.paymentStatus === 'paid' ? order.total : 0
  const outstanding = order.status === 'CANCELLED' ? 0 : order.total - paid
  return <FormSection title="Price Summary">
    <OrderTotals order={order} />
    <dl className="order-totals mt-2">
      <div><dt>Amount paid</dt><dd>{money(paid)}</dd></div>
      <div><dt>Outstanding balance</dt><dd>{money(outstanding)}</dd></div>
    </dl>
  </FormSection>
}
