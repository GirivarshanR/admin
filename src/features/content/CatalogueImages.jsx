import CollectionImageField from '../../components/CollectionImageField.jsx'
import { EmptyState } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import Toggle from '../../components/Toggle.jsx'

export default function CatalogueImages({ records, value, onImageSynced, disabled, onToggleStatus, togglingStatus }) {
  if (!records.length) return <EmptyState title="No catalogue records">Create an entry in the catalogue to add its storefront image.</EmptyState>

  return <fieldset className="grid gap-3" disabled={disabled}>
    {[...records].sort((a, b) => a.order - b.order).map(record => {
      const image = value[record.slug]
      const active = record.status === 'active'
      return <article className="grid gap-4 rounded-lg border border-border p-4" key={record.slug}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3>{record.name}</h3>
          {onToggleStatus
            ? <Toggle label={active ? 'Active' : 'Inactive'} accessibleLabel={record.name + ' active'}
                checked={active} disabled={disabled || togglingStatus}
                onChange={checked => onToggleStatus(record.slug, checked ? 'active' : 'inactive')} />
            : <StatusBadge status={record.status} />}
        </div>
        <CollectionImageField slug={record.slug} name={record.name} value={image?.imageUrl ?? ''} disabled={disabled}
          onChange={url => onImageSynced(record.slug, { imageUrl: url, imageFileName: '' })} />
      </article>
    })}
  </fieldset>
}
