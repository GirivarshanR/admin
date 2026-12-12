import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import CopyButton from '../../components/CopyButton.jsx'
import FormSection from '../../components/FormSection.jsx'

const phonePattern = /^[+\d][\d\s()-]{6,19}$/

export default function OrderCustomerCard({ order }) {
  const pickup = order.fulfilment === 'pickup'
  const whatsappDigits = phonePattern.test(order.phone || '') ? order.phone.replace(/\D/g, '') : ''
  return <FormSection title={pickup ? 'Pickup contact' : 'Shipping address'}
    action={order.phone && <Link className="text-link" to={'/customers?q=' + encodeURIComponent(order.phone)}>View customer profile</Link>}>
    <address className="not-italic grid gap-1">
      <p className="font-bold">{order.customer}</p>
      {order.phone && <p className="flex items-center gap-2">{order.phone}
        <CopyButton value={order.phone} label="Copy phone number" />
        {whatsappDigits && <a className="icon-button subtle" href={'https://wa.me/' + whatsappDigits} target="_blank" rel="noreferrer" aria-label="Message on WhatsApp">
          <MessageCircle size={14} />
        </a>}
      </p>}
      {!pickup && (order.address || order.city ? <p className="flex items-start gap-2">
        <span><span className="whitespace-pre-wrap">{order.address}</span>{order.address && order.city && <br />}{order.city}</span>
        <CopyButton value={[order.address, order.city].filter(Boolean).join(', ')} label="Copy shipping address" />
      </p> : <p className="muted">No shipping address on file.</p>)}
    </address>
    {order.orderNote && <p className="mt-3 whitespace-pre-wrap break-words"><strong>Order note</strong><br />{order.orderNote}</p>}
  </FormSection>
}
