import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import Select from '../../components/Select.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import { makeId, SIZES } from '../../utils/validate.js'
import { suggestVariantSku } from '../../utils/sku.js'
import { variantImage } from '../../utils/variants.js'
import ProductGallery from './ProductGallery.jsx'
import ReorderList from '../../components/ReorderList.jsx'

export function blankVariant(id = makeId('variant')) {
  return { id, color: '', hex: '#141414', sku: '', stock: { S: 0, M: 0, L: 0, XL: 0 }, priceOverride: null, mrpOverride: null, images: [] }
}

// Matches the storefront's SWATCH_HEX (storefront/src/lib/swatches.js) so a
// newly chosen colour gets a swatch that actually looks like that colour,
// instead of staying at the colour-picker's default black until an admin
// remembers to also drag the swatch themselves.
export const STANDARD_COLOUR_HEX = {
  Black: '#141414', White: '#ffffff', Grey: '#9a9a9a', Cream: '#efe7d7', Beige: '#ddceb4',
  Olive: '#6b6f3c', Brown: '#6d4b32', Navy: '#20283f', Red: '#8f2225', Blue: '#2a3f7c',
  Green: '#2f6b3f', Maroon: '#6b1f2a', Orange: '#c1611a', Pink: '#d98ea8', Purple: '#5b3a74', Yellow: '#d9b02a',
}

const ADD_COLOUR = '__add_new_colour__'

export default function ProductVariants({ draft, colours, reservedSkus, errors, onChange }) {
  const [removing, setRemoving] = useState(null)
  const [newColorVariant, setNewColorVariant] = useState(null)
  const [newColorValue, setNewColorValue] = useState('')
  const { variants } = draft
  const reserved = new Set([...reservedSkus, ...variants.map(variant => variant.sku.trim().toUpperCase()).filter(Boolean)])
  const baseSku = draft.sku.trim().toUpperCase()

  return <FormSection title="Colour variants" action={<button className="button small" type="button"
    onClick={() => onChange([...variants, blankVariant()])}><Plus size={15} /> Add colour</button>}>
    <div className="grid gap-4">
      {errors.variants && <p className="field-error" role="alert">{errors.variants}</p>}
      {variants.length > 1 && <p className="muted">Drag the handle to reorder colours. The first colour is used first in the storefront.</p>}
      <ReorderList items={variants} getId={variant => variant.id} getLabel={variant => variant.color || 'colour'} onReorder={onChange}
        render={variant => {
        const index = variants.findIndex(item => item.id === variant.id)
        const title = variant.color || 'Colour ' + (index + 1)
        const setFields = fields => onChange(variants.map(row => row.id === variant.id ? { ...row, ...fields } : row))
        const set = (key, value) => setFields({ [key]: value })
        const chooseColor = color => {
          const fields = { color }
          // Only auto-fill the swatch while it still looks untouched (the
          // blank default, or whatever we last auto-filled for the previous
          // colour) — an admin who deliberately picked a custom shade keeps it.
          if (STANDARD_COLOUR_HEX[color] && (!variant.hex || variant.hex === STANDARD_COLOUR_HEX[variant.color] || variant.hex === blankVariant().hex)) {
            fields.hex = STANDARD_COLOUR_HEX[color]
          }
          setFields(fields)
        }
        const error = key => errors[variant.id + '.' + key]
        const suggestion = variant.sku ? '' : suggestVariantSku(baseSku, variant.color, index === 0, reserved)
        if (suggestion) reserved.add(suggestion)
        const image = variantImage(draft, variant)
        const colourOptions = [...new Set([variant.color, ...colours].filter(Boolean))]
        return <fieldset className="grid min-w-0 flex-1 gap-4 border-0 p-0">
          <legend className="px-2 font-semibold">{title}</legend>
          <div className="flex flex-wrap justify-end gap-1">
            <button className="icon-button" type="button" disabled={variants.length === 1} aria-label={'Remove colour ' + title}
              onClick={() => setRemoving(variant)}><Trash2 size={15} /></button>
          </div>
          <div className="form-grid">
            <FormField label="Colour" required error={error('color')}>
              <Select options={[{ value: '', label: 'Choose colour' }, ...colourOptions.map(color => ({ value: color, label: color })),
                { value: ADD_COLOUR, label: '+ Add new colour…' }]} value={variant.color}
                onChange={event => {
                  if (event.target.value === ADD_COLOUR) {
                    setNewColorVariant(variant.id)
                    setNewColorValue('')
                  } else {
                    setNewColorVariant(null)
                    chooseColor(event.target.value)
                  }
                }} />
              {newColorVariant === variant.id && <div className="flex items-center gap-2">
                <input autoFocus value={newColorValue} placeholder="e.g. Charcoal" aria-label="New colour name"
                  onChange={event => setNewColorValue(event.target.value)} />
                <button className="button small" type="button" disabled={!newColorValue.trim()}
                  onClick={() => { chooseColor(newColorValue.trim()); setNewColorVariant(null) }}>Add</button>
                <button className="button small" type="button" onClick={() => setNewColorVariant(null)}>Cancel</button>
              </div>}
            </FormField>
            <FormField label="Colour swatch" required error={error('hex')} hint="The exact colour shown to shoppers.">
              <input type="color" value={variant.hex || '#141414'} onChange={event => set('hex', event.target.value)} />
            </FormField>
            <FormField label="Variant SKU" error={error('sku')} hint={suggestion ? 'Automatic SKU ' + suggestion : 'Leave blank to generate a SKU.'}>
              <input value={variant.sku} placeholder={suggestion} onChange={event => set('sku', event.target.value)} />
            </FormField>
            <FormField label="Price override (Rs)" error={error('priceOverride')} hint="Blank uses the product price.">
              <input type="number" min=".01" step=".01" value={variant.priceOverride ?? ''} placeholder={draft.price}
                onChange={event => set('priceOverride', event.target.value || null)} />
            </FormField>
            <FormField label="MRP override (Rs)" error={error('mrpOverride')} hint="Blank uses the product MRP.">
              <input type="number" min=".01" step=".01" value={variant.mrpOverride ?? ''} placeholder={draft.mrp}
                onChange={event => set('mrpOverride', event.target.value || null)} />
            </FormField>
          </div>
          <div className="form-grid four">{SIZES.map(size => <FormField key={size} label={'Size ' + size} required error={error(size)}>
            <input type="number" min="0" step="1" value={variant.stock[size]}
              onChange={event => set('stock', { ...variant.stock, [size]: event.target.value })} />
          </FormField>)}</div>
          <div className="grid gap-2">
            <h3>Colour photos</h3>
            {!variant.images.some(photo => photo.url) && image && <ImagePreview src={image} alt={title + ' shared product photo'} />}
            <ProductGallery images={variant.images} error={error('images')} addLabel="Add colour photo"
              emptyText="Uses the shared product gallery when you leave this gallery empty." onChange={images => set('images', images)} />
          </div>
        </fieldset>
      }} />
    </div>
    {removing && <ConfirmDialog title="Remove this colour?" label="Remove colour" onCancel={() => setRemoving(null)}
      onConfirm={() => { onChange(variants.filter(variant => variant.id !== removing.id)); setRemoving(null) }}>
      <p>{removing.color || 'This colour'} will be removed when you save the product.</p>
    </ConfirmDialog>}
  </FormSection>
}
