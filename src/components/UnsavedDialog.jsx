import ConfirmDialog from './ConfirmDialog.jsx'

export default function UnsavedDialog({ blocker }) {
  if (blocker.state !== 'blocked') return null
  return <ConfirmDialog title="Discard unsaved changes?" label="Discard changes" onCancel={blocker.reset} onConfirm={blocker.proceed}>
    <p>Your edits will be lost if you leave this page.</p>
  </ConfirmDialog>
}
