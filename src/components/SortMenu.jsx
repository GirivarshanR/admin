import Select from './Select.jsx'

export default function SortMenu({ options, value, onChange, disabled }) {
  return <label className="inline-filter">
    <span>Sort by</span>
    <Select aria-label="Sort by" options={options} value={value} disabled={disabled}
      onChange={event => onChange(event.target.value)} />
  </label>
}
