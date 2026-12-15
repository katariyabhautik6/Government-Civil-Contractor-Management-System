import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { DEFAULT_SETTINGS } from '../services/seedData.js'
import { readStorage, STORAGE_KEYS, writeStorage } from '../services/storage.js'

const ThemeContext = createContext(null)

function getInitialTheme() {
  const settings = readStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  return settings?.theme === 'dark' ? 'dark' : 'light'
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme)

  useEffect(() => {
    const root = document.documentElement
    const isDark = theme === 'dark'
    root.classList.toggle('dark', isDark)

    const themeMeta = document.querySelector('meta[name="theme-color"]')
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#020617' : '#ffffff')
    }

    const currentSettings = readStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
    writeStorage(STORAGE_KEYS.settings, {
      ...DEFAULT_SETTINGS,
      ...currentSettings,
      theme,
    })
  }, [theme])

  const setTheme = useCallback((nextTheme) => {
    setThemeState(nextTheme === 'dark' ? 'dark' : 'light')
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return ctx
}
