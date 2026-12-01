import { ArrowUpRight, ClipboardList, Clock, IndianRupee, Package, Palette } from 'lucide-react'
import { Link } from 'react-router-dom'
import { money } from '../../utils/money.js'

export default function StatCards({ counts, day }) {
  const dateFilter = '?from=' + day + '&to=' + day
  const cards = [
    ['Today’s orders', counts.todayOrders, '/orders' + dateFilter, ClipboardList],
    ['Today’s sales', money(counts.todaySales), '/orders' + dateFilter + '&sales=1', IndianRupee],
    ['Pending orders', counts.pendingOrders, '/orders?status=PLACED', Clock],
    ['Orders to fulfil', counts.toFulfil, '/orders?status=fulfil', Package],
    ['Open custom requests', counts.openRequests, '/custom-requests?status=open', Palette]
  ]
  return <section className="stats-grid" aria-label="Store activity">
    {cards.map(([label, value, href, Icon]) => <Link className="card stat-card" key={href} to={href}>
      <div className="stat-top"><span className="stat-icon"><Icon size={19} aria-hidden="true" /></span><ArrowUpRight size={16} aria-hidden="true" /></div>
      <p className="stat-value">{value}</p>
      <p className="stat-label">{label}</p>
    </Link>)}
  </section>
}
