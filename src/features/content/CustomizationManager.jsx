import { useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import CustomizationImageField from '../../components/CustomizationImageField.jsx'
import CustomizationPreviewImagesField from '../../components/CustomizationPreviewImagesField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { EmptyState } from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import Toggle from '../../components/Toggle.jsx'
import { useMutation, useQuery } from '../../components/useScreen.js'
import { categories, customOptions } from '../../services/index.js'
import { SIZES } from '../../utils/validate.js'
import { slugify, uniqueValue } from '../../utils/slug.js'

// The storefront's shared colour palette (lib/swatches.js) and the product
// form's standardColours, plus the catalogue's standard sizes — picking one
// of these renders as a real swatch/size button everywhere else in the app.
// An admin can still type an "extra" one beyond these lists for a category
// that needs something different; it just won't have a matching swatch.
const COLORS = [
  'Beige', 'Black', 'Blue', 'Brown', 'Cream', 'Green', 'Grey', 'Maroon',
  'Navy', 'Olive', 'Orange', 'Pink', 'Purple', 'Red', 'White', 'Yellow'
]

const load = () => Promise.all([categories.list(), customOptions.list()])

export default function CustomizationManager() {
  const query = useQuery(load)
  const addMutation = useMutation()
  const [addingSlug, setAddingSlug] = useState('')
  const [extraCategory, setExtraCategory] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  return <FormSection title="Custom page">
    <div className="section-intro">
      <p>Choose which garment categories customers can upload a custom design for on the storefront's /custom page,
        and which colours and sizes are offered for each. Every change below saves immediately.
        A category stays hidden from /custom until it's added and enabled here — each submission is then instantly
        turned into an order, priced from that category's Default price (set under Catalogue → Categories).</p>
    </div>
    <ScreenState query={query}>{([categoryRows, savedRows]) => {
      // Rows saved before categoryName existed on the model have none in the
      // database — backfill it from the real catalogue category so re-saving
      // one doesn't fail for a "missing name".
      const optionRows = savedRows.map((row) => row.categoryName
        ? row
        : { ...row, categoryName: categoryRows.find((c) => c.slug === row.categorySlug)?.name ?? row.categorySlug })
      const remaining = categoryRows.filter((c) => !optionRows.some((row) => row.categorySlug === c.slug))

      function addRow(categorySlug, categoryName) {
        return addMutation.run(
          () => customOptions.save(categorySlug, { categoryName, enabled: false, colors: [], sizes: [] }),
          null,
          (saved) => query.replace(([rows, options]) => [rows, [...options, saved]]),
        )
      }

      function addFromCatalogue() {
        if (!addingSlug) return
        const category = categoryRows.find((c) => c.slug === addingSlug)
        addRow(addingSlug, category?.name ?? addingSlug).then((saved) => { if (saved) setAddingSlug('') })
      }

      function addExtraCategory() {
        const name = extraCategory.trim()
        if (!name) return
        const taken = new Set(optionRows.map((row) => row.categorySlug))
        addRow(uniqueValue(slugify(name), taken), name).then((saved) => { if (saved) setExtraCategory('') })
      }

      function updateRow(saved) {
        query.replace(([rows, options]) => [
          rows,
          options.map((option) => (option.categorySlug === saved.categorySlug ? saved : option)),
        ])
      }

      async function confirmDelete() {
        setDeleting(true)
        try {
          await customOptions.remove(pendingDelete.categorySlug)
          query.replace(([rows, options]) => [rows, options.filter((row) => row.categorySlug !== pendingDelete.categorySlug)])
          setPendingDelete(null)
        } finally {
          setDeleting(false)
        }
      }

      return <>
        <div className="flex flex-wrap items-end gap-2 mb-2">
          <Select
            value={addingSlug}
            disabled={!remaining.length || addMutation.busy}
            onChange={(event) => setAddingSlug(event.target.value)}
            options={[{ value: '', label: remaining.length ? 'Choose a category to add' : 'All categories added' },
              ...remaining.map((c) => ({ value: c.slug, label: c.name }))]}
          />
          <button type="button" className="button" disabled={!addingSlug || addMutation.busy} onClick={addFromCatalogue}>
            <Plus size={15} /> {addMutation.busy ? 'Adding…' : 'Add category'}
          </button>
        </div>
        <div className="flex flex-wrap items-end gap-2 mb-4">
          <input type="text" className="max-w-xs" placeholder="Or type an extra category name" value={extraCategory} disabled={addMutation.busy}
            onChange={(event) => setExtraCategory(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addExtraCategory() } }} />
          <button type="button" className="button shrink-0" disabled={!extraCategory.trim() || addMutation.busy} onClick={addExtraCategory}>
            <Plus size={15} /> {addMutation.busy ? 'Adding…' : 'Add extra category'}
          </button>
        </div>

        {optionRows.length ? <div className="grid gap-4">
          {optionRows.map((row) => (
            <CategoryOptionCard key={row._id ?? row.categorySlug} row={row}
              onSaved={updateRow} onDelete={() => setPendingDelete(row)} />
          ))}
        </div> : <EmptyState title="No categories added yet">Add a category above to offer it on the storefront's custom design page.</EmptyState>}

        {pendingDelete && <ConfirmDialog title={'Remove ' + pendingDelete.categoryName + '?'}
          label="Remove category" busy={deleting} onCancel={() => setPendingDelete(null)} onConfirm={confirmDelete}>
          <p>This category will no longer be offered on the storefront's /custom page.</p>
        </ConfirmDialog>}
      </>
    }}</ScreenState>
  </FormSection>
}

function CategoryOptionCard({ row, onSaved, onDelete }) {
  const [addColor, setAddColor] = useState('')
  const [extraColor, setExtraColor] = useState('')
  const [addSize, setAddSize] = useState('')
  const [extraSize, setExtraSize] = useState('')
  const [priceDraft, setPriceDraft] = useState(row.price ?? '')
  const mutation = useMutation()
  const remainingColors = COLORS.filter((value) => !row.colors.includes(value))
  const remainingSizes = SIZES.filter((value) => !row.sizes.includes(value))

  function persist(next) {
    return mutation.run(() => customOptions.save(row.categorySlug, next), null, onSaved)
  }

  function addValue(key, value, reset) {
    const clean = value.trim()
    if (!clean || row[key].includes(clean)) return
    persist({ ...row, [key]: [...row[key], clean] }).then((saved) => { if (saved) reset('') })
  }

  function removeValue(key, value) {
    persist({ ...row, [key]: row[key].filter((v) => v !== value) })
  }

  return (
    <article className="rounded-lg border border-border">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border-b border-border bg-surface px-4 py-2">
        <h3>{row.categoryName}</h3>
        <div className="flex items-center gap-3">
          <Toggle label={row.enabled ? 'Enabled' : 'Disabled'} accessibleLabel={row.categoryName + ' enabled for customization'}
            checked={row.enabled} disabled={mutation.busy}
            onChange={(enabled) => persist({ ...row, enabled })} />
          <button className="icon-button subtle" type="button" aria-label={'Remove ' + row.categoryName}
            disabled={mutation.busy} onClick={onDelete}><Trash2 size={16} /></button>
        </div>
      </div>
      <div className="grid gap-4 p-3">
        <CustomizationImageField
          value={row.imageUrl}
          fileName={row.imageFileName}
          disabled={mutation.busy}
          onUpload={async (file, replace) => {
            const saved = await customOptions.uploadImage(row.categorySlug, file, replace)
            onSaved({ ...row, ...saved })
          }}
          onRemove={async () => {
            await customOptions.removeImage(row.categorySlug)
            onSaved({ ...row, imageUrl: '', imageFileName: '' })
          }}
        />
        <CustomizationPreviewImagesField
          categorySlug={row.categorySlug}
          colors={row.colors}
          value={row.colorPreviewImages}
          disabled={mutation.busy}
          onChange={colorPreviewImages => onSaved({ ...row, colorPreviewImages })}
        />
        <label className="grid gap-1 max-w-xs">
          <span className="font-bold">Custom order price (Rs)</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={priceDraft}
            disabled={mutation.busy}
            placeholder="Uses category price if blank"
            onChange={(event) => setPriceDraft(event.target.value)}
            onBlur={() => {
              const nextPrice = priceDraft === '' ? null : priceDraft
              if (String(row.price ?? '') !== String(nextPrice ?? '')) persist({ ...row, price: nextPrice })
            }}
          />
          <small className="muted">This price is used for custom orders in the cart and checkout.</small>
        </label>
        <ChipGroup label="Colours" values={row.colors} error={mutation.errors.colors} disabled={mutation.busy}
          onRemove={(v) => removeValue('colors', v)} />
        <div className="flex flex-wrap items-end gap-2">
          <Select value={addColor} disabled={!remainingColors.length || mutation.busy}
            onChange={(event) => setAddColor(event.target.value)}
            options={[{ value: '', label: remainingColors.length ? 'Choose a colour' : 'All colours added' },
              ...remainingColors.map((value) => ({ value, label: value }))]} />
          <button type="button" className="button small shrink-0" disabled={!addColor || mutation.busy}
            onClick={() => addValue('colors', addColor, setAddColor)}><Plus size={14} /> Add colour</button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <input type="text" className="max-w-xs" placeholder="Or type an extra colour" value={extraColor} disabled={mutation.busy}
            onChange={(event) => setExtraColor(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addValue('colors', extraColor, setExtraColor) } }} />
          <button type="button" className="button small shrink-0" disabled={!extraColor.trim() || mutation.busy}
            onClick={() => addValue('colors', extraColor, setExtraColor)}><Plus size={14} /> Add extra colour</button>
        </div>

        <ChipGroup label="Sizes" values={row.sizes} error={mutation.errors.sizes} disabled={mutation.busy}
          onRemove={(v) => removeValue('sizes', v)} />
        <div className="flex flex-wrap items-end gap-2">
          <Select value={addSize} disabled={!remainingSizes.length || mutation.busy}
            onChange={(event) => setAddSize(event.target.value)}
            options={[{ value: '', label: remainingSizes.length ? 'Choose a size' : 'All sizes added' },
              ...remainingSizes.map((value) => ({ value, label: value }))]} />
          <button type="button" className="button small shrink-0" disabled={!addSize || mutation.busy}
            onClick={() => addValue('sizes', addSize, setAddSize)}><Plus size={14} /> Add size</button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <input type="text" className="max-w-xs" placeholder="Or type an extra size" value={extraSize} disabled={mutation.busy}
            onChange={(event) => setExtraSize(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addValue('sizes', extraSize, setExtraSize) } }} />
          <button type="button" className="button small shrink-0" disabled={!extraSize.trim() || mutation.busy}
            onClick={() => addValue('sizes', extraSize, setExtraSize)}><Plus size={14} /> Add extra size</button>
        </div>
        {mutation.busy && <p className="muted">Saving…</p>}
      </div>
    </article>
  )
}

function ChipGroup({ label, values, error, disabled, onRemove }) {
  return (
    <div className="grid gap-2">
      <span className="font-bold">{label}</span>
      {error && <small className="field-error">{error}</small>}
      {values.length ? <ul className="flex flex-wrap gap-2">
        {values.map((value) => (
          <li key={value} className="flex items-center gap-1 rounded-full border border-border px-3 py-1 text-sm">
            {value}
            <button type="button" className="icon-button subtle" aria-label={'Remove ' + value} disabled={disabled} onClick={() => onRemove(value)}>
              <X size={13} />
            </button>
          </li>
        ))}
      </ul> : <p className="muted">None added yet.</p>}
    </div>
  )
}
