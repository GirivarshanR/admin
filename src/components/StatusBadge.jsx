export default function StatusBadge({ status, emphasize }) {
  const text = String(status ?? '').toLowerCase().replaceAll('_', ' ').replace(/^./, char => char.toUpperCase())
  const emphasized = emphasize || ['published', 'active', 'delivered', 'completed', 'shipped', 'approved'].includes(String(status).toLowerCase())
  return <span className={'status-badge' + (emphasized ? ' status-emphasis' : '')}>{text || '—'}</span>
}
