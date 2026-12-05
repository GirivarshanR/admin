import { useState } from 'react'
import { Plus } from 'lucide-react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import { useAdminLayout } from '../../layouts/AdminLayout.jsx'
import { useQuery } from '../../components/useScreen.js'
import { heroBanners } from '../../services/index.js'
import BannerForm from './BannerForm.jsx'

const blankBanner = () => ({
  link: '', imageUrl: '', buttonLabel: 'Shop Now', buttonPosition: 'left-middle', buttonColor: 'white', active: true
})

export default function HeroBannerManager() {
  const query = useQuery(heroBanners.list)
  const { notify } = useAdminLayout()
  const [drafts, setDrafts] = useState([])
  const [errorsById, setErrorsById] = useState({})
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  return <FormSection title="Hero banners" action={<button className="button small" type="button"
    onClick={() => setDrafts(previous => [...previous, blankBanner()])}><Plus size={15} /> Add hero banner</button>}>
    <ScreenState query={query}>{saved => {
      const rows = [...saved, ...drafts]
      const key = row => row._id ?? drafts.indexOf(row)

      async function save(row) {
        const rowKey = key(row)
        setErrorsById(previous => ({ ...previous, [rowKey]: {} }))
        try {
          const result = await heroBanners.save(row)
          notify('Hero banner saved.')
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

      function requestDelete(row) {
        if (row._id) setPendingDelete(row)
        else setDrafts(previous => previous.filter(item => item !== row))
      }

      async function confirmDelete() {
        setDeleting(true)
        try {
          await heroBanners.remove(pendingDelete._id)
          query.replace(previous => previous.filter(item => item._id !== pendingDelete._id))
          notify('Hero banner deleted.')
          setPendingDelete(null)
        } catch (error) {
          notify(error.message, 'error')
        } finally {
          setDeleting(false)
        }
      }

      return <>
        {rows.length ? <div className="grid gap-4">
          {rows.map(row => <BannerForm key={key(row)} banner={row} errors={errorsById[key(row)] ?? {}}
            onChange={next => change(row, next)} onSave={save} onDelete={() => requestDelete(row)} />)}
        </div> : <EmptyState title="No hero banners">Add a banner to feature on your storefront's home page.</EmptyState>}
        {pendingDelete && <ConfirmDialog title="Delete hero banner?" label="Delete banner" busy={deleting}
          onCancel={() => setPendingDelete(null)} onConfirm={confirmDelete}>
          <p>“{pendingDelete.buttonLabel}” will be removed from the database and will stop showing on the storefront.</p>
        </ConfirmDialog>}
      </>
    }}</ScreenState>
  </FormSection>
}
