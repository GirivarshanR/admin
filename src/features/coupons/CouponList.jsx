import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ContinuousTable from '../../components/ContinuousTable.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useMutation, useQuery, useUrlFilters } from '../../components/useScreen.js'
import { couponStatus, coupons } from '../../services/index.js'
import { displayDate, localDate } from '../../utils/date.js'
import { money } from '../../utils/money.js'
import CouponForm from './CouponForm.jsx'

const sortOptions = [
  { value: 'code-asc', label: 'Code A–Z' },
  { value: 'code-desc', label: 'Code Z–A' },
  { value: 'dates-desc', label: 'Latest start first' },
  { value: 'end-asc', label: 'Earliest expiry first' },
  { value: 'minOrder-asc', label: 'Minimum low to high' },
  { value: 'minOrder-desc', label: 'Minimum high to low' },
  { value: 'limit-asc', label: 'Usage limit low to high' },
  { value: 'limit-desc', label: 'Usage limit high to low' }
]
const sortAccessors = { end: row => row.end }

export default function CouponList() {
  const query = useQuery(coupons.list)
  const filters = useUrlFilters()
  const mutation = useMutation()
  const [editing, setEditing] = useState(null)
  const [remove, setRemove] = useState(null)
  const status = filters.get('status')
  const today = localDate()
  const derived = row => couponStatus(row, today)
  return <>
    <PageAction><button type="button" className="button primary" onClick={() => setEditing({})}><Plus size={16} /> New coupon</button></PageAction>
    <ScreenState query={query}>{all => <>
      <div className="section-intro"><p>Manage discount codes, validity dates, and usage limits.</p></div>
      <ContinuousTable label="Coupons" rows={all.filter(row => !status || status === derived(row))} getId={row => row.code} emptyTitle="No coupons found"
        sortOptions={sortOptions} sortAccessors={sortAccessors} resultLabel="coupon"
        search={filters.get('q')} onSearch={value => filters.put('q', value)} searchBy={row => row.code}
        filters={[{ label: 'Coupon status', value: status, onChange: value => filters.put('status', value), options: [
          { value: '', label: 'All statuses' }, 'Scheduled', 'Active', 'Expired', 'Off'
        ] }]}
        columns={[
          { key: 'code', label: 'Code', sort: row => row.code, render: row => <button className="table-link" type="button" onClick={() => setEditing(row)}>{row.code}</button> },
          { key: 'discount', label: 'Discount', render: row => row.type === 'percent' ? row.percent + '%' : money(row.amount) },
          { key: 'minOrder', label: 'Minimum', sort: row => row.minOrder, render: row => money(row.minOrder) },
          { key: 'dates', label: 'Dates', sort: row => row.start, render: row => displayDate(row.start) + ' – ' + displayDate(row.end) },
          { key: 'limit', label: 'Limit', sort: row => row.limit },
          { key: 'status', label: 'Status', sort: derived, render: row => <StatusBadge status={derived(row)} /> },
          { key: 'actions', label: 'Actions', align: 'right', render: row => <div className="inline-flex gap-1">
            <button className="icon-button subtle" type="button" aria-label={'Edit ' + row.code} onClick={() => setEditing(row)}><Pencil size={15} /></button>
            <button className="icon-button subtle" type="button" aria-label={'Delete ' + row.code} onClick={() => setRemove(row)} disabled={mutation.busy}><Trash2 size={15} /></button>
          </div> }
        ]} />
      {editing && <CouponForm key={editing.code ?? 'new'} coupon={editing.code ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); query.retry() }} />}
      {remove && <ConfirmDialog title="Delete coupon?" label="Delete coupon" busy={mutation.busy} onCancel={() => setRemove(null)}
        onConfirm={() => mutation.run(() => coupons.remove(remove.code), 'Coupon deleted.', () => { setRemove(null); query.retry() })}>
        <p>Delete coupon <strong>{remove.code}</strong>?</p>
      </ConfirmDialog>}
    </>}</ScreenState>
  </>
}
