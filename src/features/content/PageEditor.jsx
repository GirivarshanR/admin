import { useState } from 'react'
import FormField from '../../components/FormField.jsx'
import Select from '../../components/Select.jsx'
import { EmptyState } from '../../components/ScreenState.jsx'

export default function PageEditor({ value, onChange, errors }) {
  const [slug, setSlug] = useState(value[0]?.slug ?? '')
  const page = value.find(item => item.slug === slug) ?? value[0]
  if (!page) return <EmptyState title="No policy pages">Policy pages will appear here.</EmptyState>
  const change = (key, text) => onChange(value.map(item => item.slug === page.slug ? { ...item, [key]: text } : item))

  return <div className="form-grid">
    <div className="grid gap-3">
      <FormField label="Page"><Select options={value.map(item => ({ value: item.slug, label: item.title || item.slug }))}
        value={page.slug} onChange={event => setSlug(event.target.value)} /></FormField>
      <FormField label="Title" required error={errors[page.slug + '.title']}><input value={page.title} onChange={event => change('title', event.target.value)} /></FormField>
      <FormField label="Body" hint="Enter plain text. Line breaks are preserved.">
        <textarea rows={8} value={page.body} onChange={event => change('body', event.target.value)} />
      </FormField>
      {Object.keys(errors).some(key => key !== page.slug + '.title') && <p className="field-error">Check the titles on the other edited pages.</p>}
    </div>
    <div className="border border-border bg-surface p-4 self-start">
      <p className="muted text-xs font-bold uppercase mb-3">Page preview</p>
      <h3 className="mb-2">{page.title || page.slug}</h3>
      <p className="whitespace-pre-wrap break-words">{page.body}</p>
    </div>
  </div>
}
