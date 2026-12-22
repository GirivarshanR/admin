import { useEffect, useState } from 'react'
import { Form, Link, Navigate, replace, useActionData, useLocation, useNavigate, useNavigation } from 'react-router-dom'
import storeLogo from '../../assets/tds-logo.svg'
import FormField from '../../components/FormField.jsx'
import { adminAuth } from '../../services/adminAuth.js'
import { AuthRedirect, returnPath, useAdminSession } from './AdminSession.jsx'

function AuthPanel({ title, children }) {
  useEffect(() => { document.title = title + ' | The Dripp Store Admin' }, [title])
  return <main className="auth-shell">
    <section className="card auth-card" aria-labelledby="auth-heading">
      <div className="flex items-center gap-3">
        <span className="brand-avatar" aria-hidden="true"><span className="brand-symbol">
          <img src={storeLogo} alt="" width="1112" height="1124" />
        </span></span>
        <p className="font-bold">The Dripp Store Admin</p>
      </div>
      <h1 id="auth-heading">{title}</h1>
      {children}
    </section>
  </main>
}

export function LoginPage() {
  const session = useAdminSession()
  const location = useLocation()
  const navigate = useNavigate()
  const from = returnPath(location.state?.from)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (session) return session.user.mustChangePassword
    ? <AuthRedirect to="/change-password" from={from} />
    : <Navigate to={from} replace />

  async function signIn(event) {
    event.preventDefault()
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget))
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const { user } = await adminAuth.login({ email, password })
      await navigate(user.mustChangePassword ? '/change-password' : from, { state: { from }, replace: true })
    } catch (error) {
      setError(error.status ? error.message : 'Could not reach the sign-in service. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return <AuthPanel title="Sign in">
    <form className="grid gap-4" onSubmit={signIn}>
      {error && <p className="field-error" role="alert">{error}</p>}
      <FormField label="Email" required><input type="email" name="email" autoComplete="username" maxLength={254} /></FormField>
      <FormField label="Password" required><input type="password" name="password" autoComplete="current-password" maxLength={128} /></FormField>
      <button className="button primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </AuthPanel>
}

export function PasswordPage() {
  const session = useAdminSession()
  const location = useLocation()
  const navigate = useNavigate()
  const from = returnPath(location.state?.from)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  if (!session) return <AuthRedirect to="/login" from={from} />
  const temporary = session.user.mustChangePassword

  async function changePassword(event) {
    event.preventDefault()
    if (busy) return
    const { currentPassword, password, confirmPassword } = Object.fromEntries(new FormData(event.currentTarget))
    if (password !== confirmPassword) {
      setError({ fields: { confirmPassword: 'Enter the same new password again.' } })
      return
    }
    setBusy(true)
    setError(null)
    try {
      await adminAuth.changePassword({ currentPassword, password })
      await navigate(from, { replace: true, state: { notice: 'Password updated.' } })
    } catch (error) {
      setError(error.status ? error : { message: 'Could not reach the sign-in service. Try again.' })
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await adminAuth.logout()
      await navigate('/login', { state: { from }, replace: true })
    } catch {
      setError({ message: 'Could not sign out. Try again.' })
    } finally {
      setBusy(false)
    }
  }

  return <AuthPanel title={temporary ? 'Set your password' : 'Change password'}>
    {temporary && <p>Change your temporary password to access the admin portal.</p>}
    <form className="grid gap-4" onSubmit={changePassword}>
      {error?.message && !error.fields && <p className="field-error" role="alert">{error.message}</p>}
      <input type="email" name="email" autoComplete="username" value={session.user.email} readOnly hidden />
      <FormField label={temporary ? 'Temporary password' : 'Current password'} required error={error?.fields?.currentPassword}>
        <input type="password" name="currentPassword" autoComplete="current-password" maxLength={128} />
      </FormField>
      <FormField label="New password" required error={error?.fields?.password} hint="Use 15 to 128 characters.">
        <input type="password" name="password" autoComplete="new-password" minLength={15} maxLength={128} />
      </FormField>
      <FormField label="Confirm new password" required error={error?.fields?.confirmPassword}>
        <input type="password" name="confirmPassword" autoComplete="new-password" maxLength={128} />
      </FormField>
      <div className="form-actions mt-0">
        {temporary
          ? <button className="button" type="button" onClick={signOut} disabled={busy}>Sign out</button>
          : <Link className="button" to={from}>Cancel</Link>}
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
      </div>
    </form>
  </AuthPanel>
}

export async function signOutAdmin() {
  try {
    await adminAuth.logout()
    return replace('/login')
  } catch {
    return { error: 'Could not sign out. Try again.' }
  }
}

export function SignOutPage() {
  const session = useAdminSession()
  const result = useActionData()
  const navigation = useNavigation()
  if (!session) return <Navigate to="/login" replace />
  return <AuthPanel title="Sign out">
    {result?.error && <p className="field-error" role="alert">{result.error}</p>}
    <Form method="post" className="form-actions mt-0" replace>
      <Link className="button" to="/">Go to dashboard</Link>
      <button className="button primary" type="submit" disabled={navigation.state !== 'idle'}>Sign out</button>
    </Form>
  </AuthPanel>
}
