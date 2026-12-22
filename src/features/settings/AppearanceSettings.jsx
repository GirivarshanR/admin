import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import Select from '../../components/Select.jsx'
import { useAppearance } from '../../layouts/AppearanceProvider.jsx'

const themes = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' }
]

export default function AppearanceSettings() {
  const { theme, themeError, changeTheme, background, backgroundUrl, backgroundBusy, backgroundError, changeBackground } = useAppearance()

  return <FormSection title="Appearance">
    <p className="muted mb-4">These preferences are personal to your account in this browser.</p>
    <div className="form-grid">
      <FormField label="Theme" error={themeError} hint="System follows your device’s appearance.">
        <Select options={themes} value={theme} onChange={event => changeTheme(event.target.value)} />
      </FormField>
      <div className="grid content-start gap-2">
        <FormField label="Background image" error={backgroundError} hint="JPG or PNG, up to 2 MB.">
          <input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" disabled={backgroundBusy}
            onChange={event => {
              const file = event.target.files[0]
              event.target.value = ''
              if (file) void changeBackground(file)
            }} />
        </FormField>
        {background && <div className="flex flex-wrap items-center gap-2">
          <ImagePreview src={backgroundUrl} alt="Current background preview" />
          <span className="muted min-w-0 break-all text-sm">{background.name}</span>
          <button type="button" className="button small" disabled={backgroundBusy}
            onClick={() => changeBackground(null)}>Remove background</button>
        </div>}
        {backgroundBusy && <p className="muted text-sm" role="status">Working with background image…</p>}
      </div>
    </div>
  </FormSection>
}
