import { useRef, useState } from 'react'
import ArtworkGallery from '../../components/ArtworkGallery.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import Modal from '../../components/Modal.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useUnsaved } from '../../components/useScreen.js'
import { designs } from '../../services/index.js'
import { artworkFiles, saveArtwork } from '../../services/browserArtwork.js'

export default function DesignForm({ onClose, onSaved }) {
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [images, setImages] = useState([])
  const [fileError, setFileError] = useState('')
  const created = useRef(null)
  const [discard, setDiscard] = useState(false)
  const mutation = useMutation()
  const dirty = Boolean(name || url || images.length)
  const { blocker } = useUnsaved(dirty)
  const close = () => dirty ? setDiscard(true) : onClose()

  return <>
    <Modal title="Add design" onClose={close} busy={mutation.busy}>
      <form noValidate onSubmit={event => {
        event.preventDefault()
        mutation.run(async () => {
          created.current ??= await designs.create({ name, imageUrl: url, imageFileName: images[0]?.name })
          if (images.length) await saveArtwork('design:' + created.current.id, images)
          return created.current
        }, 'Design added.', onSaved)
      }}>
        <fieldset className="grid gap-4" disabled={mutation.busy}>
          <FormField label="Design name" required error={mutation.errors.name}>
            <input value={name} disabled={Boolean(created.current)} onChange={event => setName(event.target.value)} />
          </FormField>
          <FormField label="Image URL" error={mutation.errors.imageUrl}>
            <input value={url} disabled={Boolean(created.current)} onChange={event => setUrl(event.target.value)} />
          </FormField>
          <FormField label="Design images" error={fileError} hint="JPG or PNG, up to 2 MB each. Uploaded images are saved in this browser.">
            <input type="file" multiple accept="image/jpeg,image/png" onChange={event => {
              try {
                setImages([...images, ...artworkFiles(event.target.files, 2)])
                setFileError('')
              } catch (error) { setFileError(error.message) }
              event.target.value = ''
            }} />
          </FormField>
          {images.length > 0 && <ArtworkGallery images={images} onRemove={index => setImages(images.filter((_, position) => position !== index))} />}
        </fieldset>
        <div className="form-actions">
          <button className="button" type="button" disabled={mutation.busy} onClick={close}>Close</button>
          <button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Save design'}</button>
        </div>
      </form>
    </Modal>
    {discard && <ConfirmDialog title="Discard unsaved design?" label="Discard design" onCancel={() => setDiscard(false)} onConfirm={onClose} />}
    <UnsavedDialog blocker={blocker} />
  </>
}
