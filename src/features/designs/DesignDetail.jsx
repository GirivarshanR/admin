import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import ArtworkCard from '../../components/ArtworkCard.jsx'
import ArtworkLightbox from '../../components/ArtworkLightbox.jsx'
import FormSection from '../../components/FormSection.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import UploadImageField from '../../components/UploadImageField.jsx'
import { useMutation, useQuery } from '../../components/useScreen.js'
import { displayDesignId, loadDesignNumbers } from '../../services/adminDetails.js'
import { readArtwork, saveArtwork } from '../../services/browserArtwork.js'
import { apiUpload, downloadableAssetUrl, resolveAssetUrl } from '../../services/api.js'
import { designs } from '../../services/index.js'

export default function DesignDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  // One-time read: picks up an image still sitting in this browser's
  // IndexedDB from before designs moved to server-side storage, so a design
  // created pre-fix isn't stranded once migrated below.
  const load = useCallback(() => Promise.all([designs.get(id), loadDesignNumbers(), readArtwork('design:' + id)]), [id])
  const query = useQuery(load)
  const mutation = useMutation()
  const migratedId = useRef(null)
  const [lightbox, setLightbox] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [loadedDesign, , loadedLegacyFiles] = query.data ?? []

  useEffect(() => {
    if (!loadedDesign || loadedDesign.imageUrl || !loadedLegacyFiles?.length || migratedId.current === id) return
    migratedId.current = id
    mutation.run(async () => {
      const { url } = await apiUpload('/api/uploads', loadedLegacyFiles[0].file)
      await designs.update(id, { imageUrl: url })
      await saveArtwork('design:' + id, [])
      return url
    }, 'Moved the locally stored image to the server.', url => query.replace(([record, numbers]) => [{ ...record, imageUrl: url }, numbers, []]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedDesign, loadedLegacyFiles, id])

  return <ScreenState query={query}>{([design, numbers, legacyFiles]) => {
    if (!design) return <NotFound title="Design not found" back="/designs" label="Back to designs" />
    const legacyPending = !design.imageUrl && legacyFiles.length > 0
    const extraImages = design.images || []
    const primaryCount = design.imageUrl ? 1 : 0

    const files = [
      ...(design.imageUrl ? [{ url: resolveAssetUrl(design.imageUrl), name: design.name, downloadUrl: downloadableAssetUrl(design.imageUrl) }] : []),
      ...extraImages.map((image, i) => ({
        url: resolveAssetUrl(image.url), name: image.name || design.name + ' ' + (i + 2), downloadUrl: downloadableAssetUrl(image.url)
      }))
    ]

    function updateImages(next, message) {
      mutation.run(() => designs.update(id, { images: next }), message,
        () => query.replace(([record, recordNumbers, legacy]) => [{ ...record, images: next }, recordNumbers, legacy]))
    }

    return <div className="grid gap-4">
      <FormSection title={design.name} action={<div className="flex items-center gap-2">
        <Link className="button" to={'/products?design=' + encodeURIComponent(id)}>Linked products</Link>
        <button className="button" type="button" onClick={() => setConfirmDelete(true)}><Trash2 size={15} /> Delete</button>
      </div>}>
        <p>Design ID <strong>{displayDesignId(id, numbers)}</strong></p>
      </FormSection>
      <FormSection title="Design images">
        {legacyPending && <p className="muted">Moving the locally stored image to the server…</p>}
        {files.length > 0 && <div className="artwork-grid mb-3">
          {files.map((file, i) => <ArtworkCard key={file.url} file={file} label={file.name}
            onOpen={() => setLightbox(i)}
            onRemove={i >= primaryCount ? () => updateImages(extraImages.filter((_, index) => index !== i - primaryCount), 'Image removed.') : undefined} />)}
        </div>}
        <UploadImageField label={design.imageUrl ? 'Replace design image' : 'Design image'} required
          value={design.imageUrl || ''}
          error={mutation.errors.imageUrl}
          onChange={imageUrl => mutation.run(
            () => designs.update(id, { imageUrl }),
            'Image updated.',
            () => query.replace(([record, recordNumbers, legacy]) => [{ ...record, imageUrl }, recordNumbers, legacy])
          )} />
        <UploadImageField label="Add another image" value=""
          onChange={url => updateImages([...extraImages, { url, name: '' }], 'Image added.')} />
      </FormSection>
      {lightbox != null && <ArtworkLightbox files={files} index={lightbox} onClose={() => setLightbox(null)} onNavigate={setLightbox} />}
      {confirmDelete && <ConfirmDialog title="Delete design?" label="Delete design" busy={mutation.busy} onCancel={() => setConfirmDelete(false)}
        onConfirm={() => mutation.run(() => designs.remove(id), 'Design deleted.', () => navigate('/designs'))}>
        <p>Permanently delete <strong>{design.name}</strong>? This cannot be undone.</p>
        <p className="muted">A design linked to a product cannot be deleted.</p>
      </ConfirmDialog>}
    </div>
  }}</ScreenState>
}
