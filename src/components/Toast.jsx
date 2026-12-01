import { Check, CircleAlert, X } from 'lucide-react'

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null
  const Icon = toast.tone === 'error' ? CircleAlert : Check
  return <div className="toast" role={toast.tone === 'error' ? 'alert' : 'status'} key={toast.id}>
    <Icon size={18} aria-hidden="true" />
    <span>{toast.message}</span>
    <button type="button" className="icon-button" aria-label="Dismiss notification" onClick={onDismiss}><X size={17} /></button>
  </div>
}
