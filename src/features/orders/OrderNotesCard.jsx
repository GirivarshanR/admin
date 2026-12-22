import { useState } from 'react'
import FormField from '../../components/FormField.jsx'
import FormSection from '../../components/FormSection.jsx'
import { useMutation } from '../../components/useScreen.js'
import { addOrderNote } from '../../services/index.js'
import { displayDate } from '../../utils/date.js'

// Internal production/delivery notes — never shown to the customer. Kept
// separate from the single `orderNote` field captured at order creation.
export default function OrderNotesCard({ order, onUpdated }) {
  const [text, setText] = useState('')
  const mutation = useMutation()
  const notes = [...(order.notes ?? [])].sort((a, b) => b.at.localeCompare(a.at))

  function submit(event) {
    event.preventDefault()
    mutation.run(() => addOrderNote(order.orderId, text), 'Note added.', saved => { onUpdated(saved); setText('') })
  }

  return <FormSection title="Internal Admin Notes">
    {notes.length ? <ul className="notes-list mb-4">{notes.map((note, index) => <li className="note-item" key={index}>
      <div className="flex flex-wrap items-center gap-2">
        <strong>{note.author || 'Admin'}</strong>
        <time className="muted" dateTime={note.at}>{displayDate(note.at)}</time>
      </div>
      <p>{note.text}</p>
    </li>)}</ul> : <p className="muted mb-4">No internal notes yet.</p>}
    <form noValidate onSubmit={submit}>
      <FormField label="Add a note" error={mutation.errors.text}>
        <textarea value={text} onChange={event => setText(event.target.value)}
          placeholder="Production instructions, delivery notes, observations…" />
      </FormField>
      <div className="form-actions">
        <button className="button primary" type="submit" disabled={mutation.busy || !text.trim()}>{mutation.busy ? 'Saving…' : 'Add note'}</button>
      </div>
    </form>
  </FormSection>
}
