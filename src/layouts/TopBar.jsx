import { ChevronRight, Menu } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function TopBar({ title, parent, action, onMenu }) {
  return <header className="top-bar">
    <div className="flex min-w-0 items-center gap-3">
      <button className="icon-button mobile-menu" type="button" onClick={onMenu} aria-label="Open admin navigation"><Menu size={21} /></button>
      <div className="min-w-0">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Admin</Link><ChevronRight size={12} aria-hidden="true" />
          {parent && <><Link to={parent.path}>{parent.label}</Link><ChevronRight size={12} aria-hidden="true" /></>}
          <span aria-current="page">{title}</span>
        </nav>
        <h1>{title}</h1>
      </div>
    </div>
    {action && <div className="top-action">{action}</div>}
  </header>
}
