import { Link } from 'react-router-dom'
import { displayDesignId } from '../services/adminDetails.js'

export default function DesignReference({ id, numbers }) {
  if (!id) return '—'
  return <Link className="table-link" to={'/designs/' + encodeURIComponent(id)}>{displayDesignId(id, numbers)}</Link>
}
