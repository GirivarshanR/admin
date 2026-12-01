import { useState } from 'react'
import { Download, RotateCcw } from 'lucide-react'
import ScreenState from '../../components/ScreenState.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { exportAll, resetDemoData, settings } from '../../services/index.js'
import { localDate } from '../../utils/date.js'

export default function Settings() {
  const query = useQuery(settings.get)
  return <ScreenState query={query}>{config => <SettingsForm initial={config} />}</ScreenState>
}

function downloadJson(documentData) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(documentData, null, 2) + '\n'], { type: 'application/json' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'dripp-store-demo-' + localDate() + '.json'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function SettingsForm({ initial }) {
  const [draft, setDraft] = useState(initial)
  const [baseline, setBaseline] = useState(initial)
  const [reset, setReset] = useState(false)
  const write = useMutation()
  const demo = useMutation()
  const guard = useUnsaved(JSON.stringify(draft) !== JSON.stringify(baseline))
  const busy = write.busy || demo.busy
  const set = (key, value) => setDraft(previous => ({ ...previous, [key]: value }))
  const field = (key, label, type = 'text') => <FormField label={label} required error={write.errors[key]}>
    <input type={type} value={draft[key]} onChange={event => set(key, event.target.value)} />
  </FormField>
  function apply(config) {
    setBaseline(config)
    setDraft(config)
    write.setErrors({})
  }

  return <div className="grid gap-4">
    <div className="section-intro mb-0"><p>Update store information, inventory thresholds, and demo data.</p></div>
    <form className="grid gap-4" noValidate onSubmit={event => {
      event.preventDefault()
      write.run(() => settings.update(draft), 'Settings saved.', apply)
    }}>
      <FormSection title="Store details">
        <div className="form-grid">
          {field('storeName', 'Store name')}{field('email', 'Email', 'email')}{field('phone', 'Phone', 'tel')}
          <FormField label="Address" required error={write.errors.address}><textarea value={draft.address} onChange={event => set('address', event.target.value)} /></FormField>
        </div>
      </FormSection>
      <FormSection title="Inventory">
        <div className="max-w-sm">
          <FormField label="Low stock limit" required error={write.errors.lowStockLimit} hint="Enter a whole number from 1 to 50. Zero units means out of stock.">
            <input type="number" min="1" max="50" step="1" value={draft.lowStockLimit} onChange={event => set('lowStockLimit', event.target.value)} />
          </FormField>
        </div>
        <div className="form-actions"><button className="button primary" type="submit" disabled={busy}>{write.busy ? 'Saving…' : 'Save settings'}</button></div>
      </FormSection>
    </form>
    <FormSection title="Demo data">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="muted">Download a copy of the CMS data or restore the supplied demo records.</p>
        <div className="flex flex-wrap gap-2">
          <button className="button" type="button" disabled={busy} onClick={() => demo.run(async () => downloadJson(await exportAll()), 'Demo data exported.')}><Download size={16} /> Export JSON</button>
          <button className="button" type="button" disabled={busy} onClick={() => setReset(true)}><RotateCcw size={16} /> Reset demo data</button>
        </div>
      </div>
    </FormSection>
    {reset && <ConfirmDialog title="Reset demo data?" label="Confirm reset" busy={demo.busy} onCancel={() => setReset(false)}
      onConfirm={() => demo.run(resetDemoData, 'Demo data reset.', data => { apply(data.settings); setReset(false) })}>
      <p>This replaces all saved CMS changes in this browser with the original demo records.</p>
    </ConfirmDialog>}
    <UnsavedDialog blocker={guard.blocker} />
  </div>
}
