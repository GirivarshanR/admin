import ContinuousTable from '../../components/ContinuousTable.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import { useQuery, useUrlFilters } from '../../components/useScreen.js'
import { contactMessages } from '../../services/index.js'
import { displayDate } from '../../utils/date.js'

const sortOptions = [
  { value: 'createdAt-desc', label: 'Newest first' },
  { value: 'createdAt-asc', label: 'Oldest first' },
]

export default function ContactMessages() {
  const query = useQuery(contactMessages.list)
  const filters = useUrlFilters()

  return <>
    <div className="section-intro"><p>Messages submitted through the storefront's Contact Us form.</p></div>
    <ScreenState query={query}>{rows => (
      <ContinuousTable
        label="Messages" rows={rows} getId={row => row._id} emptyTitle="No messages yet"
        sortOptions={sortOptions} resultLabel="message"
        search={filters.get('q')} onSearch={value => filters.put('q', value)}
        searchBy={row => [row.name, row.email, row.message].join(' ')}
        columns={[
          { key: 'createdAt', label: 'Received', sort: row => Date.parse(row.createdAt), render: row => displayDate(row.createdAt) },
          { key: 'name', label: 'Name', sort: row => row.name },
          { key: 'email', label: 'Email', render: row => <a className="text-link" href={'mailto:' + row.email}>{row.email}</a> },
          { key: 'message', label: 'Message', render: row => <p className="whitespace-pre-wrap break-words">{row.message}</p> },
        ]}
      />
    )}</ScreenState>
  </>
}
