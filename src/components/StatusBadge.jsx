const toneClass = { success: 'status-emphasis', warning: 'status-warning', info: 'status-info', danger: 'status-danger', neutral: '' }

export default function StatusBadge({ status, emphasize, tone }) {
  const text = String(status ?? '').toLowerCase().replaceAll('_', ' ').replace(/^./, char => char.toUpperCase())
  const emphasized = emphasize || ['published', 'active', 'delivered', 'completed', 'shipped', 'approved'].includes(String(status).toLowerCase())
  const className = tone ? toneClass[tone] : (emphasized ? 'status-emphasis' : '')
  return <span className={'status-badge' + (className ? ' ' + className : '')}>{text || '—'}</span>
}
