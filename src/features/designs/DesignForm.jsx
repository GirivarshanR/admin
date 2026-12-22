import { useRef, useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import Modal from '../../components/Modal.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import UploadImageField from '../../components/UploadImageField.jsx'
import { useMutation, useUnsaved } from '../../components/useScreen.js'
import { designs } from '../../services/index.js'

export default function DesignForm({ onClose, onSaved }) {
  const [name, setName] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const created = useRef(null)
  const [discard, setDiscard] = useState(false)
  const mutation = useMutation()
  const dirty = Boolean(name || imageUrl)
  const { blocker } = useUnsaved(dirty)
  const close = () => dirty ? setDiscard(true) : onClose()
  const busy = mutation.busy || uploading

  return <>
    <Modal title="Add design" onClose={close} busy={mutation.busy}>
      <form noValidate onSubmit={event => {
        event.preventDefault()
        mutation.run(async () => {
          created.current ??= await designs.create({ name, imageUrl })
          return created.current
        }, 'Design added.', onSaved)
      }}>
        <fieldset className="grid gap-4" disabled={busy}>
          <FormField label="Design name" required error={mutation.errors.name}>
            <input value={name} disabled={Boolean(created.current)} onChange={event => setName(event.target.value)} />
          </FormField>
          <UploadImageField label="Design image" required value={imageUrl} error={mutation.errors.imageUrl}
            onChange={setImageUrl} onUploadingChange={setUploading} />
        </fieldset>
        <div className="form-actions">
          <button className="button" type="button" disabled={busy} onClick={close}>Close</button>
          <button className="button primary" type="submit" disabled={busy}>{mutation.busy ? 'Saving…' : 'Save design'}</button>
        </div>
      </form>
    </Modal>
    {discard && <ConfirmDialog title="Discard unsaved design?" label="Discard design" onCancel={() => setDiscard(false)} onConfirm={onClose} />}
    <UnsavedDialog blocker={blocker} />
  </>
}
