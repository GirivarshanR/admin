import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import DesignReference from '../../components/DesignReference.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import TableScroll from '../../components/TableScroll.jsx'
import { useQuery } from '../../components/useScreen.js'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import { loadDesignNumbers } from '../../services/adminDetails.js'
import { categories, collections, products } from '../../services/index.js'
import { money } from '../../utils/money.js'
import { SIZES } from '../../utils/validate.js'
import { variantImage, variantMrp, variantPrice } from '../../utils/variants.js'

export default function ProductDetail() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([products.get(id), categories.list(), collections.list(), loadDesignNumbers()]), [id])
  const query = useQuery(load)
  return <ScreenState query={query}>{([product, groups, allCollections, numbers]) => product ? <div className="grid gap-4">
    <PageAction><Link className="button primary" to={'/products/' + encodeURIComponent(id) + '/edit'}>Edit product</Link></PageAction>
    <FormSection title={product.name} action={<StatusBadge status={product.status} />}>
      <dl className="detail-values">
        <div><dt>Product ID</dt><dd>{id}</dd></div>
        <div><dt>SKU</dt><dd>{product.sku}</dd></div>
        <div><dt>Category</dt><dd>{groups.find(group => group.slug === product.category)?.name || product.category || '—'}</dd></div>
        <div><dt>Design ID</dt><dd><DesignReference id={product.designId} numbers={numbers} /></dd></div>
        <div><dt>Collections</dt><dd>{allCollections.filter(collection => collection.productIds.includes(id)).map(collection => collection.name).join(', ') || '—'}</dd></div>
      </dl>
      {product.description && <p className="mt-3 whitespace-pre-wrap">{product.description}</p>}
    </FormSection>
    <FormSection title="Available colours">
      <TableScroll label="Available colours">
        <table>
          <thead><tr>{['Image', 'Colour', 'SKU', 'Price', 'MRP', ...SIZES].map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
          <tbody>{product.variants.map(variant => <tr key={variant.id}>
            <td><ImagePreview src={variantImage(product, variant)} alt="" /></td>
            <td>{variant.color}</td><td>{variant.sku}</td><td>{money(variantPrice(product, variant))}</td><td>{money(variantMrp(product, variant))}</td>
            {SIZES.map(size => <td key={size}>{variant.stock[size]}</td>)}
          </tr>)}</tbody>
        </table>
      </TableScroll>
    </FormSection>
  </div> : <NotFound title="Product not found" back="/products" label="Back to products" />}</ScreenState>
}
