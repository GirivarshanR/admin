import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import ArtworkGallery from '../../components/ArtworkGallery.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import { useMutation, useQuery } from '../../components/useScreen.js'
import { displayDesignId, loadDesignNumbers } from '../../services/adminDetails.js'
import { artworkFiles, readArtwork, saveArtwork } from '../../services/browserArtwork.js'
import { designs } from '../../services/index.js'

export default function DesignDetail() {
  const { id } = useParams()
  const load = useCallback(() => Promise.all([designs.get(id), loadDesignNumbers(), readArtwork('design:' + id)]), [id])
  const query = useQuery(load)
  const mutation = useMutation()
  return <ScreenState query={query}>{([design, numbers, files]) => {
    if (!design) return <NotFound title="Design not found" back="/designs" label="Back to designs" />
    const images = [...(design.imageUrl ? [{ url: design.imageUrl, name: design.imageFileName || design.imageUrl.split('/').pop().split('?')[0] || design.name }] : []), ...files]
    return <div className="grid gap-4">
      <FormSection title={design.name} action={<Link className="button" to={'/products?design=' + encodeURIComponent(id)}>Linked products</Link>}>
        <p>Design ID <strong>{displayDesignId(id, numbers)}</strong></p>
      </FormSection>
      <FormSection title="Design images">
        <div className="grid gap-3">
          <ArtworkGallery images={images} />
          <FormField label="Add design images" hint="JPG or PNG, up to 2 MB each. Uploaded images are saved in this browser.">
            <input type="file" multiple accept="image/jpeg,image/png" disabled={mutation.busy} onChange={event => {
              const selected = Array.from(event.target.files)
              event.target.value = ''
              if (!selected.length) return
              mutation.run(async () => {
                const added = artworkFiles(selected, 2)
                const next = [...await readArtwork('design:' + id), ...added]
                await saveArtwork('design:' + id, next)
                return next
              }, 'Images added.', next => query.replace(([record, ids]) => [record, ids, next]))
            }} />
          </FormField>
        </div>
      </FormSection>
    </div>
  }}</ScreenState>
}
