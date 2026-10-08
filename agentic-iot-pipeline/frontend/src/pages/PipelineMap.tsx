import { useScadaData } from '../hooks/useScadaData'
import { AlertTriangle, Wifi, WifiOff } from 'lucide-react'

function getSegmentColor(seg: any): string {
  if (seg.alarm_rate > 0.5) return '#ef4444'
  if (seg.alarm_rate > 0.3) return '#f59e0b'
  if (seg.dominant_event === 'degradation') return '#f43f5e'
  return '#10b981'
}

function getStatusLabel(seg: any): string {
  if (seg.alarm_rate > 0.5) return 'CRITICAL'
  if (seg.alarm_rate > 0.3) return 'HIGH RISK'
  if (seg.dominant_event === 'degradation') return 'DEGRADED'
  return 'NORMAL'
}

export default function PipelineMap() {
  const { segments, loading, error } = useScadaData()

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-12 h-12 rounded-full border-2 border-amber-400/20 border-t-amber-400 animate-spin" />
    </div>
  )

  if (error) return <div className="p-8 text-red-400 text-center">{error}</div>

  // Sort segments by ID
  const sorted = [...segments].sort((a, b) => a.segment_id - b.segment_id)
  const critical = sorted.filter(s => s.alarm_rate > 0.5).length
  const highRisk = sorted.filter(s => s.alarm_rate > 0.3 && s.alarm_rate <= 0.5).length
  const normal = sorted.filter(s => s.alarm_rate <= 0.3).length

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#f59e0b' }}>Pipeline Network Map</h1>
          <p className="text-sm text-slate-500 mt-1">Real-time health status across all {segments.length} pipeline segments</p>
        </div>
        <div className="flex items-center gap-3">
          <LegendBadge color="#ef4444" label={`${critical} Critical`} />
          <LegendBadge color="#f59e0b" label={`${highRisk} High Risk`} />
          <LegendBadge color="#10b981" label={`${normal} Normal`} />
        </div>
      </div>

      {/* SVG Pipeline Diagram */}
      <div className="glass-card p-6">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Network Topology View</h2>
        <div className="overflow-x-auto">
          <svg width="100%" height="320" viewBox="0 0 1100 320" className="min-w-[800px]">
            <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Main pipeline lines */}
            <line x1="50" y1="80" x2="1050" y2="80" stroke="rgba(245,158,11,0.2)" strokeWidth="8" strokeLinecap="round" />
            <line x1="50" y1="160" x2="1050" y2="160" stroke="rgba(245,158,11,0.2)" strokeWidth="8" strokeLinecap="round" />
            <line x1="50" y1="240" x2="1050" y2="240" stroke="rgba(245,158,11,0.2)" strokeWidth="8" strokeLinecap="round" />
            <line x1="550" y1="80" x2="550" y2="240" stroke="rgba(245,158,11,0.15)" strokeWidth="4" />
            <line x1="300" y1="80" x2="300" y2="160" stroke="rgba(245,158,11,0.15)" strokeWidth="4" />
            <line x1="800" y1="160" x2="800" y2="240" stroke="rgba(245,158,11,0.15)" strokeWidth="4" />

            {/* Flow direction arrows */}
            {[150, 350, 550, 750, 950].map(x => (
              <polygon key={x} points={`${x},73 ${x+12},80 ${x},87`} fill="rgba(245,158,11,0.4)" />
            ))}

            {/* Segment nodes on 3 lines */}
            {sorted.slice(0, 17).map((seg, i) => {
              const row = Math.floor(i / 6)
              const col = i % 6
              const x = 80 + col * 180
              const y = 80 + row * 80
              const color = getSegmentColor(seg)
              const isAlarm = seg.alarm_rate > 0.3

              return (
                <g key={seg.segment_id} filter={isAlarm ? "url(#glow)" : undefined}>
                  {/* Node circle */}
                  <circle cx={x} cy={y} r={20} fill={`${color}20`} stroke={color} strokeWidth={isAlarm ? 2.5 : 1.5} />
                  {isAlarm && (
                    <circle cx={x} cy={y} r={24} fill="none" stroke={color} strokeWidth={0.5} opacity={0.5}>
                      <animate attributeName="r" values="24;28;24" dur="2s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.5;0;0.5" dur="2s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="middle"
                    fill={color} fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
                    {seg.segment_id}
                  </text>
                  <text x={x} y={y + 28} textAnchor="middle" fill="#64748b" fontSize="8">
                    {(seg.alarm_rate * 100).toFixed(0)}%
                  </text>
                  {isAlarm && (
                    <text x={x} y={y - 28} textAnchor="middle" fill={color} fontSize="8" fontWeight="bold">
                      ⚠
                    </text>
                  )}
                </g>
              )
            })}

            {/* Legend */}
            <text x="50" y="300" fill="#64748b" fontSize="10">Pipeline Network — Segment Health Monitor | © RAGuard 2025</text>
          </svg>
        </div>
      </div>

      {/* Segment Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-8 xl:grid-cols-10 gap-2">
        {sorted.map(seg => {
          const color = getSegmentColor(seg)
          const status = getStatusLabel(seg)
          return (
            <div
              key={seg.segment_id}
              className="rounded-xl p-3 text-center relative overflow-hidden group hover:scale-105 transition-transform duration-200 cursor-pointer"
              style={{ background: `${color}10`, border: `1px solid ${color}30` }}
              title={`Segment ${seg.segment_id}: Avg Pressure ${seg.avg_pressure.toFixed(1)} PSI | Alarm Rate ${(seg.alarm_rate * 100).toFixed(1)}%`}
            >
              {seg.alarm_rate > 0.3 && (
                <div className="absolute top-1 right-1">
                  <AlertTriangle size={10} style={{ color }} />
                </div>
              )}
              <div className="text-xs font-bold font-mono mb-1" style={{ color }}>{seg.segment_id}</div>
              <div className="w-8 h-8 rounded-full mx-auto mb-1 flex items-center justify-center"
                style={{ background: `${color}20`, border: `1px solid ${color}40` }}>
                {seg.alarm_rate > 0.3
                  ? <WifiOff size={14} style={{ color }} />
                  : <Wifi size={14} style={{ color }} />
                }
              </div>
              <div className="text-xs" style={{ color }} title={status}>
                {seg.alarm_rate > 0.5 ? '🔴' : seg.alarm_rate > 0.3 ? '🟡' : '🟢'}
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono">
                {seg.avg_pressure.toFixed(0)}p
              </div>
            </div>
          )
        })}
      </div>

      {/* Detailed Table */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Segment Detail Report</h2>
        <div className="overflow-x-auto">
          <table className="data-table w-full">
            <thead>
              <tr>
                <th className="text-left">Segment</th>
                <th className="text-right">Avg Pressure</th>
                <th className="text-right">Avg Flow</th>
                <th className="text-right">Avg Temp</th>
                <th className="text-right">Alarm Rate</th>
                <th className="text-center">Dominant Event</th>
                <th className="text-right">Health Score</th>
                <th className="text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(seg => {
                const color = getSegmentColor(seg)
                const status = getStatusLabel(seg)
                return (
                  <tr key={seg.segment_id}>
                    <td className="font-mono font-bold" style={{ color: '#f59e0b' }}>SEG-{seg.segment_id}</td>
                    <td className="text-right font-mono text-sm" style={{ color: seg.avg_pressure > 85 ? '#f59e0b' : '#94a3b8' }}>
                      {seg.avg_pressure.toFixed(1)} PSI
                    </td>
                    <td className="text-right font-mono text-sm text-slate-400">{seg.avg_flow_rate.toFixed(2)} L/min</td>
                    <td className="text-right font-mono text-sm text-slate-400">{seg.avg_temperature.toFixed(1)}°C</td>
                    <td className="text-right font-mono text-sm" style={{ color }}>
                      {(seg.alarm_rate * 100).toFixed(1)}%
                    </td>
                    <td className="text-center text-sm capitalize text-slate-300">{seg.dominant_event}</td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(39,39,42,0.5)' }}>
                          <div className="h-full rounded-full" style={{ width: `${seg.health_score}%`, background: color }} />
                        </div>
                        <span className="text-xs font-mono" style={{ color }}>{seg.health_score.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="text-center">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
                        style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
                        {status}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function LegendBadge({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs"
      style={{ background: `${color}15`, border: `1px solid ${color}30`, color }}>
      <span className="w-2 h-2 rounded-full" style={{ background: color }} />
      {label}
    </div>
  )
}
