import { useState } from 'react'
import { Download, RotateCcw } from 'lucide-react'
import ScreenState from '../../components/ScreenState.jsx'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import UnsavedDialog from '../../components/UnsavedDialog.jsx'
import { useMutation, useQuery, useUnsaved } from '../../components/useScreen.js'
import { exportAll, resetBrowserDemoData, settings } from '../../services/index.js'
import { localDate } from '../../utils/date.js'
import { downloadJson } from '../../utils/downloadJson.js'
import { workspaceStatus } from '../../services/operations.js'
import WorkspaceImport from './WorkspaceImport.jsx'
import AppearanceSettings from './AppearanceSettings.jsx'
import UploadImageField from '../../components/UploadImageField.jsx'

export default function Settings() {
  const workspace = useQuery(workspaceStatus)
  return <div className="grid gap-4">
    <AppearanceSettings />
    <ScreenState query={workspace}>{status => status.ready
      ? <SharedSettings />
      : <WorkspaceImport onRefresh={workspace.retry} />
    }</ScreenState>
  </div>
}

// Settings saved before the delivery charge fields existed won't have them —
// default to the values the checkout calculation used to hardcode, so the
// form always shows a valid number and saving any other field doesn't fail.
function withDefaults(config) {
  return {
    shippingFee: 79,
    freeShippingThreshold: 999,
    comingSoon: { enabled: false, desktopImageUrl: '', mobileImageUrl: '', ...(config.comingSoon ?? {}) },
    ...config,
    comingSoon: { enabled: false, desktopImageUrl: '', mobileImageUrl: '', ...(config.comingSoon ?? {}) }
  }
}

function SharedSettings() {
  const query = useQuery(settings.get)
  return <ScreenState query={query}>{config => <SettingsForm initial={withDefaults(config)} />}</ScreenState>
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
  const setComingSoon = (key, value) => setDraft(previous => ({
    ...previous, comingSoon: { ...previous.comingSoon, [key]: value }
  }))
  const field = (key, label, type = 'text') => <FormField label={label} required error={write.errors[key]}>
    <input type={type} value={draft[key]} onChange={event => set(key, event.target.value)} />
  </FormField>
  function apply(config) {
    setBaseline(config)
    setDraft(config)
    write.setErrors({})
  }

  return <div className="grid gap-4">
    <div className="section-intro mb-0"><p>Update shared store information and inventory thresholds.</p></div>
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
      <FormSection title="Delivery charge">
        <div className="form-grid">
          <FormField label="Delivery charge (Rs)" required error={write.errors.shippingFee}
            hint="Charged on website orders that don't reach the free-delivery order value below.">
            <input type="number" min="0" step=".01" value={draft.shippingFee} onChange={event => set('shippingFee', event.target.value)} />
          </FormField>
          <FormField label="Free delivery over (Rs)" required error={write.errors.freeShippingThreshold}
            hint="Orders at or above this value (after discount) get free delivery. Set to 0 to always charge the delivery charge.">
            <input type="number" min="0" step=".01" value={draft.freeShippingThreshold} onChange={event => set('freeShippingThreshold', event.target.value)} />
          </FormField>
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
      <FormSection title="Coming Soon Settings">
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong>Coming Soon Mode</strong>
              <p className="muted">Replace the public storefront with the selected banner while keeping this admin panel available.</p>
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={Boolean(draft.comingSoon.enabled)} onChange={event => setComingSoon('enabled', event.target.checked)} />
              <span>{draft.comingSoon.enabled ? 'Coming Soon' : 'Live'}</span>
            </label>
          </div>
          <UploadImageField
            label="Desktop banner"
            value={draft.comingSoon.desktopImageUrl}
            onChange={value => setComingSoon('desktopImageUrl', value)}
            error={write.errors['comingSoon.desktopImageUrl']}
          />
          {draft.comingSoon.desktopImageUrl && <button className="button" type="button" onClick={() => setComingSoon('desktopImageUrl', '')}>Remove desktop banner</button>}
          <UploadImageField
            label="Mobile banner (optional)"
            value={draft.comingSoon.mobileImageUrl}
            onChange={value => setComingSoon('mobileImageUrl', value)}
            error={write.errors['comingSoon.mobileImageUrl']}
          />
          {draft.comingSoon.mobileImageUrl && <button className="button" type="button" onClick={() => setComingSoon('mobileImageUrl', '')}>Remove mobile banner</button>}
          <p className="muted">The desktop banner is required when enabling Coming Soon. If no mobile banner is uploaded, the desktop banner is used on mobile devices.</p>
          <div className="form-actions"><button className="button primary" type="submit" disabled={busy}>{write.busy ? 'Saving…' : 'Save changes'}</button></div>
        </div>
      </FormSection>
    </form>
    <FormSection title="Workspace data">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="muted">Export shared records and this browser’s settings for demo features. Private artwork files are stored with the server database.</p>
        <div className="flex flex-wrap gap-2">
          <button className="button" type="button" disabled={busy}
            onClick={() => demo.run(async () => downloadJson(await exportAll(), 'dripp-store-workspace-' + localDate() + '.json'), 'Workspace data exported.')}>
            <Download size={16} /> Export JSON
          </button>
          <button className="button" type="button" disabled={busy} onClick={() => setReset(true)}><RotateCcw size={16} /> Reset browser demo data</button>
        </div>
      </div>
    </FormSection>
    {reset && <ConfirmDialog title="Reset demo data?" label="Confirm reset" busy={demo.busy} onCancel={() => setReset(false)}
      onConfirm={() => demo.run(resetBrowserDemoData, 'Browser demo data reset.', () => setReset(false))}>
      <p>This restores the browser’s demo content, coupons, and custom requests.</p>
    </ConfirmDialog>}
    <UnsavedDialog blocker={guard.blocker} />
  </div>
}
