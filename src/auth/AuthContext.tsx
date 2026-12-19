import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { errorMessage, setAccessToken } from '../api/client'
import { api, type ApiUser } from '../api/services'
import type { SessionUser } from '../data/mock'

export type SignInResult = { ok: true } | { ok: false; message: string }

interface AuthValue {
  user: SessionUser | null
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

  const value = useMemo<AuthValue>(
    () => ({
      user,
      signIn: async (username, password) => {
        try {
          const response = await api.login(username, password)
          setAccessToken(response.token)
          setUser(toSessionUser(response.user))
          return { ok: true }
        } catch (error) {
          return { ok: false, message: errorMessage(error) }
        }
      },
      signOut: () => {
        setAccessToken(null)
        setUser(null)
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return ctx
}
