import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { canAccessRoute, hasCapability, ROLE_META } from '../app/permissions.js'
import { readStorage, removeStorage, SESSION_KEY, writeStorage } from '../services/storage.js'
import { useData } from './DataContext.jsx'

const AuthContext = createContext(null)

function readInitialSessionUserId() {
  const persisted = readStorage(SESSION_KEY, null)
  if (persisted?.userId) return persisted.userId

  try {
    const sessionRaw = window.sessionStorage.getItem(SESSION_KEY)
    if (sessionRaw) {
      const parsed = JSON.parse(sessionRaw)
      if (parsed?.userId) return parsed.userId
    }
  } catch {
    // Ignore sessionStorage read errors
  }

  return null
}

/**
 * Simulated demo authentication backed by localStorage.
 * NOT secure production authentication — server-side auth is required in production.
 */
export function AuthProvider({ children }) {
  const { users, appendActivityLog } = useData()
  const [sessionUserId, setSessionUserId] = useState(readInitialSessionUserId)

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null
    const found = users.find((u) => u.id === sessionUserId && u.active !== false)
    return found || null
  }, [sessionUserId, users])

  const persistSession = useCallback((userId, remember) => {
    if (remember) {
      writeStorage(SESSION_KEY, {
        userId,
        remembered: true,
        signedInAt: new Date().toISOString(),
      })
      try {
        window.sessionStorage.removeItem(SESSION_KEY)
      } catch {
        // Ignore
      }
    } else {
      removeStorage(SESSION_KEY)
      try {
        window.sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify({
            userId,
            remembered: false,
            signedInAt: new Date().toISOString(),
          })
        )
      } catch {
        // Ignore
      }
    }
  }, [])

  const login = useCallback(
    (username, password, remember = true) => {
      const trimmedUser = String(username || '').trim().toLowerCase()
      const rawPass = String(password || '')

      if (!trimmedUser || !rawPass) {
        return {
          ok: false,
          error: 'Please enter both username and password.',
        }
      }

      const matched = users.find(
        (u) => u.username.toLowerCase() === trimmedUser && u.password === rawPass
      )

      if (!matched) {
        return {
          ok: false,
          error: 'Invalid username or password. Check the staff accounts list.',
        }
      }

      if (matched.active === false) {
        return {
          ok: false,
          error: 'This user account is marked inactive by Admin.',
        }
      }

      setSessionUserId(matched.id)
      persistSession(matched.id, remember)

      appendActivityLog({
        action: 'User Login',
        userId: matched.id,
        userName: matched.name,
        role: matched.role,
        relatedRecord: ROLE_META[matched.role]?.label || matched.role,
        description: `Signed into ContractorPro (${matched.office}).`,
      })

      return { ok: true, user: matched }
    },
    [users, persistSession, appendActivityLog]
  )

  const logout = useCallback(() => {
    if (currentUser) {
      appendActivityLog({
        action: 'User Logout',
        userId: currentUser.id,
        userName: currentUser.name,
        role: currentUser.role,
        relatedRecord: ROLE_META[currentUser.role]?.label || currentUser.role,
        description: 'Signed out of ContractorPro.',
      })
    }
    setSessionUserId(null)
    removeStorage(SESSION_KEY)
    try {
      window.sessionStorage.removeItem(SESSION_KEY)
    } catch {
      // Ignore
    }
  }, [currentUser, appendActivityLog])

  const currentRole = currentUser?.role || null
  const roleMeta = currentRole ? ROLE_META[currentRole] : null

  const value = {
    currentUser,
    currentRole,
    roleMeta,
    isAuthenticated: Boolean(currentUser),
    login,
    logout,
    canAccess: (path) => canAccessRoute(currentRole, path),
    hasCapability: (cap) => hasCapability(currentRole, cap),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
