import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import { readBackground, readTheme, removeBackground, saveBackground, saveTheme } from '../services/appearance.js'

const AppearanceContext = createContext(null)
export const useAppearance = () => useContext(AppearanceContext)

export default function AppearanceProvider({ userId, children }) {
  const [theme, setTheme] = useState(() => readTheme(userId))
  const [themeError, setThemeError] = useState('')
  const [background, setBackground] = useState(null)
  const [backgroundUrl, setBackgroundUrl] = useState('')
  const [backgroundBusy, setBackgroundBusy] = useState(true)
  const [backgroundError, setBackgroundError] = useState('')

  useLayoutEffect(() => {
    const root = document.documentElement
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      root.dataset.adminTheme = theme === 'system' ? (system.matches ? 'dark' : 'light') : theme
    }
    apply()
    if (theme === 'system') system.addEventListener('change', apply)
    return () => {
      system.removeEventListener('change', apply)
      delete root.dataset.adminTheme
    }
  }, [theme])

  useEffect(() => {
    let active = true
    readBackground(userId).then(file => {
      if (active) setBackground(file ?? null)
    }).catch(() => {
      if (active) setBackgroundError('Could not load the background saved in this browser.')
    }).finally(() => {
      if (active) setBackgroundBusy(false)
    })
    return () => { active = false }
  }, [userId])

  useLayoutEffect(() => {
    if (!background) {
      setBackgroundUrl('')
      return
    }
    const url = URL.createObjectURL(background)
    setBackgroundUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [background])

  function changeTheme(value) {
    setTheme(value)
    try {
      saveTheme(userId, value)
      setThemeError('')
    } catch {
      setThemeError('Applied for this session. This browser could not save the preference.')
    }
  }

  async function changeBackground(file) {
    setBackgroundBusy(true)
    setBackgroundError('')
    try {
      if (file) await saveBackground(userId, file)
      else await removeBackground(userId)
      setBackground(file)
    } catch (error) {
      setBackgroundError(error.message)
    } finally {
      setBackgroundBusy(false)
    }
  }

  return <AppearanceContext.Provider value={{
    theme, themeError, changeTheme, background, backgroundUrl, backgroundBusy, backgroundError, changeBackground
  }}>{children}</AppearanceContext.Provider>
}
