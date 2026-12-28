import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useRevalidator } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DataTable from '../../components/DataTable.jsx'
import FormField from '../../components/FormField.jsx'
import Modal from '../../components/Modal.jsx'
import ScreenState from '../../components/ScreenState.jsx'
import Select from '../../components/Select.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useMutation, useQuery } from '../../components/useScreen.js'
import { PageAction } from '../../layouts/AdminLayout.jsx'
import { adminUsers } from '../../services/adminAuth.js'
import { roleLabel, useAdminSession } from './AdminSession.jsx'

const roleRank = { owner: 0, admin: 1, staff: 2 }
const collator = new Intl.Collator('en-IN', { sensitivity: 'base' })
const roleFilterOptions = [
  { value: '', label: 'All roles' },
  { value: 'owner', label: 'Owner' },
  { value: 'admin', label: 'Admin' },
  { value: 'staff', label: 'Staff' }
]
const assignableRoleOptions = [
  { value: 'staff', label: 'Staff' },
  { value: 'admin', label: 'Admin' }
]

const accountStatus = user => !user.active ? 'inactive' : user.mustChangePassword ? 'Password setup pending' : 'active'

function sortUsers(users) {
  return [...users].sort((a, b) =>
    (roleRank[a.role] ?? 9) - (roleRank[b.role] ?? 9)
    || collator.compare(a.name ?? '', b.name ?? '')
    || collator.compare(a.email ?? '', b.email ?? '')
  )
}

export default function AdminUsers() {
  const session = useAdminSession()
  const revalidator = useRevalidator()
  const query = useQuery(adminUsers.list)
  const mutation = useMutation()
  const [roleFilter, setRoleFilter] = useState('')
  const [creating, setCreating] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [password, setPassword] = useState(null)
  const currentUserId = session?.user.id
  const isOwner = session?.user.role === 'owner'

  function replaceUsers(updatedUsers) {
    query.replace(rows => {
      const byId = new Map(updatedUsers.map(user => [user.id, user]))
      const next = rows.map(row => byId.get(row.id) ?? row)
      for (const user of updatedUsers) {
        if (!next.some(row => row.id === user.id)) next.push(user)
      }
      return sortUsers(next)
    })
  }

  function saveUser(user) {
    replaceUsers([user])
  }

  function updateAccess(user, active) {
    mutation.run(() => adminUsers.setActive(user.id, active),
      active ? 'Account reactivated.' : 'Account deactivated.', updated => {
        saveUser(updated)
        setConfirm(null)
      })
  }

  function updateRole(user, role) {
    mutation.run(() => adminUsers.update(user.id, { role }),
      role === 'admin' ? `${user.name} is now an Admin.` : `${user.name} is now Staff.`, updated => {
        saveUser(updated)
        setConfirm(null)
      })
  }

  const columns = [
    {
      key: 'name', label: 'Name', sort: user => user.name,
      render: user => <><span>{user.name}</span>{user.id === currentUserId && <span className="muted"> (You)</span>}</>
    },
    { key: 'email', label: 'Email', sort: user => user.email },
    { key: 'role', label: 'Role', sort: user => roleRank[user.role] ?? 9, render: user => roleLabel(user.role) },
    { key: 'status', label: 'Status', render: user => <StatusBadge status={accountStatus(user)} /> },
    {
      key: 'actions', label: 'Actions', align: 'right', render: user => {
        if (user.id === currentUserId) return <span className="muted text-xs">Current account</span>
        if (user.role === 'owner') return null
        const nextRole = user.role === 'admin' ? 'staff' : 'admin'
        const eligibleForOwner = user.active && !user.mustChangePassword
        const ownerDisabledReason = !user.active
          ? 'Activate this admin before transferring ownership.'
          : 'This admin must finish setting their password first.'

        return <div className="flex flex-wrap justify-end gap-2">
          {isOwner && user.role === 'admin' && <button
            className="button small" type="button"
            disabled={mutation.busy || !eligibleForOwner}
            title={!eligibleForOwner ? ownerDisabledReason : undefined}
            onClick={() => setConfirm({ user, action: 'transferOwner' })}
          >
            Make owner<span className="sr-only"> {user.name}</span>
          </button>}
          <button className="button small" type="button" disabled={mutation.busy}
            onClick={() => setConfirm({ user, action: 'role', nextRole })}>
            {nextRole === 'admin' ? 'Make admin' : 'Make staff'}<span className="sr-only"> for {user.name}</span>
          </button>
          <button className="button small" type="button" disabled={mutation.busy} onClick={() => setConfirm({ user, action: 'reset' })}>
            Reset password<span className="sr-only"> for {user.name}</span>
          </button>
          <button className="button small" type="button" disabled={mutation.busy}
            onClick={() => user.active ? setConfirm({ user, action: 'deactivate' }) : updateAccess(user, true)}>
            {user.active ? 'Deactivate' : 'Reactivate'}<span className="sr-only"> {user.name}</span>
          </button>
          <button className="icon-button subtle" type="button" aria-label={'Delete ' + user.name} title="Delete"
            disabled={mutation.busy} onClick={() => setConfirm({ user, action: 'delete' })}>
            <Trash2 size={15} />
          </button>
        </div>
      }
    }
  ]

  return <>
    <PageAction><button className="button primary" type="button" onClick={() => setCreating(true)} disabled={query.loading || Boolean(query.error)}>
      <Plus size={16} /> Add user
    </button></PageAction>
    <div className="section-intro">
      <p>
        Add admins with full portal access or staff accounts, manage access, and
        {isOwner ? ' transfer store ownership to any active admin whose password is set.' : ' update team roles.'}
      </p>
    </div>
    <ScreenState query={query}>{rows => {
      const visible = rows.filter(user => !roleFilter || user.role === roleFilter)
      return <DataTable
        rows={visible} columns={columns} getId={user => user.id} label="Admin users"
        searchBy={user => `${user.name} ${user.email} ${roleLabel(user.role)}`}
        filters={[{ label: 'Role', options: roleFilterOptions, value: roleFilter, onChange: setRoleFilter }]}
      />
    }}</ScreenState>
    {creating && <UserForm onClose={() => setCreating(false)} onSaved={result => {
      saveUser(result.user)
      setCreating(false)
      setPassword(result)
    }} />}
    {confirm?.action === 'deactivate' && <ConfirmDialog title="Deactivate user account?" label="Deactivate"
      busy={mutation.busy} onCancel={() => setConfirm(null)} onConfirm={() => updateAccess(confirm.user, false)}>
      <p>{confirm.user.name} will be signed out on all devices and lose access until the account is reactivated.</p>
    </ConfirmDialog>}
    {confirm?.action === 'role' && <ConfirmDialog
      title={confirm.nextRole === 'admin' ? `Make ${confirm.user.name} an admin?` : `Change ${confirm.user.name} to staff?`}
      label={confirm.nextRole === 'admin' ? 'Make admin' : 'Make staff'}
      busy={mutation.busy} onCancel={() => setConfirm(null)} onConfirm={() => updateRole(confirm.user, confirm.nextRole)}>
      <p>{confirm.nextRole === 'admin'
        ? `${confirm.user.name} will gain full admin access, including managing users and importing the shared workspace.`
        : `${confirm.user.name} will lose access to Users and Workspace Import, and will be signed out on all devices.`}</p>
    </ConfirmDialog>}
    {confirm?.action === 'reset' && <ConfirmDialog title="Reset user password?" label="Reset password"
      busy={mutation.busy} onCancel={() => setConfirm(null)}
      onConfirm={() => mutation.run(() => adminUsers.resetPassword(confirm.user.id), 'Password reset.', result => {
        saveUser(result.user)
        setConfirm(null)
        setPassword(result)
      })}>
      <p>{confirm.user.name} will be signed out on all devices and will need the new temporary password.</p>
    </ConfirmDialog>}
    {confirm?.action === 'delete' && <ConfirmDialog title="Delete user?" label="Delete user"
      busy={mutation.busy} onCancel={() => setConfirm(null)}
      onConfirm={() => mutation.run(() => adminUsers.remove(confirm.user.id), 'User deleted.', () => {
        query.replace(rows => rows.filter(row => row.id !== confirm.user.id))
        setConfirm(null)
      })}>
      <p>Permanently delete <strong>{confirm.user.name}</strong> ({confirm.user.email})? They will be signed out on all devices and can no longer sign in.</p>
    </ConfirmDialog>}
    {confirm?.action === 'transferOwner' && <TransferOwnerDialog
      target={confirm.user}
      ownerEmail={session.user.email}
      onClose={() => setConfirm(null)}
      onTransferred={result => {
        replaceUsers([result.previousOwner, result.newOwner])
        setConfirm(null)
        void revalidator.revalidate()
      }}
    />}
    {password && <TemporaryPassword result={password} onClose={() => setPassword(null)} />}
  </>
}

function UserForm({ onClose, onSaved }) {
  const mutation = useMutation()
  const [role, setRole] = useState('staff')
  return <Modal title="Add user" onClose={onClose} busy={mutation.busy}>
    <form className="grid gap-4" onSubmit={event => {
      event.preventDefault()
      const input = Object.fromEntries(new FormData(event.currentTarget))
      mutation.run(() => adminUsers.create(input), `${roleLabel(role)} account created.`, onSaved)
    }}>
      <FormField label="Full name" error={mutation.errors.name} required><input name="name" maxLength={80} /></FormField>
      <FormField label="Email" error={mutation.errors.email} required><input name="email" type="email" maxLength={254} /></FormField>
      <FormField
        label="Role" error={mutation.errors.role} required
        hint="Staff manage store operations and content. Admins have full access, including managing users and workspace import."
      >
        <Select name="role" options={assignableRoleOptions} value={role} onChange={event => setRole(event.target.value)} />
      </FormField>
      <div className="form-actions">
        <button className="button" type="button" disabled={mutation.busy} onClick={onClose}>Cancel</button>
        <button className="button primary" type="submit" disabled={mutation.busy}>{mutation.busy ? 'Creating…' : 'Create user'}</button>
      </div>
    </form>
  </Modal>
}

function TransferOwnerDialog({ target, ownerEmail, onClose, onTransferred }) {
  const mutation = useMutation()
  return <Modal title="Transfer store ownership?" onClose={onClose} busy={mutation.busy}>
    <form className="grid gap-4" onSubmit={event => {
      event.preventDefault()
      const { currentPassword } = Object.fromEntries(new FormData(event.currentTarget))
      mutation.run(() => adminUsers.transferOwner(target.id, currentPassword), 'Store ownership transferred.', onTransferred)
    }}>
      <p>
        You are transferring store ownership to <strong>{target.name}</strong> ({target.email}).
        Your account will become an Admin, and other open sessions for both accounts will be signed out.
      </p>
      <input type="email" name="email" autoComplete="username" value={ownerEmail} readOnly hidden />
      <FormField label="Confirm your password" error={mutation.errors.currentPassword} required>
        <input type="password" name="currentPassword" autoComplete="current-password" maxLength={128} />
      </FormField>
      <div className="form-actions">
        <button className="button" type="button" disabled={mutation.busy} onClick={onClose}>Go back</button>
        <button className="button primary" type="submit" disabled={mutation.busy}>
          {mutation.busy ? 'Transferring…' : 'Transfer ownership'}
        </button>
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
