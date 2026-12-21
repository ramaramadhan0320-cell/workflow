import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { errorMessage, resetTokens, setSessionExpiredHandler, setTokens } from '../api/client'
import { api, type ApiUser } from '../api/services'
import { clearTokens, loadTokens, saveTokens } from './token-store'
import type { SessionUser } from '../data/mock'

export type SignInResult = { ok: true } | { ok: false; message: string }

interface AuthValue {
  user: SessionUser | null
  initializing: boolean
  signIn: (username: string, password: string) => Promise<SignInResult>
  signOut: () => void
}

const AuthContext = createContext<AuthValue | null>(null)

function toSessionUser(user: ApiUser): SessionUser {
  return {
    id: user.id,
    username: user.username,
    name: user.username,
    role: user.role.charAt(0).toUpperCase() + user.role.slice(1),
    email: user.email ?? '',
    initials: user.username.slice(0, 2).toUpperCase(),
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [initializing, setInitializing] = useState(true)

  // Restore a persisted session on start: load tokens, then validate by
  // fetching the profile (the client refreshes the access token on 401).
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const tokens = await loadTokens()
      if (tokens.access) {
        setTokens(tokens)
        try {
          const response = await api.profile()
          if (!cancelled) setUser(toSessionUser(response.data))
        } catch {
          resetTokens()
          await clearTokens()
        }
      }
      if (!cancelled) setInitializing(false)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // When a refresh fails, drop the session so the UI returns to login.
  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null))
    return () => setSessionExpiredHandler(null)
  }, [])

  const value = useMemo<AuthValue>(
    () => ({
      user,
      initializing,
      signIn: async (username, password) => {
        try {
          const response = await api.login(username, password)
          const tokens = { access: response.token, refresh: response.refresh_token }
          setTokens(tokens)
          await saveTokens(tokens)
          setUser(toSessionUser(response.user))
          return { ok: true }
        } catch (error) {
          return { ok: false, message: errorMessage(error) }
        }
      },
      signOut: () => {
        resetTokens()
        setUser(null)
        void clearTokens()
      },
    }),
    [user, initializing],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return ctx
}
