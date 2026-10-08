import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, Wifi, WifiOff, Cpu, LogOut } from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { ROLE_LABELS, ROLE_COLORS } from '../../types'

const routeLabels: Record<string, { title: string; sub: string }> = {
  '/':          { title: 'Mission Control',      sub: 'Federated Learning Overview' },
  '/federated': { title: 'Federated Round',      sub: 'FL Training & Aggregation Engine' },
  '/stores':    { title: 'Store Analytics',      sub: 'Per-Node Performance Deep Dive' },
  '/agent':     { title: 'Agent Orchestrator',   sub: 'Autonomous LLM Aggregation Control' },
  '/predict':   { title: 'Sales Prediction',     sub: 'Manual Input → AI Forecast' },
  '/explorer':  { title: 'Data Explorer',        sub: 'Rossmann Store Sales Dataset' },
  '/tomorrow':  { title: 'Tomorrow Forecast',    sub: 'Predict tomorrow sales from today data' },
}

export default function Header() {
  const location  = useLocation()
  const navigate  = useNavigate()
  const { user, logout } = useAuth()
  const info      = routeLabels[location.pathname] || { title: 'Agentic-FL', sub: '' }

  const [ollamaOk, setOllamaOk] = useState<boolean | null>(null)
  const [time, setTime]         = useState(new Date())

  const roleColor = user ? ROLE_COLORS[user.role] : '#64748b'
  const roleLabel = user ? ROLE_LABELS[user.role] : ''

  useEffect(() => {
    const checkOllama = async () => {
      try {
        const s = await api.agentStatus()
        setOllamaOk(s.ollama_available)
      } catch {
        setOllamaOk(false)
      }
    }
    checkOllama()
    const interval = setInterval(checkOllama, 30000)
    const timer    = setInterval(() => setTime(new Date()), 1000)
    return () => { clearInterval(interval); clearInterval(timer) }
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header
      className="flex items-center justify-between px-6 py-4 border-b border-white/5 flex-shrink-0"
      style={{ background: 'rgba(15, 20, 32, 0.95)', backdropFilter: 'blur(20px)' }}
    >
      {/* Page title */}
      <div>
        <h1 className="text-xl font-bold text-slate-100">{info.title}</h1>
        <p className="text-xs text-slate-500 mt-0.5">{info.sub}</p>
      </div>

      <div className="flex items-center gap-3">
        {/* Clock */}
        <div className="text-xs font-mono text-slate-500 hidden md:block">
          {time.toLocaleTimeString()}
        </div>

        {/* Ollama status */}
        <div
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <Cpu className="w-3.5 h-3.5 text-slate-500" />
          {ollamaOk === null ? (
            <span className="text-xs text-slate-500">Checking...</span>
          ) : ollamaOk ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs text-emerald-400 font-medium">Ollama Online</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs text-amber-400 font-medium">Ollama Offline</span>
            </>
          )}
        </div>

        {/* Notification bell */}
        <button className="relative w-9 h-9 flex items-center justify-center rounded-xl transition-colors hover:bg-white/5">
          <Bell className="w-4 h-4 text-slate-400" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-400 rounded-full" />
        </button>

        {/* User avatar + role */}
        {user && (
          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-medium text-slate-200">{user.full_name}</div>
              <div className="text-[10px] font-semibold" style={{ color: roleColor }}>{roleLabel}</div>
            </div>
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
              style={{ background: roleColor, boxShadow: `0 0 12px ${roleColor}55` }}
            >
              {user.avatar}
            </div>
          </div>
        )}

        {/* Logout button in header — always visible */}
        <button
          onClick={handleLogout}
          title="Sign Out"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all duration-200 border border-white/5 hover:border-rose-500/20"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden md:inline">Sign Out</span>
        </button>
      </div>
    </header>
  )
}
