import { ArrowUpRight, CircleX, ClipboardList, Clock, IndianRupee, Package, PackageX, Palette, Receipt, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { money } from '../../utils/money.js'

export default function StatCards({ counts, day }) {
  const dateFilter = '?from=' + day + '&to=' + day
  const cards = [
    ['Today’s orders', counts.todayOrders, '/orders' + dateFilter, ClipboardList],
    ['Today’s sales', money(counts.todaySales), '/orders' + dateFilter + '&sales=1', IndianRupee],
    ['Pending orders', counts.pendingOrders, '/orders?status=PLACED', Clock],
    ['Orders to fulfil', counts.toFulfil, '/orders?status=fulfil', Package],
    ['Total cancelled orders', counts.cancelledOrders, '/orders?status=CANCELLED', CircleX],
    ['Custom print orders', counts.customRequestOrders, '/orders?source=customRequest', Palette]
  ]
  const attentionCards = [
    ['Out-of-stock products', counts.outOfStockProducts, '/products?status=published&stock=out', PackageX],
    ['Open returns', counts.openReturns, '/returns?status=open', RotateCcw],
    ['Refunds to record', counts.refundsToRecord, '/returns?status=RECEIVED', Receipt]
  ]
  return <>
    <section aria-label="Store activity">
      <CardGrid cards={cards} />
    </section>
    <section className="grid gap-3" aria-labelledby="needs-attention-title">
      <h2 id="needs-attention-title">Needs attention</h2>
      <CardGrid cards={attentionCards} className="stats-grid-attention" />
    </section>
  </>
}

function CardGrid({ cards, className = '' }) {
  return <div className={'stats-grid ' + className}>
    {cards.map(([label, value, href, Icon]) => <Link className="card stat-card" key={href} to={href}>
      <div className="stat-top"><span className="stat-icon"><Icon size={19} aria-hidden="true" /></span><ArrowUpRight size={16} aria-hidden="true" /></div>
      <p className="stat-value">{value}</p>
      <p className="stat-label">{label}</p>
    </Link>)}
  </div>
}
