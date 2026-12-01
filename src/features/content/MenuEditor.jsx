import ReorderList from '../../components/ReorderList.jsx'
import Toggle from '../../components/Toggle.jsx'
import { EmptyState } from '../../components/ScreenState.jsx'

export default function MenuEditor({ value, onChange, disabled }) {
  if (!value.length) return <EmptyState title="No menu links">Storefront links will appear here.</EmptyState>
  return <ReorderList items={value} getId={item => item.id} getLabel={item => item.label} disabled={disabled}
    onReorder={onChange} render={item => <>
      <div className="min-w-0"><p className="font-bold">{item.label}</p><small className="muted break-all">{item.link}</small></div>
      <Toggle label={'Show ' + item.label} checked={item.visible} disabled={disabled}
        onChange={visible => onChange(value.map(row => row.id === item.id ? { ...row, visible } : row))} />
    </>} />
}
