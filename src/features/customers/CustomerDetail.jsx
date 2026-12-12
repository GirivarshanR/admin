import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import FormSection from '../../components/FormSection.jsx'
import Modal from '../../components/Modal.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useMutation, useQuery } from '../../components/useScreen.js'
import { customers } from '../../services/customers.js'
import { displayDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'

export default function CustomerDetail() {
  const { id } = useParams()
  const load = useCallback(() => customers.get(id), [id])
  const query = useQuery(load)
  const mutation = useMutation()
  const [confirmingRevoke, setConfirmingRevoke] = useState(false)

  return <ScreenState query={query}>{(customer) => {
    if (!customer) return <NotFound title="Customer not found" back="/customers" label="Back to customers" />

    function toggleStatus() {
      const next = customer.status === 'active' ? 'suspended' : 'active'
      mutation.run(
        () => customers.setStatus(id, next),
        next === 'suspended' ? 'Customer suspended.' : 'Customer activated.',
        updated => query.replace(() => ({ ...customer, ...updated }))
      )
    }

    function revokeSessions() {
      mutation.run(
        () => customers.revokeSessions(id),
        'All sessions revoked.',
        () => { setConfirmingRevoke(false); query.replace(() => ({ ...customer, sessionCount: 0 })) }
      )
    }

    return <div className="grid gap-4">
      <FormSection title={customer.name || customer.phone} action={
        <div className="flex flex-wrap gap-2">
          <button className="button" type="button" disabled={mutation.busy} onClick={toggleStatus}>
            {customer.status === 'active' ? 'Suspend' : 'Activate'}
          </button>
          <button className="button" type="button" disabled={mutation.busy} onClick={() => setConfirmingRevoke(true)}>
            Revoke all sessions
          </button>
        </div>
      }>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div><dt className="muted">Phone</dt><dd>{customer.phone}</dd></div>
          <div><dt className="muted">Email</dt><dd>{customer.email || '—'}</dd></div>
          <div><dt className="muted">Status</dt><dd><StatusBadge status={customer.status} /></dd></div>
          <div><dt className="muted">Active sessions</dt><dd>{customer.sessionCount}</dd></div>
          <div><dt className="muted">Registered</dt><dd>{displayDate(customer.registeredAt)}</dd></div>
          <div><dt className="muted">Last login</dt><dd>{customer.lastLoginAt ? displayDate(customer.lastLoginAt) : '—'}</dd></div>
        </dl>
      </FormSection>

      <FormSection title="Linked sign-in methods">
        <ul className="grid gap-2">
          {customer.linkedIdentities.map(identity => (
            <li key={identity.provider} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 last:border-0">
              <span>{identity.provider[0].toUpperCase() + identity.provider.slice(1)} — {identity.maskedSubject}</span>
              <span className="muted">Linked {displayDate(identity.linkedAt)}</span>
            </li>
          ))}
          {customer.linkedIdentities.length === 0 && <li className="muted">No sign-in methods linked.</li>}
        </ul>
      </FormSection>

      <FormSection title="Saved addresses">
        {customer.addresses.length === 0 ? <p className="muted">No saved addresses.</p> : (
          <ul className="grid gap-2">
            {customer.addresses.map(address => (
              <li key={address.id} className="border-b border-border py-2 last:border-0">
                {address.name && <strong className="block">{address.name}</strong>}
                <span className="block">{address.line1}</span>
                <span className="block muted">{address.city}, {address.state} — {address.pincode}</span>
              </li>
            ))}
          </ul>
        )}
      </FormSection>

      <FormSection title="Recent orders" action={<Link className="text-link" to={'/orders?q=' + encodeURIComponent(customer.phone)}>View in Orders</Link>}>
        {customer.recentOrders.length === 0 ? <p className="muted">No orders yet.</p> : (
          <ul className="grid gap-2">
            {customer.recentOrders.map(order => (
              <li key={order.orderId} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 last:border-0">
                <Link className="table-link" to={'/orders/' + order.orderId}>{order.orderId}</Link>
                <span className="muted">{displayDate(order.placedAt)}</span>
                <StatusBadge status={order.status} />
                <span>{money(order.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </FormSection>

      {confirmingRevoke && (
        <Modal title="Revoke all sessions" onClose={() => setConfirmingRevoke(false)} busy={mutation.busy}>
          <p>This immediately signs this customer out of every device. They'll need to verify their mobile number or Google account again to sign back in.</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <button className="button primary" type="button" disabled={mutation.busy} onClick={revokeSessions}>Revoke sessions</button>
            <button className="button" type="button" disabled={mutation.busy} onClick={() => setConfirmingRevoke(false)}>Cancel</button>
          </div>
        </Modal>
      )}
    </div>
  }}</ScreenState>
}
