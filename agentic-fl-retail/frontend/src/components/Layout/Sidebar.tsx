import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Network, Store, Bot,
  TrendingUp, Database, Zap, LogOut, Lock, CalendarDays,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useAuth } from '../../context/AuthContext'
import { ROLE_LABELS, ROLE_COLORS } from '../../types'

const NAV_ITEMS = [
  { to: '/',          icon: LayoutDashboard, label: 'Dashboard',         exact: true },
  { to: '/federated', icon: Network,         label: 'Federated Round' },
  { to: '/stores',    icon: Store,           label: 'Store Analytics' },
  { to: '/agent',     icon: Bot,             label: 'Agent Orchestrator' },
  { to: '/predict',   icon: TrendingUp,      label: 'Prediction' },
  { to: '/explorer',  icon: Database,        label: 'Data Explorer' },
  { to: '/tomorrow',  icon: CalendarDays,    label: 'Tomorrow Forecast' },
]

export default function Sidebar() {
  const { user, hasPage, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const roleColor = user ? ROLE_COLORS[user.role] : '#64748b'
  const roleLabel = user ? ROLE_LABELS[user.role] : ''

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col h-full"
      style={{
        background: 'linear-gradient(180deg, #0f1420 0%, #080c14 100%)',
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }}>

      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5 flex-shrink-0">
        <div className="relative">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #8b5cf6 100%)' }}>
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-surface-950 animate-pulse" />
        </div>
        <div>
          <div className="text-sm font-bold text-slate-100">Agentic-FL</div>
          <div className="text-xs text-slate-500">Retail Intelligence</div>
        </div>
      </div>

      {/* User Role Badge */}
      {user && (
        <div className="px-4 py-3 mx-3 mt-3 rounded-xl flex-shrink-0"
          style={{ background: roleColor + '11', border: `1px solid ${roleColor}33` }}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
              style={{ background: roleColor }}>
              {user.avatar}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-200 truncate">{user.full_name}</div>
              <div className="text-[10px] font-medium px-1.5 py-0.5 rounded-full inline-block mt-0.5"
                style={{ background: roleColor + '22', color: roleColor }}>
                {roleLabel}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Nav — scrollable so logout is never hidden */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto min-h-0">
        <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider px-3 mb-2">
          Navigation
        </div>
        {NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => {
          const allowed = hasPage(to)
          return (
            <div key={to} className="relative">
              {allowed ? (
                <NavLink
                  to={to}
                  end={exact}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group',
                      isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                    )
                  }
                  style={({ isActive }) => isActive ? {
                    background: 'linear-gradient(135deg, rgba(14,165,233,0.15) 0%, rgba(139,92,246,0.1) 100%)',
                    borderLeft: '2px solid #0ea5e9',
                    boxShadow: 'inset 0 0 20px rgba(14,165,233,0.05)',
                  } : undefined}>
                  {({ isActive }) => (
                    <>
                      <Icon className={clsx(
                        'w-4 h-4 flex-shrink-0 transition-colors',
                        isActive ? 'text-primary-400' : 'text-slate-500 group-hover:text-slate-300'
                      )} />
                      {label}
                    </>
                  )}
                </NavLink>
              ) : (
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 cursor-not-allowed select-none">
                  <Icon className="w-4 h-4 flex-shrink-0 text-slate-700" />
                  <span>{label}</span>
                  <Lock className="w-3 h-3 ml-auto text-slate-700" />
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Footer: Privacy note + Logout — always visible, never scrolls away */}
      <div className="px-4 py-4 border-t border-white/5 space-y-2 flex-shrink-0">
        <div className="glass-card p-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <div>
            <div className="text-xs font-medium text-emerald-400">Privacy Protected</div>
            <div className="text-xs text-slate-600">Data never leaves nodes</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all duration-200 border border-white/5 hover:border-rose-500/20"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
