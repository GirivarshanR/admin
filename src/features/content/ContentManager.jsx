import { useState } from 'react'
import { Plus } from 'lucide-react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved, useUrlFilters } from '../../components/useScreen.js'
import { banners, content } from '../../services/index.js'
import { makeId } from '../../utils/validate.js'
import BannerForm from './BannerForm.jsx'
import HeroBannerManager from './HeroBannerManager.jsx'
import TopBarForm from './TopBarForm.jsx'
import MenuEditor from './MenuEditor.jsx'
import PageEditor from './PageEditor.jsx'
import FaqEditor from './FaqEditor.jsx'

const tabs = [
  ['hero-banner', 'Hero banner', 'heroBanner'], ['banners', 'Banners', 'banners'], ['top-bar', 'Top bar', 'topBar'],
  ['menu', 'Menu', 'menu'], ['pages', 'Pages', 'pages'], ['faq', 'FAQ', 'faq']
]
const load = () => Promise.all([banners.list(), content.get()])

export default function ContentManager() {
  const query = useQuery(load)
  const filters = useUrlFilters()
  const [active, label, key] = tabs.find(([slug]) => slug === filters.get('tab')) ?? tabs[0]

  return <>
    <div className="section-intro"><p>Manage storefront banners, navigation, and policy content.</p></div>
    <nav className="content-tabs" aria-label="Content sections">
      {tabs.map(([slug, text]) => <button key={slug} className="content-tab" aria-current={active === slug ? 'page' : undefined}
        type="button" onClick={() => { if (slug !== active) filters.put('tab', slug === 'hero-banner' ? '' : slug) }}>{text}</button>)}
    </nav>
    {key === 'heroBanner' ? <HeroBannerManager /> : <ScreenState query={query}>{([bannerData, contentData]) => <ContentEditor
      key={active} contentKey={key} label={label} value={key === 'banners' ? bannerData : contentData[key]}
      onSaved={saved => query.replace(([previousBanners, previousContent]) => key === 'banners' ? [saved, previousContent] : [previousBanners, saved])} />}</ScreenState>}
  </>
}

function ContentEditor({ contentKey, label, value, onSaved }) {
  const [draft, setDraft] = useState(value)
  const [baseline, setBaseline] = useState(value)
  const [pendingDelete, setPendingDelete] = useState(null)
  const mutation = useMutation()
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  const guard = useUnsaved(dirty)
  const props = { value: draft, onChange: setDraft, errors: mutation.errors, disabled: mutation.busy }
  const bannerTab = contentKey === 'banners'
  const addBanner = () => setDraft(previous => [...previous, {
    id: makeId('banner'), placement: '', eyebrow: '', title: '', text: '', link: '', imageUrl: '', active: false
  }])

  return <>
    <form noValidate onSubmit={event => {
      event.preventDefault()
      mutation.run(
        () => bannerTab ? banners.replace(draft) : content.update({ [contentKey]: draft }),
        label + ' saved.',
        saved => {
          const next = bannerTab ? saved : saved[contentKey]
          setBaseline(next); setDraft(next); onSaved(saved)
        }
      )
    }}>
      <FormSection title={label} action={bannerTab && <button className="button small" type="button" disabled={mutation.busy} onClick={addBanner}><Plus size={15} /> Add banner</button>}>
        {bannerTab && <div className="grid gap-4">
          {draft.length ? draft.map(banner => <BannerForm key={banner.id} banner={banner} errors={mutation.errors} disabled={mutation.busy}
            onDelete={() => setPendingDelete(banner)} onChange={next => setDraft(previous => previous.map(item => item.id === next.id ? next : item))} />)
            : <EmptyState title="No banners">Add a banner to feature on your storefront.</EmptyState>}
        </div>}
        {contentKey === 'topBar' && <TopBarForm {...props} />}
        {contentKey === 'menu' && <MenuEditor {...props} />}
        {contentKey === 'pages' && <PageEditor {...props} />}
        {contentKey === 'faq' && <FaqEditor {...props} />}
        <div className="form-actions"><button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Save ' + (label === 'FAQ' ? label : label.toLowerCase())}</button></div>
      </FormSection>
    </form>
    {pendingDelete && <ConfirmDialog title="Delete banner?" label="Delete banner" onCancel={() => setPendingDelete(null)}
      onConfirm={() => { setDraft(previous => previous.filter(item => item.id !== pendingDelete.id)); setPendingDelete(null) }}>
      <p>The banner will be removed when you save the tab.</p>
    </ConfirmDialog>}
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
