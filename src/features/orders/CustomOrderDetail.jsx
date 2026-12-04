import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import ArtworkGallery from '../../components/ArtworkGallery.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useQuery } from '../../components/useScreen.js'
import { getCustomDraft, isPackedCustomOrder } from '../../services/customDrafts.js'
import { categories } from '../../services/index.js'
import { money } from '../../utils/money.js'

export default function CustomOrderDetail() {
  const { id } = useParams()
  const load = useCallback(async () => {
    const order = await getCustomDraft(id)
    if (!await isPackedCustomOrder(order)) return null
    const groups = await categories.list()
    return { order, category: groups.find(group => group.slug === order.category)?.name || order.category }
  }, [id])
  const query = useQuery(load)

  return <ScreenState query={query}>{result => {
    if (!result) return <NotFound title="Packed custom order not found" back="/orders" label="Back to orders" />
    const { order, category } = result
    const details = [
      ['Customer', order.customer], ['Phone', order.phone], ['Address', [order.address, order.city].filter(Boolean).join(', ')],
      ['Fulfilment', order.fulfilment === 'pickup' ? 'Pickup' : 'Delivery'], ['Category', category],
      ['Colour', order.color], ['Size', order.size], ['Quantity', order.qty], ['Quote', order.quote == null ? null : money(order.quote)],
      ['Print note', order.note]
    ]
    return <div className="grid gap-4">
      <Link className="text-link w-fit" to="/orders">Back to orders</Link>
      <FormSection title={order.id} action={<StatusBadge status="Packed" />}>
        <p className="mb-3 muted">This browser only</p>
        <dl className="detail-values">
          <div><dt>Custom request</dt><dd><Link className="table-link" to={'/custom-requests/' + encodeURIComponent(order.requestId)}>{order.requestId}</Link></dd></div>
          {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="whitespace-pre-wrap">{value ?? '—'}</dd></div>)}
        </dl>
      </FormSection>
      <FormSection title="Artwork"><ArtworkGallery images={order.images} /></FormSection>
    </div>
  }}</ScreenState>
}
