import { useState } from 'react'
import { Download, Plus } from 'lucide-react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved, useUrlFilters } from '../../components/useScreen.js'
import { banners, collections, content, exportStorefrontCatalogue, saveCatalogueMedia } from '../../services/index.js'
import { makeId } from '../../utils/validate.js'
import { catalogueMediaKeys } from '../../utils/catalogueImages.js'
import { downloadJson } from '../../utils/downloadJson.js'
import BannerForm from './BannerForm.jsx'
import TopBarManager from './TopBarManager.jsx'
import MenuManager from './MenuManager.jsx'
import CategoryContentManager from './CategoryContentManager.jsx'
import PageEditor from './PageEditor.jsx'
import FaqEditor from './FaqEditor.jsx'
import CatalogueImages from './CatalogueImages.jsx'

const tabs = [
  ['banners', 'Banners', 'banners'], ['categories', 'Categories', catalogueMediaKeys.categories],
  ['collections', 'Collections', catalogueMediaKeys.collections], ['top-bar', 'Top bar', 'topBar'], ['menu', 'Menu', 'menu'],
  ['pages', 'Pages', 'pages'], ['faq', 'FAQ', 'faq']
]
const load = () => Promise.all([banners.list(), content.get(), collections.list()])

export default function ContentManager() {
  const filters = useUrlFilters()
  const [active, label, key] = tabs.find(([slug]) => slug === filters.get('tab')) ?? tabs[0]
  const mediaKind = active === 'collections' ? active : null

  return <ScreenState query={query}>{([bannerData, contentData, collectionRows]) => <>
  return <>
    <div className="section-intro"><p>Edit banners, catalogue images, navigation, policy pages, and FAQ.</p></div>
    <nav className="content-tabs" aria-label="Storefront content sections">
      {tabs.map(([slug, text]) => <button key={slug} className="content-tab" aria-current={active === slug ? 'page' : undefined}
        type="button" onClick={() => { if (slug !== active) filters.put('tab', slug === 'banners' ? '' : slug) }}>{text}</button>)}
    </nav>
    {active === 'categories' ? <CategoryContentManager /> : key === 'topBar' ? <TopBarManager /> : key === 'menu' ? <MenuManager /> : <ContentEditor key={active} contentKey={key} label={label}
    {key === 'topBar' ? <TopBarManager /> : key === 'menu' ? <MenuManager />
      : <ContentPanel key={active} active={active} contentKey={key} label={label} />}
  </>
}

function ContentPanel({ active, contentKey: key, label }) {
  const query = useQuery(load)
  const mediaKind = Object.hasOwn(catalogueMediaKeys, active) ? active : null
  return <ScreenState query={query}>{([bannerData, contentData, categoryRows, collectionRows]) => <ContentEditor contentKey={key} label={label}
      value={key === 'banners' ? bannerData : contentData[key]}
      mediaKind={mediaKind} records={collectionRows}
      onSaved={saved => query.replace(([previousBanners, previousContent, ...catalogue]) => [
        key === 'banners' ? saved : previousBanners,
        mediaKind ? { ...previousContent, [key]: saved } : key === 'banners' ? previousContent : saved,
        ...catalogue
      ])} />
  }</ScreenState>
}

function ContentEditor({ contentKey, label, value, mediaKind, records, onSaved }) {
  const [draft, setDraft] = useState(value)
  const [baseline, setBaseline] = useState(value)
  const [pendingDelete, setPendingDelete] = useState(null)
  const mutation = useMutation()
  const publishing = useMutation()
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  const guard = useUnsaved(dirty)
  const props = { value: draft, onChange: setDraft, errors: mutation.errors, disabled: mutation.busy }
  const bannerTab = contentKey === 'banners'
  const addBanner = () => setDraft(previous => [...previous, {
    id: makeId('banner'), placement: '', eyebrow: '', title: '', text: '', link: '', imageUrl: '', active: false
  }])

  function save() {
    if (bannerTab) return banners.replace(draft)
    if (mediaKind) {
      const changes = Object.fromEntries(Object.entries(draft).filter(([slug, image]) =>
        JSON.stringify(image) !== JSON.stringify(baseline[slug])))
      return saveCatalogueMedia(mediaKind, changes)
    }
    return content.update({ [contentKey]: draft })
  }

  return <>
    {mediaKind && <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-white p-3">
      <p className="muted">Save your edits, then place the exported file in <code className="break-all">storefront/src/data/</code> and rebuild the storefront.</p>
      <button className="button" type="button" disabled={dirty || mutation.busy || publishing.busy}
        onClick={() => publishing.run(async () => downloadJson(await exportStorefrontCatalogue(), 'storefront-catalogue.json'), 'Storefront catalogue exported.')}>
        <Download size={16} /> Export storefront catalogue
      </button>
    </div>}
    <form noValidate onSubmit={event => {
      event.preventDefault()
      mutation.run(
        save,
        label + ' saved.',
        saved => {
          const next = bannerTab || mediaKind ? saved : saved[contentKey]
          setBaseline(next); setDraft(next); onSaved(saved)
        }
      )
    }}>
      <FormSection title={label} action={bannerTab && <button className="button small" type="button" disabled={mutation.busy} onClick={addBanner}><Plus size={15} /> Add banner</button>}>
        {mediaKind && <CatalogueImages records={records} {...props} />}
        {bannerTab && <div className="grid gap-4">
          {draft.length ? draft.map(banner => <BannerForm key={banner.id} banner={banner} errors={mutation.errors} disabled={mutation.busy}
            onDelete={() => setPendingDelete(banner)} onChange={next => setDraft(previous => previous.map(item => item.id === next.id ? next : item))} />)
            : <EmptyState title="No banners">Add a banner to feature on your storefront.</EmptyState>}
        </div>}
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
