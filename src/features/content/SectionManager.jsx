import { useEffect, useRef, useState } from 'react'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import Toggle from '../../components/Toggle.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { menu, products } from '../../services/index.js'
import { checkFields, clean } from '../../utils/validate.js'
import ProductPicker from '../collections/ProductPicker.jsx'
import MenuItemForm from './MenuItemForm.jsx'
import { readSectionLink, supportsSectionProducts, writeSectionLink } from './sectionLinks.js'

const sections = [
  { id: 'new-arrivals', label: 'New Arrivals', link: '/shop?tag=new' },
  { id: 'best-sellers', label: 'Best Sellers', link: '/shop?tag=bestseller' },
  { id: 'trending-now', label: 'Trending Now', link: '/shop?tag=trending' },
  { id: 'featured-products', label: 'Featured Products', link: '/shop?tag=featured' },
  { id: 'collections', label: 'Collections', link: '/collections' },
  { id: 'limited-edition', label: 'Limited Edition', link: '/shop?tag=limited-edition' },
  { id: 'back-in-stock', label: 'Back in Stock', link: '/shop?tag=back-in-stock' },
  { id: 'offers', label: 'Offers', link: '/shop?tag=offers' }
]

function sectionRows(savedLinks) {
  const remaining = new Set(savedLinks)
  const presets = sections.map(({ id, label, link }) => {
    const assigned = savedLinks.find(saved => saved.presetId === id)
    const matches = savedLinks.filter(saved => !saved.presetId && clean(saved.item.label).toLowerCase() === label.toLowerCase())
    const saved = assigned ?? (matches.length === 1 ? matches[0] : null)
    remaining.delete(saved)
    return { key: id, presetId: id, name: label, item: saved?.item ?? { label, link, order: 0, active: false } }
  })
  return presets.concat(Array.from(remaining, ({ item, presetId }) => ({ key: item._id, presetId, name: item.label, item })))
}

export default function SectionManager() {
  const query = useQuery(menu.listBySection)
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
    query.replace(previous => ({
      menuLinks: previous.menuLinks.filter(item => item._id !== _id),
      sectionLinks: [...previous.sectionLinks.filter(saved => saved.item._id !== _id), entry]
        .sort((first, second) => first.item.order - second.item.order)
    }))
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
        changes = { ...item, label, link: writeSectionLink(link, productIds) }
      }
      let presetId = item._id ? menu.moveToSection(item._id, row.presetId) : row.presetId
      const saved = await menu.save(changes)
      if (!item._id) {
        try {
          presetId = menu.moveToSection(saved._id, presetId)
        } catch (error) {
          const { link, productIds } = readSectionLink(saved.link)
          setDraft({ ...row, item: { ...saved, link }, productIds })
          throw error
        }
      }
      return { item: saved, presetId }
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
    return mutation.run(() => ({ item, presetId: menu.moveToSection(item._id) }), 'Link moved to Section.', entry => {
      rememberSection(entry)
      setLinkToMove('')
    })
  }

  return <FormSection title="Section">
    <ScreenState query={query}>{({ menuLinks, sectionLinks }) => <>
      <div className="space-y-6">
        <ul className="menu-section-options" aria-label="Storefront sections">
          {sectionRows(sectionLinks).map(row => {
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
