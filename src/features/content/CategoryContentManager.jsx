import { useState } from 'react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import ReorderList from '../../components/ReorderList.jsx'
import Toggle from '../../components/Toggle.jsx'
import { useAdminLayout } from '../../layouts/AdminLayout.jsx'
import { useQuery } from '../../components/useScreen.js'
import { categories, categoryContent } from '../../services/index.js'
import UploadImageField from '../../components/UploadImageField.jsx'

const load = () => Promise.all([categories.list(), categoryContent.list()])

// Every catalog category must appear here, even before it has a content row
// of its own — draft rows (no _id yet) are created on first save.
function mergeRows(catalogRows, contentRows) {
  const bySlug = new Map(contentRows.map(row => [row.slug, row]))
  return catalogRows
    .map(category => bySlug.get(category.slug) ?? {
      name: category.name, slug: category.slug, imageUrl: '', order: category.order, active: true
    })
    .sort((a, b) => a.order - b.order)
}

export default function CategoryContentManager() {
  const query = useQuery(load)
  const { notify } = useAdminLayout()
  const [errorsBySlug, setErrorsBySlug] = useState({})

  return <FormSection title="Categories">
    <ScreenState query={query}>{([catalogRows, contentRows]) => {
      const rows = mergeRows(catalogRows, contentRows)

      async function save(row) {
        setErrorsBySlug(previous => ({ ...previous, [row.slug]: {} }))
        try {
          const result = await categoryContent.save(row)
          notify('Category saved.')
          query.replace(([previousCatalog, previousContent]) => [
            previousCatalog,
            [...previousContent.filter(item => item.slug !== result.slug), result]
          ])
          return result
        } catch (error) {
          setErrorsBySlug(previous => ({ ...previous, [row.slug]: error.fields ?? {} }))
          notify(error.message, 'error')
          throw error
        }
      }

      function reorder(nextRows) {
        const reordered = nextRows.map((row, index) => ({ ...row, order: index }))
        query.replace(([previousCatalog, previousContent]) => [
          previousCatalog,
          previousContent.map(item => {
            const next = reordered.find(row => row.slug === item.slug)
            return next ? { ...item, order: next.order } : item
          })
        ])
        Promise.all(reordered.map(row => categoryContent.save(row))).catch(error => notify(error.message, 'error'))
      }

      return rows.length ? <ReorderList items={rows} getId={row => row.slug} getLabel={row => row.name} onReorder={reorder}
        render={row => <CategoryContentRow row={row} errors={errorsBySlug[row.slug] ?? {}} onSave={save} />} />
        : <EmptyState title="No categories">Add a category on the catalogue's Categories page first.</EmptyState>
    }}</ScreenState>
  </FormSection>
}

function CategoryContentRow({ row, errors, onSave }) {
  const [draft, setDraft] = useState(row)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(row)

  async function save() {
    setSaving(true)
    // `order` is owned by drag/arrow reordering, not this row's own draft —
    // always save against the latest known order so an edit here can never
    // clobber a reorder that happened after this row last synced.
    try { await onSave({ ...draft, order: row.order }) } finally { setSaving(false) }
  }

  return <div className="grid gap-2 flex-1 min-w-0 py-2">
    <p className="font-bold">{row.name}</p>
    <UploadImageField value={draft.imageUrl} error={errors.imageUrl} onChange={imageUrl => setDraft(previous => ({ ...previous, imageUrl }))} />
    <Toggle label="Active" checked={draft.active} onChange={active => setDraft(previous => ({ ...previous, active }))} />
    <button className="button small justify-self-start" type="button" disabled={saving || !dirty} onClick={save}>
      {saving ? 'Saving…' : 'Save'}
    </button>
  </div>
}
