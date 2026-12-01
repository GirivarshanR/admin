import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import ImageField from '../../components/ImageField.jsx'
import Modal from '../../components/Modal.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useUnsaved } from '../../components/useScreen.js'
import { designs } from '../../services/index.js'

export default function DesignForm({ onClose, onSaved }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [image, setImage] = useState({ url: '', fileName: '' })
  const [discard, setDiscard] = useState(false)
  const mutation = useMutation()
  const dirty = Boolean(name || description || image.url || image.fileName)
  const { blocker } = useUnsaved(dirty)
  const close = () => dirty ? setDiscard(true) : onClose()

  return <>
    <Modal title="Add design" onClose={close} busy={mutation.busy}>
      <form noValidate onSubmit={event => {
        event.preventDefault()
        mutation.run(() => designs.create({
          name, description, imageUrl: image.url, imageFileName: image.fileName
        }), 'Design added.', onSaved)
      }}>
        <fieldset className="grid gap-4" disabled={mutation.busy}>
          <FormField label="Design name" required error={mutation.errors.name}>
            <input value={name} onChange={event => setName(event.target.value)} />
          </FormField>
          <FormField label="Description">
            <textarea value={description} onChange={event => setDescription(event.target.value)} />
          </FormField>
          <ImageField label="Design image" value={image} onChange={setImage} error={mutation.errors.imageUrl} />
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
