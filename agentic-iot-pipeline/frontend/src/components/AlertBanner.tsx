import { AlertTriangle, X, Info, CheckCircle, OctagonAlert } from 'lucide-react'
import { useState } from 'react'

interface AlertBannerProps {
  type: 'critical' | 'warning' | 'info' | 'success'
  title: string
  message: string
  dismissible?: boolean
  timestamp?: string
}

const alertConfig = {
  critical: {
    bg: 'rgba(239,68,68,0.12)',
    border: 'rgba(239,68,68,0.4)',
    color: '#ef4444',
    Icon: OctagonAlert,
  },
  warning: {
    bg: 'rgba(245,158,11,0.12)',
    border: 'rgba(245,158,11,0.4)',
    color: '#f59e0b',
    Icon: AlertTriangle,
  },
  info: {
    bg: 'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.3)',
    color: '#f59e0b',
    Icon: Info,
  },
  success: {
    bg: 'rgba(16,185,129,0.1)',
    border: 'rgba(16,185,129,0.3)',
    color: '#10b981',
    Icon: CheckCircle,
  },
}

export default function AlertBanner({ type, title, message, dismissible = true, timestamp }: AlertBannerProps) {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null

  const { bg, border, color, Icon } = alertConfig[type]

  return (
    <div
      className="flex items-start gap-3 p-4 rounded-xl fade-in"
      style={{ background: bg, border: `1px solid ${border}` }}
    >
      <Icon size={18} style={{ color, flexShrink: 0, marginTop: 2 }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-sm font-semibold" style={{ color }}>{title}</span>
          {timestamp && (
            <span className="text-xs text-slate-500 font-mono">{timestamp}</span>
          )}
        </div>
        <p className="text-sm text-slate-400 leading-relaxed">{message}</p>
      </div>
      {dismissible && (
        <button
          onClick={() => setDismissed(true)}
          className="p-1 rounded hover:bg-white/5 transition-colors"
        >
          <X size={14} className="text-slate-500" />
        </button>
      )}
    </div>
  )
}
