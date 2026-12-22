import { useEffect, useRef, useState } from 'react'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import Toggle from '../../components/Toggle.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { menu, products, sections as catalogueSections } from '../../services/index.js'
import { checkFields, clean } from '../../utils/validate.js'
import ProductPicker from '../collections/ProductPicker.jsx'
import MenuItemForm from './MenuItemForm.jsx'
import { readSectionLink, supportsSectionProducts, writeSectionLink } from './sectionLinks.js'

// "Offers", "Collections" and "Customization Banner" stay as fixed special
// presets — Offers is a computed price<mrp discount (not a stored tag),
// Collections/Customization Banner are special routes, neither is managed
// by the Sections catalogue (Catalogue > Sections). Every other preset is
// now generated from that catalogue instead of being hardcoded here, so
// creating/renaming/deleting a Section there is reflected here with no
// further code change.
const specialPresets = [
  { id: 'collections', label: 'Collections', link: '/collections' },
  { id: 'offers', label: 'Offers', link: '/shop?tag=offers' },
  { id: 'custom-banner', label: 'Customization Banner', link: '/custom' }
]

function sectionRows(savedLinks, tagSections) {
  const remaining = new Set(savedLinks)
  const tagPresets = [...tagSections].sort((a, b) => a.order - b.order).map(section => ({
    id: 'tag:' + section.slug, label: section.name, link: '/shop?tag=' + section.slug
  }))
  const presets = [...tagPresets, ...specialPresets].map(({ id, label, link }) => {
    const assigned = savedLinks.find(saved => saved.presetId === id)
    const matches = savedLinks.filter(saved => !saved.presetId && clean(saved.item.label).toLowerCase() === label.toLowerCase())
    const saved = assigned ?? (matches.length === 1 ? matches[0] : null)
    remaining.delete(saved)
    return { key: id, presetId: id, name: label, item: saved?.item ?? { label, link, order: 0, active: false } }
  })
  return presets.concat(Array.from(remaining, ({ item, presetId }) => ({ key: item._id, presetId, name: item.label, item })))
}

const load = () => Promise.all([menu.listBySection(), catalogueSections.list()])

export default function SectionManager() {
  const query = useQuery(load)
  const [draft, setDraft] = useState(null)
  const [linkToMove, setLinkToMove] = useState('')
  const selectedButton = useRef(null)
  const mutation = useMutation()
  const editing = draft !== null
  const { blocker } = useUnsaved(editing)

  useEffect(() => {
    if (!editing) selectedButton.current?.focus()
  }, [editing])

  function edit(row, button) {
    selectedButton.current = button
    mutation.setErrors({})
    const { link, productIds } = readSectionLink(row.item.link)
    setDraft({ ...row, item: { ...row.item, link }, productIds })
  }

  function rememberSection(entry) {
    const { _id } = entry.item
    query.replace(([previous, tagSections]) => [{
      menuLinks: previous.menuLinks.filter(item => item._id !== _id),
      sectionLinks: [...previous.sectionLinks.filter(saved => saved.item._id !== _id), entry]
        .sort((first, second) => first.item.order - second.item.order)
    }, tagSections])
  }

  function save(row, item, message, statusOnly = false) {
    return mutation.run(async () => {
      let changes = { _id: item._id, active: item.active }
      if (!statusOnly || !item._id) {
        const label = clean(item.label)
        const link = clean(item.link)
        const productIds = row.productIds ?? []
        checkFields({
          ...(!label && { label: 'Enter a label.' }),
          ...(!link && { link: 'Enter a link.' }),
          ...(link && productIds.length > 0 && !supportsSectionProducts(link) && {
            link: 'Use /shop or /collections for selected products, or clear the selection.'
          })
        })
        changes = { ...item, label, link: writeSectionLink(link, productIds), section: row.presetId || 'custom' }
      }
      const saved = await menu.save(changes)
      return { item: saved, presetId: saved.section === 'custom' ? null : saved.section }
    }, message, entry => {
      rememberSection(entry)
      setDraft(null)
    })
  }

  function toggle(row, active, button) {
    const item = { ...row.item, active }
    if (!item.link) {
      edit({ ...row, item }, button)
      return
    }
    return save(row, item, active ? 'Section link activated.' : 'Section link deactivated.', true)
  }

  function move(event, item) {
    event.preventDefault()
    if (!item) return
    return mutation.run(() => menu.save({ _id: item._id, section: 'custom' }), 'Link moved to Section.', saved => {
      rememberSection({ item: saved, presetId: null })
      setLinkToMove('')
    })
  }

  return <FormSection title="Section">
    <ScreenState query={query}>{([{ menuLinks, sectionLinks }, tagSections]) => <>
      <div className="space-y-6">
        <ul className="menu-section-options" aria-label="Storefront sections">
          {sectionRows(sectionLinks, tagSections).map(row => {
            const { link, productIds } = readSectionLink(row.item.link)
            return <li key={row.key} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <strong className="break-words">{row.name}</strong>
                {row.item.label !== row.name && <p className="break-words">{row.item.label}</p>}
                {link && <p className="break-all text-sm text-neutral-300">{link}</p>}
                {productIds.length > 0 && <p className="text-sm text-neutral-300">{productIds.length} selected</p>}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Toggle label={row.item.active ? 'Active' : 'Inactive'} accessibleLabel={`${row.name} active`}
                  checked={Boolean(row.item.active)} disabled={editing || mutation.busy}
                  onChange={(active, event) => toggle(row, active, event.currentTarget)} />
                <button type="button" className="button small" aria-label={'Edit ' + row.name} disabled={editing || mutation.busy}
                  onClick={event => edit(row, event.currentTarget)}>Edit</button>
              </div>
            </li>
          })}
        </ul>
        {editing && <MenuItemForm item={draft.item} itemType="section link" errors={mutation.errors} busy={mutation.busy} autoFocus
          onChange={item => setDraft({ ...draft, item })} onDiscard={() => setDraft(null)}
          onSave={item => save(draft, item, 'Section link saved.')}>
          {supportsSectionProducts(clean(draft.item.link)) || draft.productIds.length > 0
            ? <SectionProducts value={draft.productIds} onChange={productIds => setDraft({ ...draft, productIds })} disabled={mutation.busy} />
            : draft.presetId === 'custom-banner'
              ? null
              : <p className="muted">Use a /shop or /collections link to select products.</p>}
        </MenuItemForm>}
        {menuLinks.length > 0 && <form className="grid max-w-lg gap-2" onSubmit={event => move(event, menuLinks.find(item => item._id === linkToMove))}>
          <FormField label="Move existing link to Section">
            <Select value={linkToMove} disabled={editing || mutation.busy} onChange={event => setLinkToMove(event.target.value)}
              options={[{ value: '', label: 'Choose a saved link' }, ...menuLinks.map(item => ({
                value: item._id, label: `${item.label} (${item.link}) · Order ${item.order ?? 0}`
              }))]} />
          </FormField>
          <div><button type="submit" className="button" disabled={!linkToMove || editing || mutation.busy}>Move to Section</button></div>
        </form>}
      </div>
    </>}</ScreenState>
    <UnsavedDialog blocker={blocker} />
  </FormSection>
}

function SectionProducts({ value, onChange, disabled }) {
  const query = useQuery(products.list)

  return <ScreenState query={query}>{allProducts => <>
    <ProductPicker title="Products" products={allProducts.filter(product => product.status === 'published')}
      value={value} onChange={onChange} disabled={disabled} />
    <p className="muted">Only selected products in the storefront catalogue will appear. Leave the selection empty to use the section’s default results.</p>
  </>}</ScreenState>
}
