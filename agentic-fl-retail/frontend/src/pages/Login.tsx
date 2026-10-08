import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Zap, Eye, EyeOff, AlertCircle, Loader2, Shield, ChevronRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import type { UserRole } from '../types'

interface DemoAccount {
  username: string
  password: string
  role: UserRole
  label: string
  color: string
  description: string
  icon: string
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    username: 'admin', password: 'admin123', role: 'admin',
    label: 'Admin', color: '#f43f5e',
    description: 'Full access to all pages and FL controls',
    icon: '👑',
  },
  {
    username: 'supervisor', password: 'super123', role: 'supervisor',
    label: 'Supervisor', color: '#f59e0b',
    description: 'View all dashboards, run FL rounds',
    icon: '🏢',
  },
  {
    username: 'analyst', password: 'analyst123', role: 'analyst',
    label: 'Analyst', color: '#0ea5e9',
    description: 'View stores, predictions, explore data',
    icon: '📊',
  },
  {
    username: 'viewer', password: 'view123', role: 'viewer',
    label: 'Viewer', color: '#64748b',
    description: 'Read-only: Dashboard & Data Explorer',
    icon: '👁️',
  },
]

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(username, password)
      navigate('/')
    } catch (err: any) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (acc: DemoAccount) => {
    setUsername(acc.username)
    setPassword(acc.password)
    setError(null)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'radial-gradient(ellipse at 20% 50%, rgba(14,165,233,0.08) 0%, transparent 60%), radial-gradient(ellipse at 80% 50%, rgba(139,92,246,0.08) 0%, transparent 60%), #080c14' }}>

      {/* Floating Background Orbs */}
      <div className="fixed top-20 left-20 w-96 h-96 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #0ea5e9, transparent)' }} />
      <div className="fixed bottom-20 right-20 w-96 h-96 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #8b5cf6, transparent)' }} />

      <div className="w-full max-w-md relative">

        {/* Logo Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #8b5cf6 100%)', boxShadow: '0 0 40px rgba(14,165,233,0.3)' }}>
              <Zap className="w-8 h-8 text-white" />
            </div>
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-surface-950 animate-pulse" />
          </div>
          <h1 className="text-2xl font-bold text-white">Agentic-FL</h1>
          <p className="text-slate-400 text-sm mt-1">Retail Intelligence Platform</p>
        </div>

        {/* Login Card */}
        <div className="glass-card p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-slate-100">Sign in to your account</h2>
            <p className="text-sm text-slate-500 mt-1">Access the Federated Learning dashboard</p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex items-center gap-2 p-3 mb-5 rounded-xl bg-rose-500/10 border border-rose-500/20">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span className="text-sm text-rose-300">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter username"
                required
                autoFocus
                className="input-field"
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="input-field pr-10"
                />
                <button type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</>
                : <><ChevronRight className="w-4 h-4" /> Sign In</>
              }
            </button>
          </form>

          {/* Demo Role Quick-Fill */}
          <div className="mt-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex-1 h-px bg-white/5" />
              <span className="text-xs text-slate-600 font-medium">Quick Login — Demo Roles</span>
              <div className="flex-1 h-px bg-white/5" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map(acc => (
                <button key={acc.role} type="button"
                  onClick={() => fillDemo(acc)}
                  className="group flex items-start gap-2.5 p-3 rounded-xl text-left transition-all duration-200"
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: `1px solid rgba(255,255,255,0.06)`,
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = acc.color + '44'
                    ;(e.currentTarget as HTMLElement).style.background = acc.color + '11'
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)'
                    ;(e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)'
                  }}>
                  <span className="text-base leading-none mt-0.5">{acc.icon}</span>
                  <div>
                    <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      {acc.label}
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full font-mono"
                        style={{ background: acc.color + '22', color: acc.color }}>
                        {acc.username}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">{acc.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Security note */}
          <div className="flex items-center gap-2 mt-6 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
            <Shield className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
            <p className="text-[11px] text-slate-600">
              Session secured with JWT — no data ever leaves your local machine
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-slate-700 mt-6">
          Agentic-FL v1.0 · Federated Learning · Privacy-Preserving AI
        </p>
      </div>
    </div>
  )
}
