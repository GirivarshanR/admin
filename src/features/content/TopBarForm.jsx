import FormField from '../../components/FormField.jsx'

export default function TopBarForm({ value, onChange }) {
  return <div className="grid gap-4">
    <FormField label="Top bar message"><input value={value} onChange={event => onChange(event.target.value)} /></FormField>
    <div className="store-top-preview">{value || 'No message to display'}</div>
  </div>
}
