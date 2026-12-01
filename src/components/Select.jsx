import { ChevronDown } from 'lucide-react'

export default function Select({ options, ...props }) {
  return <span className="select-wrap">
    <select {...props}>
      {options.map(option => {
        const { value, label } = typeof option === 'string' ? { value: option, label: option } : option
        return <option key={value} value={value}>{label}</option>
      })}
    </select>
    <ChevronDown size={15} aria-hidden="true" />
  </span>
}
