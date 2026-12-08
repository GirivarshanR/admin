import { useState } from 'react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { faq } from '../../services/index.js'
import FaqEditor from './FaqEditor.jsx'

export default function FaqManager() {
  const query = useQuery(faq.list)
  return <ScreenState query={query}>{saved => <FaqEditorForm key={JSON.stringify(saved)} saved={saved} onSaved={result => query.replace(() => result)} />}</ScreenState>
}

function FaqEditorForm({ saved, onSaved }) {
  const [draft, setDraft] = useState(saved)
  const [baseline, setBaseline] = useState(saved)
  const mutation = useMutation()
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  const guard = useUnsaved(dirty)

  return <>
    <form noValidate onSubmit={event => {
      event.preventDefault()
      mutation.run(() => faq.replace(draft), 'FAQ saved.', result => {
        setBaseline(result); setDraft(result); onSaved(result)
      })
    }}>
      <FormSection title="FAQ">
        <FaqEditor value={draft} onChange={setDraft} errors={mutation.errors} disabled={mutation.busy} />
        <div className="form-actions">
          <button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Save FAQ'}</button>
        </div>
      </FormSection>
    </form>
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
