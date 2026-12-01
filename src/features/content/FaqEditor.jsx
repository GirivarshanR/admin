import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import FormField from '../../components/FormField.jsx'
import ReorderList from '../../components/ReorderList.jsx'
import { EmptyState } from '../../components/ScreenState.jsx'
import { makeId } from '../../utils/validate.js'

export default function FaqEditor({ value, onChange, errors, disabled }) {
  const [remove, setRemove] = useState('')
  const edit = (id, key, text) => onChange(value.map(item => item.id === id ? { ...item, [key]: text } : item))
  return <div className="grid gap-3">
    <button className="button justify-self-start" type="button" disabled={disabled}
      onClick={() => onChange([...value, { id: makeId('faq'), question: '', answer: '' }])}><Plus size={16} /> Add question</button>
    {value.length ? <ReorderList items={value} getId={row => row.id} getLabel={row => row.question || 'untitled question'} onReorder={onChange}
      disabled={disabled} render={row => <div className="grid gap-2 flex-1 min-w-0 py-2">
        <FormField label="Question" required error={errors[row.id + '.question']}><input value={row.question} onChange={event => edit(row.id, 'question', event.target.value)} /></FormField>
        <FormField label="Answer" required error={errors[row.id + '.answer']}><textarea value={row.answer} onChange={event => edit(row.id, 'answer', event.target.value)} /></FormField>
        <button className="button small justify-self-start" type="button" disabled={disabled} onClick={() => setRemove(row.id)}><Trash2 size={14} /> Delete question</button>
      </div>} /> : <EmptyState title="No FAQs">Add a question and answer for shoppers.</EmptyState>}
    {remove && <ConfirmDialog title="Delete this FAQ?" label="Delete question" onCancel={() => setRemove('')} onConfirm={() => {
      onChange(value.filter(item => item.id !== remove)); setRemove('')
    }}><p>The question will be removed when you save the tab.</p></ConfirmDialog>}
  </div>
}
