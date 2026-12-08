import { useState } from 'react'
import FormSection from '../../components/FormSection.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { pages } from '../../services/index.js'
import PageEditor from './PageEditor.jsx'

export default function PagesManager() {
  const query = useQuery(pages.get)
  return <ScreenState query={query}>{saved => <PagesEditor key={JSON.stringify(saved)} saved={saved} onSaved={result => query.replace(() => result)} />}</ScreenState>
}

function PagesEditor({ saved, onSaved }) {
  const [draft, setDraft] = useState(saved)
  const [baseline, setBaseline] = useState(saved)
  const mutation = useMutation()
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  const guard = useUnsaved(dirty)

  return <>
    <form noValidate onSubmit={event => {
      event.preventDefault()
      mutation.run(() => pages.update(draft), 'Pages saved.', result => {
        setBaseline(result); setDraft(result); onSaved(result)
      })
    }}>
      <FormSection title="Pages">
        <PageEditor value={draft} onChange={setDraft} errors={mutation.errors} />
        <div className="form-actions">
          <button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : 'Save pages'}</button>
        </div>
      </FormSection>
    </form>
    <UnsavedDialog blocker={guard.blocker} />
  </>
}
