export default function Toggle({ label, checked, onChange, disabled }) {
  return <label className="toggle">
    <input type="checkbox" role="switch" checked={checked} onChange={event => onChange(event.target.checked)} disabled={disabled} />
    <span className="toggle-track" aria-hidden="true" />
    <span>{label}</span>
  </label>
}
