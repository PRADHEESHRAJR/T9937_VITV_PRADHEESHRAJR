import { NavLink, useLocation } from 'react-router-dom'
import {
  Activity, BarChart3, Brain, Pencil, MapPin, Shield, Cpu, Zap, AlertTriangle
} from 'lucide-react'
import { useState, useEffect } from 'react'

const navItems = [
  { to: '/', label: 'Live Dashboard', icon: Activity },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/pipeline-map', label: 'Pipeline Map', icon: MapPin },
  { to: '/ai-diagnostics', label: 'AI Diagnostics', icon: Brain },
  { to: '/manual-input', label: 'Manual Input', icon: Pencil },
  { to: '/mcp-flow', label: 'MCP Flow', icon: Cpu },
  { to: '/safety', label: 'Safety Protocols', icon: Shield },
]


export default function Navbar() {
  const [time, setTime] = useState(new Date())
  const [alarmCount] = useState(3)
  const location = useLocation()

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <header className="sticky top-0 z-50 border-b" style={{ borderColor: 'var(--border)', background: 'rgba(9,9,11,0.95)', backdropFilter: 'blur(20px)' }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b" style={{ borderColor: 'rgba(39,39,42,0.5)' }}>
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #f59e0b22, #f43f5e22)', border: '1px solid #f59e0b44' }}>
              <Zap size={20} style={{ color: '#f59e0b' }} className="animate-pulse" />
            </div>
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-green-500 border-2"
              style={{ borderColor: 'var(--dark)', animation: 'pulse 2s infinite' }} />
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight glow-text" style={{ color: '#f59e0b', fontFamily: 'JetBrains Mono' }}>
              RAGuard
            </h1>
            <p className="text-xs text-slate-500">Agentic-IoT Pipeline Monitor v2.0</p>
          </div>
        </div>

        {/* Status indicators */}
        <div className="hidden md:flex items-center gap-4">
          <StatusPill label="SCADA" status="ONLINE" color="#10b981" />
          <StatusPill label="RAGuard" status="ACTIVE" color="#f59e0b" />
          <StatusPill label="MCP" status="SECURED" color="#f43f5e" />
          {alarmCount > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
              style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}>
              <AlertTriangle size={14} style={{ color: '#ef4444' }} />
              <span className="text-xs font-semibold" style={{ color: '#ef4444' }}>
                {alarmCount} Active Alarms
              </span>
            </div>
          )}
        </div>

        {/* Clock */}
        <div className="text-right">
          <p className="text-base font-mono font-bold" style={{ color: '#f59e0b' }}>
            {time.toLocaleTimeString('en-IN', { hour12: false })}
          </p>
          <p className="text-xs text-slate-500">
            {time.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex items-center gap-1 px-6 py-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'text-amber-400 bg-amber-400/10 border border-amber-400/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`
            }
          >
            <Icon size={16} />
            <span className="hidden sm:inline">{label}</span>
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

function StatusPill({ label, status, color }: { label: string; status: string; color: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-1 rounded-full" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
      <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: color }} />
      <span className="text-xs font-mono font-semibold" style={{ color }}>
        {label} <span className="opacity-70">{status}</span>
      </span>
    </div>
  )
}
