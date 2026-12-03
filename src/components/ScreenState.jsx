import { CircleAlert, Inbox } from 'lucide-react'
import { Link } from 'react-router-dom'
import WorkspaceImport from '../features/settings/WorkspaceImport.jsx'

export function EmptyState({ title = 'No results', children, action }) {
  return <div className="state-card">
    <Inbox size={24} aria-hidden="true" />
    <h2>{title}</h2>
    {children && <p>{children}</p>}
    {action}
  </div>
}

export function NotFound({ back = '/', label = 'Back to dashboard', title = 'Page not found' }) {
  return <div className="card"><EmptyState title={title} action={<Link to={back} className="button">{label}</Link>}>The requested page or record could not be found.</EmptyState></div>
}

export default function ScreenState({ query, children }) {
  if (query.error?.code === 'WORKSPACE_IMPORT_REQUIRED') return <WorkspaceImport onRefresh={query.retry} />
  if (query.error) return <div className="card state-card" role="alert">
    <CircleAlert size={24} aria-hidden="true" /><h2>Could not load data</h2>
    <p>{query.error.message}</p>
    <button className="button" type="button" onClick={query.retry}>Try again</button>
  </div>
  if (query.loading) return <div className="card skeleton-card" role="status" aria-label="Loading">
    <div className="skeleton skeleton-heading" />
    {Array.from({ length: 5 }, (_, index) => <div className="skeleton skeleton-row" key={index} />)}
  </div>
  return children(query.data)
}
