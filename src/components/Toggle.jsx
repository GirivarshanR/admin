export default function Toggle({ label, accessibleLabel, checked, onChange, disabled }) {
  return <label className="toggle">
    <input type="checkbox" role="switch" aria-label={accessibleLabel} checked={checked}
      onChange={event => onChange(event.target.checked, event)} disabled={disabled} />
    <span className="toggle-track" aria-hidden="true" />
    <span>{label}</span>
  </label>
}
