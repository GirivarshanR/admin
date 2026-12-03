import { useState } from 'react'
import { Plus } from 'lucide-react'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormField from '../../components/FormField.jsx'
import Modal from '../../components/Modal.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useMutation, useQuery } from '../../components/useScreen.js'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import { adminUsers } from '../../services/adminAuth.js'

const accountStatus = user => !user.active ? 'inactive' : user.mustChangePassword ? 'Password setup pending' : 'active'

export default function AdminUsers() {
  const query = useQuery(adminUsers.list)
  const mutation = useMutation()
  const [creating, setCreating] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [password, setPassword] = useState(null)

  function saveUser(user) {
    query.replace(rows => rows.some(row => row.id === user.id)
      ? rows.map(row => row.id === user.id ? user : row)
      : [...rows, user])
  }

  function updateAccess(user, active) {
    mutation.run(() => adminUsers.setActive(user.id, active),
      active ? 'Staff account reactivated.' : 'Staff account deactivated.', updated => {
        saveUser(updated)
        setConfirm(null)
      })
  }

  const columns = [
    { key: 'name', label: 'Name', sort: user => user.name },
    { key: 'email', label: 'Email', sort: user => user.email },
    { key: 'role', label: 'Role', render: user => user.role === 'owner' ? 'Owner' : 'Staff' },
    { key: 'status', label: 'Status', render: user => <StatusBadge status={accountStatus(user)} /> },
    { key: 'actions', label: 'Actions', align: 'right', render: user => user.role === 'staff' &&
      <div className="flex justify-end gap-2">
        <button className="button small" type="button" disabled={mutation.busy} onClick={() => setConfirm({ user, action: 'reset' })}>
          Reset password<span className="sr-only"> for {user.name}</span>
        </button>
        <button className="button small" type="button" disabled={mutation.busy}
          onClick={() => user.active ? setConfirm({ user, action: 'deactivate' }) : updateAccess(user, true)}>
          {user.active ? 'Deactivate' : 'Reactivate'}<span className="sr-only"> {user.name}</span>
        </button>
      </div> }
  ]

  return <>
    <PageAction><button className="button primary" type="button" onClick={() => setCreating(true)} disabled={query.loading || Boolean(query.error)}>
      <Plus size={16} /> Add staff user
    </button></PageAction>
    <div className="section-intro"><p>Give staff their own sign-in for the admin portal.</p></div>
    <ScreenState query={query}>{rows => <DataTable rows={rows} columns={columns} getId={user => user.id}
      label="Admin users" searchBy={user => user.name + ' ' + user.email} />}</ScreenState>
    {creating && <StaffForm onClose={() => setCreating(false)} onSaved={result => {
      saveUser(result.user)
      setCreating(false)
      setPassword(result)
    }} />}
    {confirm?.action === 'deactivate' && <ConfirmDialog title="Deactivate staff account?" label="Deactivate"
      busy={mutation.busy} onCancel={() => setConfirm(null)} onConfirm={() => updateAccess(confirm.user, false)}>
      <p>{confirm.user.name} will be signed out on all devices and lose access until the account is reactivated.</p>
    </ConfirmDialog>}
    {confirm?.action === 'reset' && <ConfirmDialog title="Reset staff password?" label="Reset password"
      busy={mutation.busy} onCancel={() => setConfirm(null)}
      onConfirm={() => mutation.run(() => adminUsers.resetPassword(confirm.user.id), 'Staff password reset.', result => {
        saveUser(result.user)
        setConfirm(null)
        setPassword(result)
      })}>
      <p>{confirm.user.name} will be signed out on all devices and will need the new temporary password.</p>
    </ConfirmDialog>}
    {password && <TemporaryPassword result={password} onClose={() => setPassword(null)} />}
  </>
}

function StaffForm({ onClose, onSaved }) {
  const mutation = useMutation()
  return <Modal title="Add staff user" onClose={onClose} busy={mutation.busy}>
    <form className="grid gap-4" onSubmit={event => {
      event.preventDefault()
      const input = Object.fromEntries(new FormData(event.currentTarget))
      mutation.run(() => adminUsers.create(input), 'Staff account created.', onSaved)
    }}>
      <FormField label="Full name" error={mutation.errors.name} required><input name="name" maxLength={80} /></FormField>
      <FormField label="Email" error={mutation.errors.email} required><input name="email" type="email" maxLength={254} /></FormField>
      <div className="form-actions">
        <button className="button" type="button" disabled={mutation.busy} onClick={onClose}>Cancel</button>
        <button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Creating…' : 'Create staff user'}</button>
      </div>
    </form>
  </Modal>
}

function TemporaryPassword({ result, onClose }) {
  const [copyStatus, setCopyStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(result.temporaryPassword)
      setCopyStatus('Password copied.')
    } catch {
      setCopyStatus('Select and copy the password manually.')
    }
  }

  return <Modal title="Temporary password" onClose={onClose}>
    <div className="grid gap-4">
      <p>Share this password privately with {result.user.name} ({result.user.email}). It is shown once, and they must change it at sign-in.</p>
      <FormField label="Temporary password">
        <input readOnly value={result.temporaryPassword} autoComplete="off" onFocus={event => event.currentTarget.select()} />
      </FormField>
      <div className="form-actions mt-0">
        <button className="button" type="button" onClick={copy}>Copy password</button>
        <button className="button primary" type="button" onClick={onClose}>Done</button>
      </div>
      {copyStatus && <p role="status">{copyStatus}</p>}
    </div>
  </Modal>
}
