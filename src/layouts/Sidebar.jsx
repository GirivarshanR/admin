import { Archive, ClipboardList, Files, Images, LayoutDashboard, Layers, Palette, RotateCcw, Settings, Shirt, Tag, TicketPercent } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import storeLogo from '../assets/tds-logo.svg'

const groups = [
  { name: 'Overview', items: [['Dashboard', '/', LayoutDashboard]] },
  { name: 'Catalogue', items: [['Products', '/products', Shirt], ['Inventory', '/inventory', Archive], ['Categories', '/categories', Tag], ['Collections', '/collections', Layers]] },
  { name: 'Operations', items: [['Orders', '/orders', ClipboardList], ['Returns & Refunds', '/returns', RotateCcw], ['Custom requests', '/custom-requests', Palette], ['Designs', '/designs', Images]] },
  { name: 'Storefront', items: [['Storefront content', '/content', Files], ['Coupons', '/coupons', TicketPercent], ['Settings', '/settings', Settings]] }
]

export default function Sidebar({ onNavigate }) {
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
    </nav>
    <div className="sidebar-footer"><span className="demo-dot" aria-hidden="true" /> Demo workspace</div>
  </aside>
}
