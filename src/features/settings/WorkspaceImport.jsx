import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import { useMutation } from '../../components/useScreen.js'
import { hasAdminAccess, useAdminSession } from '../auth/AdminSession.jsx'
import { exportBrowserData } from '../../services/index.js'
import { importWorkspace } from '../../services/operations.js'
import { downloadJson } from '../../utils/downloadJson.js'

const recordNames = { products: 'Products', categories: 'Categories', collections: 'Collections',
  designs: 'Designs', orders: 'Orders', returns: 'Returns', 'inventory-log': 'Stock adjustments' }

export default function WorkspaceImport({ onRefresh }) {
  const session = useAdminSession()
  const mutation = useMutation()
  const [preview, setPreview] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [issue, setIssue] = useState('')
  const canImport = hasAdminAccess(session?.user)

  function review(load, source) {
    setPreview(null)
    setIssue('')
    mutation.run(async () => {
      const data = await load()
      const { counts } = await importWorkspace(data, false)
      return { data, counts, source }
    }, null, setPreview, handleError)
  }

  function handleError(error) {
    if (error.code === 'WORKSPACE_ALREADY_IMPORTED') onRefresh()
    else setIssue(error.message)
  }

  function choose(file) {
    if (!file) return
    review(async () => {
      try {
        return JSON.parse(await file.text())
      } catch {
        throw new Error('Choose a valid admin Export JSON file.')
      }
    }, file.name)
  }

  function confirmImport() {
    setIssue('')
    mutation.run(() => importWorkspace(preview.data, true), 'Shared workspace imported.', onRefresh, handleError)
  }

  return <FormSection title="Set up the shared workspace">
    {canImport ? <div className="grid gap-4">
      <p>Move your catalogue, stock, and order history into the shared workspace. Use the browser where you managed your records. A fresh browser contains sample data.</p>
      <div className="flex flex-wrap gap-2">
        <button className="button primary" type="button" disabled={mutation.busy}
          onClick={() => review(exportBrowserData, 'This browser')}>Review data from this browser</button>
        <button className="button" type="button" disabled={mutation.busy}
        onClick={() => mutation.run(async () => downloadJson(await exportBrowserData(), 'dripp-store-browser.json'), 'Browser data exported.')}>
          Export this browser’s data
        </button>
      </div>
      <FormField label="Or choose an admin export JSON">
        <input type="file" accept=".json,application/json" disabled={mutation.busy} onChange={event => choose(event.target.files[0])} />
      </FormField>
      {issue && !confirm && <p className="field-error" role="alert">{issue}</p>}
      {preview && <div className="grid gap-3" aria-live="polite">
        <p><strong>Import preview</strong> · {preview.source}</p>
        <dl className="detail-values">
          {Object.entries(preview.counts).map(([key, count]) => <div key={key}><dt>{recordNames[key] ?? key}</dt><dd>{count}</dd></div>)}
        </dl>
        <div><button className="button primary" type="button" disabled={mutation.busy}
          onClick={() => { setIssue(''); setConfirm(true) }}>Import shared workspace</button></div>
      </div>}
    </div> : <div className="grid justify-items-start gap-3">
      <p>Ask the store owner or an admin to set up the shared workspace. Once it’s ready, you can use this page.</p>
      <button className="button" type="button" onClick={onRefresh}>Check again</button>
    </div>}
    {confirm && <ConfirmDialog title="Import this workspace?" label="Import shared workspace" busy={mutation.busy}
      onCancel={() => { setIssue(''); setConfirm(false) }} onConfirm={confirmImport}>
      <p>Use {preview.source === 'This browser' ? 'this browser’s records' : preview.source} as the shared starting point. The import copies the current stock balances.</p>
      {issue && <p className="field-error" role="alert">{issue}</p>}
    </ConfirmDialog>}
  </FormSection>
}
