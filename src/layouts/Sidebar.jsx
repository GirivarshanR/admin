import { Archive, Bookmark, ClipboardList, Contact, Files, Images, Inbox, LayoutDashboard, Layers, Palette, RotateCcw, Settings, Shirt, Tag, TicketPercent, Users } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import storeLogo from '../assets/tds-logo.svg'
import { currentPath } from '../features/auth/AdminSession.jsx'

const groups = [
  { name: 'Overview', items: [['Dashboard', '/', LayoutDashboard]] },
  { name: 'Catalogue', items: [['Products', '/products', Shirt], ['Inventory', '/inventory', Archive], ['Categories', '/categories', Tag], ['Collections', '/collections', Layers], ['Sections', '/sections', Bookmark]] },
  { name: 'Operations', items: [['Orders', '/orders', ClipboardList], ['Returns & Refunds', '/returns', RotateCcw], ['Custom requests', '/custom-requests', Palette], ['Designs', '/designs', Images], ['Customers', '/customers', Contact]] },
  { name: 'Storefront', items: [['Storefront content', '/content', Files], ['Messages', '/messages', Inbox], ['Coupons', '/coupons', TicketPercent], ['Settings', '/settings', Settings]] }
]

export default function Sidebar({ onNavigate, user, onSignOut, signingOut }) {
  const location = useLocation()
  return <aside className="sidebar">
    <NavLink className="brand" to="/" onClick={onNavigate}>
      <span className="brand-avatar" aria-hidden="true">
        <span className="brand-symbol">
          <img src={storeLogo} alt="" width="1112" height="1124" />
        </span>
      </span>
      <span className="brand-label"><strong>The Dripp Store</strong><small>Admin Portal</small></span>
    </NavLink>
    <nav aria-label="Admin navigation" className="sidebar-nav">
      {groups.map(group => <div className="nav-group" key={group.name}>
        <div className="nav-label">{group.name}</div>
        {group.items.map(([label, path, Icon]) => <NavLink
          key={path} to={path} end={path === '/'} onClick={onNavigate}
          className={({ isActive }) => 'nav-item' + (isActive ? ' nav-active' : '')}
        ><Icon size={17} aria-hidden="true" />{label}</NavLink>)}
      </div>)}
      {user.role === 'owner' && <div className="nav-group">
        <div className="nav-label">Access</div>
        <NavLink to="/users" onClick={onNavigate} className={({ isActive }) => 'nav-item' + (isActive ? ' nav-active' : '')}>
          <Users size={17} aria-hidden="true" /> Users
        </NavLink>
      </div>}
    </nav>
    <div className="sidebar-footer sidebar-account">
      <strong className="break-words">{user.name}</strong>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link className="text-link" to="/change-password" state={{ from: currentPath(location) }} onClick={onNavigate}>Change password</Link>
        <button className="text-link" type="button" onClick={onSignOut} disabled={signingOut}>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
      <span>Admin workspace</span>
    </div>
  </aside>
}
