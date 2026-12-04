import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation, useMatches, useNavigation, useSubmit } from 'react-router-dom'
import Sidebar from './Sidebar.jsx'
import TopBar from './TopBar.jsx'
import Modal from '../components/Modal.jsx'
import Toast from '../components/Toast.jsx'
import { useAdminSession } from '../features/auth/AdminSession.jsx'
import AppearanceProvider, { useAppearance } from './AppearanceProvider.jsx'

const LayoutContext = createContext(null)
export const useAdminLayout = () => useContext(LayoutContext)

export function PageAction({ children }) {
  const { setAction } = useAdminLayout()
  useEffect(() => {
    setAction(children)
    return () => setAction(null)
  }, [children, setAction])
  return null
}

export default function AdminLayout() {
  const { user } = useAdminSession()
  return <AppearanceProvider key={user.id} userId={user.id}><WorkspaceLayout user={user} /></AppearanceProvider>
}

function WorkspaceLayout({ user }) {
  const [drawer, setDrawer] = useState(false)
  const [action, setAction] = useState(null)
  const [toast, setToast] = useState(null)
  const { backgroundUrl } = useAppearance()
  const location = useLocation()
  const navigation = useNavigation()
  const submit = useSubmit()
  const matches = useMatches()
  const signingOut = navigation.formAction === '/logout'
  const signOut = () => submit(null, { method: 'post', action: '/logout', replace: true })
  const { title = 'Admin', parent } = matches.at(-1)?.handle ?? {}
  const context = useMemo(() => ({
    setAction, notify: (message, tone = 'success') => setToast({ message, tone, id: Date.now() })
  }), [])

  useEffect(() => { setDrawer(false) }, [location.pathname])

  useEffect(() => {
    document.title = title + ' | The Dripp Store Admin'
  }, [title])

  useEffect(() => {
    if (location.state?.notice === 'Password updated.') context.notify('Password updated.')
  }, [location.state, context])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(timer)
  }, [toast])

  return <LayoutContext.Provider value={context}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <div className="admin-shell">
      <div className="desktop-sidebar"><Sidebar user={user} onSignOut={signOut} signingOut={signingOut} /></div>
      <div className={backgroundUrl ? 'workspace workspace-with-background' : 'workspace'}
        style={backgroundUrl ? { '--workspace-background': 'url("' + backgroundUrl + '")' } : undefined}>
        <TopBar title={title} parent={parent} action={action} onMenu={() => setDrawer(true)} />
        <main id="main-content" className="main-content" tabIndex={-1}><Outlet /></main>
      </div>
    </div>
    {drawer && <Modal title="Admin navigation" onClose={() => setDrawer(false)} className="drawer-dialog">
      <Sidebar onNavigate={() => setDrawer(false)} user={user} onSignOut={signOut} signingOut={signingOut} />
    </Modal>}
    <Toast toast={toast} onDismiss={() => setToast(null)} />
  </LayoutContext.Provider>
}
