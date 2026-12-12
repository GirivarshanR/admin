import { Copy } from 'lucide-react'
import { useAdminLayout } from '../layouts/AdminLayout.jsx'

export default function CopyButton({ value, label, className = 'icon-button subtle' }) {
  const { notify } = useAdminLayout()
  if (!value) return null
  return <button type="button" className={className} aria-label={label || 'Copy'} onClick={async () => {
    try {
      await navigator.clipboard.writeText(value)
      notify('Copied.')
    } catch {
      notify('Could not copy to clipboard.', 'error')
    }
  }}><Copy size={14} /></button>
}
