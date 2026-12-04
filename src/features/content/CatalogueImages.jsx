import ImageField from '../../components/ImageField.jsx'
import { EmptyState } from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { cataloguePreviewUrl } from '../../utils/catalogueImages.js'

export default function CatalogueImages({ records, value, onChange, errors, disabled }) {
  if (!records.length) return <EmptyState title="No catalogue records">Create an entry in the catalogue to add its storefront image.</EmptyState>

  return <fieldset className="grid gap-3" disabled={disabled}>
    {[...records].sort((a, b) => a.order - b.order).map(record => {
      const image = value[record.slug]
      return <article className="grid gap-4 rounded-lg border border-border p-4" key={record.slug}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3>{record.name}</h3>
          <StatusBadge status={record.status} />
        </div>
        <ImageField label={record.name + ' image'} value={{ url: image?.imageUrl ?? '', fileName: image?.imageFileName ?? '' }}
          error={errors[record.slug]} resolvePreviewUrl={cataloguePreviewUrl} keepUrlOnUpload
          urlHint="Use an HTTPS URL or a path bundled with the storefront. Local uploads preview here."
          onChange={({ url, fileName }) => onChange(previous => ({ ...previous, [record.slug]: { imageUrl: url, imageFileName: fileName } }))} />
      </article>
    })}
  </fieldset>
}
