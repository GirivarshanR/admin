import FormField from '../../components/FormField.jsx'
import Select from '../../components/Select.jsx'
import { SIZES } from '../../utils/validate.js'

export default function RequestOrderFields({ details, catalogue, requestedColour, errors, disabled, onChange }) {
  const product = catalogue.find(item => item.id === details.productId)
  const variant = product?.variants.find(item => item.id === details.variantId)
  const delivery = details.fulfilment === 'delivery'
  const field = (name, label, props = {}, errorKey = name) => <FormField label={label} required={props.required} error={errors[errorKey]}>
    <input value={details[name]} onChange={event => onChange({ [name]: event.target.value })} {...props} />
  </FormField>
  const select = (name, label, options, errorKey, onSelect = value => onChange({ [name]: value })) => <FormField label={label} required error={errors[errorKey]}>
    <Select options={options} value={details[name]} onChange={event => onSelect(event.target.value)} />
  </FormField>

  function chooseProduct(productId) {
    const next = catalogue.find(item => item.id === productId)
    const colour = next?.variants.find(item => item.color === requestedColour) ?? (next?.variants.length === 1 ? next.variants[0] : null)
    onChange({ productId, variantId: colour?.id ?? '' })
  }

  return <fieldset className="form-grid" disabled={disabled}>
    {field('customer', 'Customer name', { required: true, maxLength: 160 })}
    {field('phone', 'Phone', { type: 'tel', required: delivery, maxLength: 20 })}
    {select('productId', 'Product', [{ value: '', label: 'Choose a product' }, ...catalogue.map(item => ({
      value: item.id, label: item.name + ' · ' + item.sku
    }))], 'items.0.productId', chooseProduct)}
    {select('variantId', 'Colour', [{ value: '', label: 'Choose a colour' }, ...(product?.variants ?? []).map(item => ({
      value: item.id, label: item.color
    }))], 'items.0.variantId')}
    {select('size', 'Size', [{ value: '', label: 'Choose a size' }, ...SIZES.map(size => ({
      value: size, label: variant ? size + ' · ' + variant.stock[size] + ' in stock' : size
    }))], 'items.0.size')}
    {field('qty', 'Quantity', { type: 'number', min: 1, max: 10000, step: 1, required: true }, 'items.0.qty')}
    {field('price', 'Unit price (Rs)', { type: 'number', min: 0, step: '.01', required: true }, 'items.0.price')}
    {select('fulfilment', 'Fulfilment', [{ value: 'delivery', label: 'Delivery' }, { value: 'pickup', label: 'Pickup' }], 'fulfilment')}
    {delivery && <>
      {field('city', 'City', { required: true, maxLength: 100 })}
      {field('shipping', 'Shipping (Rs)', { type: 'number', min: 0, step: '.01' })}
      <FormField label="Shipping address" required error={errors.address} className="col-span-full">
        <textarea maxLength={500} value={details.address} onChange={event => onChange({ address: event.target.value })} />
      </FormField>
    </>}
  </fieldset>
}
