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
import SectionManager from './SectionManager.jsx'
import CategoryContentManager from './CategoryContentManager.jsx'
import FaqManager from './FaqManager.jsx'
import CustomizationManager from './CustomizationManager.jsx'
import CatalogueImages from './CatalogueImages.jsx'

const tabs = [
  ['banners', 'Hero banners', 'banners'], ['categories', 'Categories', catalogueMediaKeys.categories],
  ['collections', 'Collections', catalogueMediaKeys.collections], ['top-bar', 'Top bar', 'topBar'], ['menu', 'Menu', 'menu'],
  ['section', 'Section', 'section'], ['custom', 'Custom', 'custom'], ['faq', 'FAQ', 'faq']
]
const load = () => Promise.all([content.get(), collections.list()])

export default function ContentManager() {
  const filters = useUrlFilters()
  const [active, label, key] = tabs.find(([slug]) => slug === filters.get('tab')) ?? tabs[0]

  return <>
    <div className="section-intro"><p>Edit hero banners, catalogue images, navigation, and FAQ.</p></div>
    <nav className="content-tabs" aria-label="Storefront content sections">
      {tabs.map(([slug, text]) => <button key={slug} className="content-tab" aria-current={active === slug ? 'page' : undefined}
        type="button" onClick={() => { if (slug !== active) filters.put('tab', slug === 'banners' ? '' : slug) }}>{text}</button>)}
    </nav>
    {active === 'banners' ? <HeroBannerManager />
      : active === 'categories' ? <CategoryContentManager />
      : key === 'topBar' ? <TopBarManager />
      : key === 'menu' ? <MenuManager />
      : key === 'section' ? <SectionManager />
      : key === 'custom' ? <CustomizationManager />
      : key === 'faq' ? <FaqManager />
      : <ContentPanel key={active} active={active} contentKey={key} label={label} />}
  </>
}

function ContentPanel({ active, contentKey: key, label }) {
  const query = useQuery(load)
  const mediaKind = active === 'collections' ? active : null
  const toggleMutation = useMutation()

  function toggleStatus(slug, status) {
    toggleMutation.run(
      () => collections.update(slug, { status }),
      status === 'active' ? 'Collection set to active.' : 'Collection set to inactive.',
      saved => query.replace(([previousContent, previousCollections]) => [
        previousContent,
        previousCollections.map(row => (row.slug === saved.slug ? saved : row)),
      ]),
    )
  }

  return <ScreenState query={query}>{([contentData, collectionRows]) => <ContentEditor contentKey={key} label={label}
      value={contentData[key]} mediaKind={mediaKind} records={collectionRows}
      onToggleStatus={mediaKind ? toggleStatus : undefined} togglingStatus={toggleMutation.busy}
      onSaved={saved => query.replace(([previousContent, previousCollections]) => [
        mediaKind ? { ...previousContent, [key]: saved } : saved,
        previousCollections
      ])} />
  }</ScreenState>
}

function ContentEditor({ contentKey, label, value, mediaKind, records, onToggleStatus, togglingStatus, onSaved }) {
  const [draft, setDraft] = useState(value)
  const [baseline, setBaseline] = useState(value)
  const mutation = useMutation()
  const publishing = useMutation()
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  const guard = useUnsaved(dirty)

  // An uploaded/removed collection image is already persisted server-side by
  // its own dedicated endpoint (CollectionImageField) — this only keeps the
  // on-screen draft/baseline in sync so the unrelated "Save Collections"
  // button never goes dirty from an image change and re-sends stale media
  // over the generic saveCatalogueMedia RPC, which doesn't know about the
  // uploaded image id and would clobber it. Same immediate-mutation pattern
  // as toggleStatus above.
  function syncMedia(slug, patch) {
    setDraft(previous => ({ ...previous, [slug]: { ...previous[slug], ...patch } }))
    setBaseline(previous => ({ ...previous, [slug]: { ...previous[slug], ...patch } }))
  }

  function save() {
    if (mediaKind) {
      const changes = Object.fromEntries(Object.entries(draft).filter(([slug, image]) =>
        JSON.stringify(image) !== JSON.stringify(baseline[slug])))
      return saveCatalogueMedia(mediaKind, changes)
    }
    return content.update({ [contentKey]: draft })
  }

  return <>
    {mediaKind && <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-(--panel) p-4">
      <p className="muted">Saved edits go live on the storefront immediately — no export or rebuild needed. The button below is just for an offline backup/snapshot.</p>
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
        {mediaKind && <CatalogueImages records={records} value={draft} onImageSynced={syncMedia} disabled={mutation.busy}
          onToggleStatus={onToggleStatus} togglingStatus={togglingStatus} />}
        <div className="form-actions"><button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Save ' + (label === 'FAQ' ? label : label.toLowerCase())}</button></div>
      </FormSection>
    </form>
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
