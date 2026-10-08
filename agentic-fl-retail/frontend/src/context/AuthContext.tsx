import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import type { User, UserRole } from '../types'

interface AuthContextValue {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  hasPage: (path: string) => boolean
  canRunFL: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

const PAGE_PERMISSIONS: Record<UserRole, string[]> = {
  admin:      ['/', '/federated', '/stores', '/agent', '/predict', '/explorer', '/tomorrow'],
  supervisor: ['/', '/federated', '/stores', '/predict', '/explorer', '/tomorrow'],
  analyst:    ['/', '/stores', '/predict', '/explorer', '/tomorrow'],
  viewer:     ['/', '/explorer', '/tomorrow'],
}

const FL_RUNNERS: UserRole[] = ['admin', 'supervisor']

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)

  // Restore session from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('afl_token')
    const storedUser = localStorage.getItem('afl_user')
    if (storedToken && storedUser) {
      try {
        setToken(storedToken)
        setUser(JSON.parse(storedUser))
      } catch {
        localStorage.removeItem('afl_token')
        localStorage.removeItem('afl_user')
      }
    }
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const form = new URLSearchParams()
    form.append('username', username)
    form.append('password', password)

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Invalid username or password')
    }

    const data = await res.json()
    setToken(data.access_token)
    setUser(data.user)
    localStorage.setItem('afl_token', data.access_token)
    localStorage.setItem('afl_user', JSON.stringify(data.user))
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    localStorage.removeItem('afl_token')
    localStorage.removeItem('afl_user')
  }, [])

  const hasPage = useCallback((path: string): boolean => {
    if (!user) return false
    const allowed = PAGE_PERMISSIONS[user.role] ?? []
    return allowed.includes(path)
  }, [user])

  const canRunFL = user ? FL_RUNNERS.includes(user.role) : false

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!user, login, logout, hasPage, canRunFL }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
