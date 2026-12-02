import { useState } from 'react'
import { Plus } from 'lucide-react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import { useAdminLayout } from '../../layouts/AdminLayout.jsx'
import { useQuery } from '../../components/useScreen.js'
import { heroBanner } from '../../services/index.js'
import HeroBannerForm from './HeroBannerForm.jsx'

const blankBanner = () => ({
  eyebrow: '', title: '', text: '', link: '', imageUrl: '', imageUrlMobile: '', order: 0, active: true
})

export default function HeroBannerManager() {
  const query = useQuery(heroBanner.list)
  const { notify } = useAdminLayout()
  const [drafts, setDrafts] = useState([])
  const [errorsById, setErrorsById] = useState({})

  return <FormSection title="Hero banner" action={<button className="button small" type="button" onClick={() => setDrafts(previous => [...previous, blankBanner()])}><Plus size={15} /> Add hero banner</button>}>
    <ScreenState query={query}>{saved => {
      const rows = [...saved, ...drafts]
      const key = banner => banner._id ?? drafts.indexOf(banner)

      async function save(banner) {
        const rowKey = key(banner)
        setErrorsById(previous => ({ ...previous, [rowKey]: {} }))
        try {
          const result = await heroBanner.save(banner)
          notify('Hero banner saved.')
          if (banner._id) query.replace(previous => previous.map(row => row._id === result._id ? result : row))
          else {
            query.replace(previous => [...previous, result])
            setDrafts(previous => previous.filter(row => row !== banner))
          }
        } catch (error) {
          setErrorsById(previous => ({ ...previous, [rowKey]: error.fields ?? {} }))
          notify(error.message, 'error')
          throw error
        }
      }

      function change(banner, next) {
        if (banner._id) query.replace(previous => previous.map(row => row === banner ? next : row))
        else setDrafts(previous => previous.map(row => row === banner ? next : row))
      }

      return rows.length ? <div className="grid gap-4">
        {rows.map(banner => <HeroBannerForm key={key(banner)} banner={banner} errors={errorsById[key(banner)] ?? {}}
          onChange={next => change(banner, next)} onSave={save}
          onDiscard={() => setDrafts(previous => previous.filter(row => row !== banner))} />)}
      </div> : <EmptyState title="No hero banners">Add a hero banner to feature on your storefront homepage.</EmptyState>
    }}</ScreenState>
  </FormSection>
}
