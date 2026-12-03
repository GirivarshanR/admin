import { useState } from 'react'
import { Download } from 'lucide-react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved, useUrlFilters } from '../../components/useScreen.js'
import { collections, content, exportStorefrontCatalogue, saveCatalogueMedia } from '../../services/index.js'
import { catalogueMediaKeys } from '../../utils/catalogueImages.js'
import { downloadJson } from '../../utils/downloadJson.js'
import HeroBannerManager from './HeroBannerManager.jsx'
import TopBarManager from './TopBarManager.jsx'
import MenuManager from './MenuManager.jsx'
import CategoryContentManager from './CategoryContentManager.jsx'
import PageEditor from './PageEditor.jsx'
import FaqEditor from './FaqEditor.jsx'
import CatalogueImages from './CatalogueImages.jsx'

const tabs = [
  ['banners', 'Hero banners', 'banners'], ['categories', 'Categories', catalogueMediaKeys.categories],
  ['collections', 'Collections', catalogueMediaKeys.collections], ['top-bar', 'Top bar', 'topBar'], ['menu', 'Menu', 'menu'],
  ['pages', 'Pages', 'pages'], ['faq', 'FAQ', 'faq']
]
const load = () => Promise.all([content.get(), collections.list()])

export default function ContentManager() {
  const filters = useUrlFilters()
  const [active, label, key] = tabs.find(([slug]) => slug === filters.get('tab')) ?? tabs[0]
  const mediaKind = active === 'collections' ? active : null

  return <ScreenState query={query}>{([bannerData, contentData, collectionRows]) => <>
  return <>
    <div className="section-intro"><p>Edit banners, catalogue images, navigation, policy pages, and FAQ.</p></div>
  return <ScreenState query={query}>{([contentData, collectionRows]) => <>
    <div className="section-intro"><p>Edit hero banners, catalogue images, navigation, policy pages, and FAQ.</p></div>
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
    {active === 'banners' ? <HeroBannerManager /> : active === 'categories' ? <CategoryContentManager /> : key === 'topBar' ? <TopBarManager /> : key === 'menu' ? <MenuManager /> : <ContentEditor key={active} contentKey={key} label={label}
      value={contentData[key]} mediaKind={mediaKind} records={collectionRows}
      onSaved={saved => query.replace(([previousContent, ...catalogue]) => [
        mediaKind ? { ...previousContent, [key]: saved } : saved,
        ...catalogue
      ])} />
  }</ScreenState>
}

function ContentEditor({ contentKey, label, value, mediaKind, records, onSaved }) {
  const [draft, setDraft] = useState(value)
  const [baseline, setBaseline] = useState(value)
  const mutation = useMutation()
  const publishing = useMutation()
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  const guard = useUnsaved(dirty)
  const props = { value: draft, onChange: setDraft, errors: mutation.errors, disabled: mutation.busy }

  function save() {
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
          const next = mediaKind ? saved : saved[contentKey]
          setBaseline(next); setDraft(next); onSaved(saved)
        }
      )
    }}>
      <FormSection title={label}>
        {mediaKind && <CatalogueImages records={records} {...props} />}
        {contentKey === 'pages' && <PageEditor {...props} />}
        {contentKey === 'faq' && <FaqEditor {...props} />}
        <div className="form-actions"><button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Save ' + (label === 'FAQ' ? label : label.toLowerCase())}</button></div>
      </FormSection>
    </form>
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
