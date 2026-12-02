import { useState } from 'react'
import { Plus } from 'lucide-react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import { useAdminLayout } from '../../layouts/AdminLayout.jsx'
import { useQuery } from '../../components/useScreen.js'
import { menu } from '../../services/index.js'
import MenuItemForm from './MenuItemForm.jsx'

const blankItem = () => ({ label: '', link: '', order: 0, active: true })

export default function MenuManager() {
  const query = useQuery(menu.list)
  const { notify } = useAdminLayout()
  const [drafts, setDrafts] = useState([])
  const [errorsById, setErrorsById] = useState({})

  return <FormSection title="Menu" action={<button className="button small" type="button" onClick={() => setDrafts(previous => [...previous, blankItem()])}><Plus size={15} /> Add menu link</button>}>
    <ScreenState query={query}>{saved => {
      const rows = [...saved, ...drafts]
      const key = row => row._id ?? drafts.indexOf(row)

      async function save(row) {
        const rowKey = key(row)
        setErrorsById(previous => ({ ...previous, [rowKey]: {} }))
        try {
          const result = await menu.save(row)
          notify('Menu link saved.')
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
        {rows.map(row => <MenuItemForm key={key(row)} item={row} errors={errorsById[key(row)] ?? {}}
          onChange={next => change(row, next)} onSave={save}
          onDiscard={() => setDrafts(previous => previous.filter(item => item !== row))} />)}
      </div> : <EmptyState title="No menu links">Add a link to show in the storefront's navigation.</EmptyState>
    }}</ScreenState>
  </FormSection>
}
