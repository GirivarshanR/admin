import { useEffect, useMemo } from 'react'
import { Navigate, Outlet, useLocation, useRevalidator, useRouteLoaderData } from 'react-router-dom'
import { adminAuth } from '../../services/adminAuth.js'
import { onSessionInvalid } from '../../services/api.js'

export const sessionRouteId = 'admin-session'
export const useAdminSession = () => useRouteLoaderData(sessionRouteId)?.session ?? null

export async function loadAdminSession({ request }) {
  try {
    return { session: await adminAuth.me(request.signal) }
  } catch (error) {
    return error.status === 401 ? { session: null } : { session: null, error: 'Could not check your session. Try again.' }
  }
}

export const currentPath = ({ pathname, search, hash }) => pathname + search + hash

export function returnPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/'
  try {
    const url = new URL(value, window.location.origin)
    if (url.origin === window.location.origin && !/^\/(login|logout|change-password)\/?$/i.test(url.pathname)) return currentPath(url)
  } catch {
    return '/'
  }
  return '/'
}

export function SessionLoading() {
  return <main className="auth-shell"><div className="card auth-card skeleton-card" role="status" aria-label="Checking session">
    <div className="skeleton skeleton-heading" /><div className="skeleton skeleton-row" />
  </div></main>
}

export function AdminSession() {
  const { session, error } = useRouteLoaderData(sessionRouteId)
  const { revalidate, state } = useRevalidator()

  useEffect(() => {
    if (!session) return
    const check = () => { void revalidate() }
    const restore = event => { if (event.persisted) check() }
    const timer = setTimeout(check, session.expiresInMs + 100)
    const stop = onSessionInvalid(check)
    window.addEventListener('focus', check)
    window.addEventListener('pageshow', restore)
    return () => {
      clearTimeout(timer)
      stop()
      window.removeEventListener('focus', check)
      window.removeEventListener('pageshow', restore)
    }
  }, [session, revalidate])

  if (error) return <main className="auth-shell"><div className="card auth-card state-card" role="alert">
    <h1>Admin session unavailable</h1><p>{error}</p>
    <button className="button" disabled={state === 'loading'} type="button" onClick={() => revalidate()}>Try again</button>
  </div></main>
  return <Outlet />
}

export function RequireAdmin({ children }) {
  const session = useAdminSession()
  const location = useLocation()
  const from = currentPath(location)
  if (!session) return <AuthRedirect to="/login" from={from} />
  if (session.user.mustChangePassword) return <AuthRedirect to="/change-password" from={from} />
  return children
}

export function AuthRedirect({ to, from }) {
  const state = useMemo(() => ({ from }), [from])
  return <Navigate to={to} state={state} replace />
}

export const hasAdminAccess = user => user?.role === 'owner' || user?.role === 'admin'
export const roleLabel = role => role === 'owner' ? 'Owner' : role === 'admin' ? 'Admin' : 'Staff'

export function RequireFullAdmin({ children }) {
  const session = useAdminSession()
  if (!hasAdminAccess(session?.user)) return <div className="card state-card">
    <h2>Admin access required</h2><p>Only the store owner or an admin can manage admin users.</p>
  </div>
  return children
}
