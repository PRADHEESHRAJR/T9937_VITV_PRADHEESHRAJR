import { ReactNode } from 'react'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface TelemetryCardProps {
  title: string
  value: string | number
  unit: string
  icon: ReactNode
  trend?: 'up' | 'down' | 'stable'
  trendValue?: string
  color?: string
  status?: 'normal' | 'warning' | 'critical' | 'info'
  subtext?: string
}

const statusColors = {
  normal: '#10b981',
  warning: '#f59e0b',
  critical: '#ef4444',
  info: '#f59e0b',
}

export default function TelemetryCard({
  title, value, unit, icon, trend, trendValue, color = '#f59e0b', status = 'info', subtext
}: TelemetryCardProps) {
  const statusColor = statusColors[status]

  return (
    <div className="glass-card p-5 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-200">
      {/* Background gradient */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `radial-gradient(circle at top right, ${color}08 0%, transparent 60%)` }} />

      {/* Status indicator bar */}
      <div className="absolute top-0 left-0 right-0 h-0.5"
        style={{ background: `linear-gradient(90deg, transparent, ${statusColor}, transparent)` }} />

      <div className="flex items-start justify-between mb-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</div>
        <div className="p-2 rounded-lg" style={{ background: `${color}15`, color }}>
          {icon}
        </div>
      </div>

      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-3xl font-bold font-mono" style={{ color }}>
          {typeof value === 'number' ? value.toFixed(1) : value}
        </span>
        <span className="text-sm text-slate-400">{unit}</span>
      </div>

      {subtext && (
        <p className="text-xs text-slate-500 mb-2">{subtext}</p>
      )}

      {trend && (
        <div className="flex items-center gap-1.5 mt-2">
          {trend === 'up' && <TrendingUp size={13} className="text-red-400" />}
          {trend === 'down' && <TrendingDown size={13} className="text-green-400" />}
          {trend === 'stable' && <Minus size={13} className="text-slate-400" />}
          <span className="text-xs" style={{
            color: trend === 'up' ? '#ef4444' : trend === 'down' ? '#10b981' : '#94a3b8'
          }}>
            {trendValue}
          </span>
        </div>
      )}

      {/* Status dot */}
      <div className="absolute bottom-3 right-3">
        <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: statusColor }} />
      </div>
    </div>
  )
}
