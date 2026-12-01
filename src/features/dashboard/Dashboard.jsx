import { CalendarDays } from 'lucide-react'
import ScreenState from '../../components/ScreenState.jsx'
import { useQuery } from '../../components/useScreen.js'
import { getDashboard } from '../../services/dashboard.js'
import { displayDate } from '../../utils/date.js'
import LowStockList from './LowStockList.jsx'
import RecentOrders from './RecentOrders.jsx'
import StatCards from './StatCards.jsx'

export default function Dashboard() {
  const query = useQuery(getDashboard)
  return <ScreenState query={query}>{data => <div className="dashboard">
    <div className="dashboard-intro">
      <div className="section-intro"><h2>Store overview</h2><p>Track orders, stock, and custom requests.</p></div>
      <div className="dashboard-date"><CalendarDays size={16} aria-hidden="true" /><time dateTime={data.day}>{displayDate(data.day)}</time></div>
    </div>
    <StatCards counts={data.counts} day={data.day} />
    <div className="dashboard-tables">
      <RecentOrders rows={data.recent} />
      <LowStockList rows={data.lowStock} />
    </div>
  </div>}</ScreenState>
}
