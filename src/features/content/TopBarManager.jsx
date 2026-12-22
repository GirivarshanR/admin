import { useState } from 'react'
import { Plus } from 'lucide-react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import { useAdminLayout } from '../../layouts/AdminLayout.jsx'
import { useQuery } from '../../components/useScreen.js'
import { topBar } from '../../services/index.js'
import TopBarMessageForm from './TopBarMessageForm.jsx'

const blankMessage = () => ({ text: '', order: 0, active: true })

export default function TopBarManager() {
  const query = useQuery(topBar.list)
  const { notify } = useAdminLayout()
  const [drafts, setDrafts] = useState([])
  const [errorsById, setErrorsById] = useState({})

  return <FormSection title="Top bar" action={<button className="button small" type="button" onClick={() => setDrafts(previous => [...previous, blankMessage()])}><Plus size={15} /> Add message</button>}>
    <ScreenState query={query}>{saved => {
      const rows = [...saved, ...drafts]
      const key = row => row._id ?? drafts.indexOf(row)

      async function save(row) {
        const rowKey = key(row)
        setErrorsById(previous => ({ ...previous, [rowKey]: {} }))
        try {
          const result = await topBar.save(row)
          notify('Top bar message saved.')
          if (row._id) query.replace(previous => previous.map(item => item._id === result._id ? result : item))
          else {
            query.replace(previous => [...previous, result])
            setDrafts(previous => previous.filter(item => item !== row))
          }
        } catch (error) {
          setErrorsById(previous => ({ ...previous, [rowKey]: error.fields ?? {} }))
          notify(error.message, 'error')
          throw error
        }
      }

      function change(row, next) {
        if (row._id) query.replace(previous => previous.map(item => item === row ? next : item))
        else setDrafts(previous => previous.map(item => item === row ? next : item))
      }

      return rows.length ? <div className="grid gap-4">
        {rows.map(row => <TopBarMessageForm key={key(row)} message={row} errors={errorsById[key(row)] ?? {}}
          onChange={next => change(row, next)} onSave={save}
          onDiscard={() => setDrafts(previous => previous.filter(item => item !== row))} />)}
      </div> : <EmptyState title="No messages">Add a message to rotate through the storefront's top bar.</EmptyState>
    }}</ScreenState>
  </FormSection>
}
