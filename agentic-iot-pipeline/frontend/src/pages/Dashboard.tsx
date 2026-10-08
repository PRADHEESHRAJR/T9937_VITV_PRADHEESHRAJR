import { useState, useEffect, useRef } from 'react'
import { useScadaData } from '../hooks/useScadaData'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, BarChart, Bar, Legend, ReferenceLine
} from 'recharts'
import {
  Gauge, Droplets, Thermometer, Zap, AlertTriangle, CheckCircle2, Activity,
  RefreshCw, Clock, TrendingUp, Database, Wifi, WifiOff
} from 'lucide-react'
import TelemetryCard from '../components/TelemetryCard'
import AlertBanner from '../components/AlertBanner'
import axios from 'axios'

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card p-3 text-xs">
        <p className="text-slate-400 mb-2 font-mono">{label}</p>
        {payload.map((p: any) => (
          <p key={p.name} style={{ color: p.color }}>
            {p.name}: <span className="font-bold">{p.value?.toFixed(2)}</span>
          </p>
        ))}
      </div>
    )
  }
  return null
}

function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <div className="w-16 h-16 rounded-full border-2 border-amber-400/20 border-t-amber-400 animate-spin" />
      <p className="text-slate-400 text-sm animate-pulse">Connecting to SCADA system...</p>
    </div>
  )
}

const EVENT_COLORS: Record<string, string> = {
  normal: '#10b981',
  blockage: '#ef4444',
  leak: '#f59e0b',
  surge: '#f43f5e',
  degradation: '#06b6d4',
}

export default function Dashboard() {
  const { summary, timeSeries, events, alarms, loading, error, lastUpdate, refetch } = useScadaData()

  // Live refresh state — stores last 60 live readings for the sparkline
  const [liveData, setLiveData] = useState<any[]>([])
  const [liveReading, setLiveReading] = useState<any>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [autoLive, setAutoLive] = useState(false)
  const autoLiveRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Merge base time series with live data points for charts
  const chartData = [...(timeSeries || []).slice(-120), ...liveData].slice(-150)

  async function handleLiveRefresh() {
    setRefreshing(true)
    try {
      const res = await axios.get('/api/live-refresh')
      const d = res.data
      setLiveReading(d)
      setLiveData(prev => {
        const next = [...prev, {
          timestamp: d.timestamp,
          pressure: d.pressure,
          flow_rate: d.flow_rate,
          temperature: d.temperature,
          energy_consumption: d.energy_consumption,
          pump_speed: d.pump_speed,
          event_type: d.event_type,
        }]
        return next.slice(-60) // keep last 60 live readings
      })
    } catch (e) {
      console.error('Live refresh failed', e)
    } finally {
      setRefreshing(false)
    }
  }

  function toggleAutoLive() {
    if (autoLive) {
      if (autoLiveRef.current) clearInterval(autoLiveRef.current)
      setAutoLive(false)
    } else {
      setAutoLive(true)
      handleLiveRefresh()
      autoLiveRef.current = setInterval(handleLiveRefresh, 5000)
    }
  }

  useEffect(() => {
    return () => { if (autoLiveRef.current) clearInterval(autoLiveRef.current) }
  }, [])

  if (loading) return <div className="p-8"><LoadingSpinner /></div>

  if (error) {
    return (
      <div className="p-8">
        <AlertBanner type="critical" title="Backend Connection Failed" message={error} dismissible={false} />
        <div className="mt-4 glass-card p-4 text-sm text-slate-400">
          <p className="font-semibold text-amber-400 mb-2">To start the backend:</p>
          <code className="block bg-black/30 p-3 rounded font-mono text-xs">cd backend &amp;&amp; python main.py</code>
        </div>
      </div>
    )
  }

  const recentAlarms = alarms.filter(a => a.severity === 'CRITICAL' || a.severity === 'HIGH').slice(0, 2)

  // Use live reading for KPI cards if available, else fall back to time series avg
  const latest5 = liveData.length > 0 ? liveData.slice(-5) : (timeSeries || []).slice(-5)
  const latestPressure   = latest5.reduce((s, r) => s + r.pressure, 0)          / (latest5.length || 1)
  const latestFlow       = latest5.reduce((s, r) => s + r.flow_rate, 0)         / (latest5.length || 1)
  const latestTemp       = latest5.reduce((s, r) => s + r.temperature, 0)       / (latest5.length || 1)
  const latestEnergy     = latest5.reduce((s, r) => s + r.energy_consumption, 0)/ (latest5.length || 1)

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#f59e0b' }}>
            SCADA Live Dashboard
          </h1>
          <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
            <Clock size={13} />
            Last updated: {lastUpdate.toLocaleTimeString()}
            <span className="text-slate-600">|</span>
            <Database size={13} />
            {summary?.total_records?.toLocaleString()} records / {summary?.total_segments} segments
            {liveData.length > 0 && (
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {liveData.length} live points
              </span>
            )}
          </p>
        </div>

        {/* Control buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleLiveRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all hover:scale-105 disabled:opacity-50"
            style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#f59e0b' }}
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>

          <button
            onClick={toggleAutoLive}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all hover:scale-105"
            style={{
              background: autoLive ? 'rgba(16,185,129,0.15)' : 'rgba(39,39,42,0.4)',
              border: `1px solid ${autoLive ? 'rgba(16,185,129,0.5)' : 'rgba(39,39,42,0.6)'}`,
              color: autoLive ? '#10b981' : '#64748b',
            }}
          >
            {autoLive ? <Wifi size={14} /> : <WifiOff size={14} />}
            {autoLive ? 'LIVE ON' : 'Auto-Live'}
          </button>

          <button
            onClick={refetch}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-500 hover:text-slate-300 transition-colors"
            style={{ border: '1px solid rgba(39,39,42,0.5)' }}
          >
            Reset to CSV
          </button>
        </div>
      </div>

      {/* Live reading flash banner */}
      {liveReading && liveReading.event_type !== 'normal' && (
        <AlertBanner
          type={liveReading.severity === 'CRITICAL' ? 'critical' : 'warning'}
          title={`🔴 LIVE: ${liveReading.severity} — ${liveReading.event_type.toUpperCase()} — Segment ${liveReading.segment_id}`}
          message={`Pressure: ${liveReading.pressure} PSI | Flow: ${liveReading.flow_rate} L/min | Temp: ${liveReading.temperature}°C | ${liveReading.timestamp}`}
          timestamp={liveReading.timestamp}
        />
      )}

      {/* Historical Alarms */}
      {recentAlarms.length > 0 && (
        <div className="space-y-2">
          {recentAlarms.map((alarm, i) => (
            <AlertBanner
              key={i}
              type={alarm.severity === 'CRITICAL' ? 'critical' : 'warning'}
              title={`${alarm.severity}: ${alarm.event_type.toUpperCase()} — Segment ${alarm.segment_id}`}
              message={`Pressure: ${alarm.pressure} PSI | Flow: ${alarm.flow_rate} L/min | Temp: ${alarm.temperature}°C | ${alarm.timestamp}`}
              timestamp={alarm.timestamp}
            />
          ))}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <TelemetryCard
          title="Avg Pressure"
          value={latestPressure}
          unit="PSI"
          icon={<Gauge size={18} />}
          color="#f59e0b"
          status={latestPressure > 90 ? 'critical' : latestPressure > 80 ? 'warning' : 'normal'}
          trend={latestPressure > 80 ? 'up' : 'stable'}
          trendValue={`${((latestPressure - (summary?.avg_pressure || 75)) / (summary?.avg_pressure || 75) * 100).toFixed(1)}% vs avg`}
          subtext={`Max: ${summary?.max_pressure?.toFixed(1)} | Min: ${summary?.min_pressure?.toFixed(1)}`}
        />
        <TelemetryCard
          title="Flow Rate"
          value={latestFlow}
          unit="L/min"
          icon={<Droplets size={18} />}
          color="#f43f5e"
          status={latestFlow < 2.5 ? 'critical' : latestFlow < 3.5 ? 'warning' : 'normal'}
          trend={latestFlow < 3.5 ? 'down' : 'stable'}
          trendValue={`Avg: ${summary?.avg_flow_rate?.toFixed(2)} L/min`}
        />
        <TelemetryCard
          title="Temperature"
          value={latestTemp}
          unit="°C"
          icon={<Thermometer size={18} />}
          color="#f59e0b"
          status={latestTemp > 38 ? 'warning' : 'normal'}
          trend="stable"
          trendValue={`Avg: ${summary?.avg_temperature?.toFixed(1)}°C`}
        />
        <TelemetryCard
          title="Energy"
          value={latestEnergy}
          unit="kWh"
          icon={<Zap size={18} />}
          color="#10b981"
          status={latestEnergy > 45 ? 'warning' : 'normal'}
          trend={latestEnergy > 40 ? 'up' : 'stable'}
          trendValue={`Avg: ${summary?.avg_energy?.toFixed(1)} kWh`}
        />
      </div>

      {/* Anomaly Rate Banner */}
      <div className="glass-card p-4 flex items-center gap-6">
        <div className="flex items-center gap-3">
          <AlertTriangle size={20} style={{ color: '#f59e0b' }} />
          <div>
            <p className="text-xs text-slate-400">Overall Anomaly Rate</p>
            <p className="text-xl font-bold font-mono" style={{ color: '#f59e0b' }}>
              {summary?.anomaly_rate?.toFixed(1)}%
            </p>
          </div>
        </div>
        <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(39,39,42,0.5)' }}>
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{
              width: `${summary?.anomaly_rate || 0}%`,
              background: (summary?.anomaly_rate || 0) > 30
                ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                : 'linear-gradient(90deg, #10b981, #f59e0b)'
            }}
          />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 ml-4">
          {[
            { label: 'Blockage', value: summary?.blockage_count, color: '#ef4444' },
            { label: 'Leak', value: summary?.leak_count, color: '#f59e0b' },
            { label: 'Surge', value: summary?.surge_count, color: '#f43f5e' },
            { label: 'Degradation', value: summary?.degradation_count, color: '#06b6d4' },
          ].map(({ label, value, color }) => (
            <div key={label} className="text-center">
              <p className="text-xs text-slate-500">{label}</p>
              <p className="text-lg font-bold font-mono" style={{ color }}>{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pressure Time Series */}
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={16} style={{ color: '#f59e0b' }} />
            <h2 className="text-sm font-semibold text-slate-300">Pressure Over Time</h2>
            <span className="ml-auto text-xs font-mono px-2 py-0.5 rounded-full"
              style={{ background: liveData.length > 0 ? 'rgba(16,185,129,0.15)' : 'rgba(39,39,42,0.5)', color: liveData.length > 0 ? '#10b981' : '#64748b' }}>
              {liveData.length > 0 ? `⬤ LIVE (${liveData.length} pts)` : 'Last 150 readings'}
            </span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="pressureGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(39,39,42,0.5)" />
              <XAxis dataKey="timestamp" tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={v => v.split(' ')[1]} interval={20} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} domain={[40, 130]} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={90} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Alert', fill: '#f59e0b', fontSize: 10 }} />
              <Area type="monotone" dataKey="pressure" stroke="#f59e0b" fill="url(#pressureGrad)"
                strokeWidth={1.5} dot={false} name="Pressure (PSI)" isAnimationActive />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Flow Rate & Temperature */}
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Droplets size={16} style={{ color: '#f43f5e' }} />
            <h2 className="text-sm font-semibold text-slate-300">Flow Rate &amp; Temperature</h2>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(39,39,42,0.5)" />
              <XAxis dataKey="timestamp" tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={v => v.split(' ')[1]} interval={20} />
              <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <ReferenceLine yAxisId="left" y={2.5} stroke="#ef4444" strokeDasharray="4 4" />
              <Line yAxisId="left" type="monotone" dataKey="flow_rate" stroke="#f43f5e"
                strokeWidth={1.5} dot={false} name="Flow (L/min)" isAnimationActive />
              <Line yAxisId="right" type="monotone" dataKey="temperature" stroke="#f59e0b"
                strokeWidth={1.5} dot={false} name="Temp (°C)" isAnimationActive />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Energy Consumption */}
        <div className="glass-card p-5 lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <Zap size={16} style={{ color: '#10b981' }} />
            <h2 className="text-sm font-semibold text-slate-300">Energy Consumption vs Pump Speed</h2>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(39,39,42,0.5)" />
              <XAxis dataKey="timestamp" tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={v => v.split(' ')[1]} interval={20} />
              <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <ReferenceLine yAxisId="left" y={45} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Degradation', fill: '#ef4444', fontSize: 9 }} />
              <Line yAxisId="left" type="monotone" dataKey="energy_consumption" stroke="#10b981"
                strokeWidth={1.5} dot={false} name="Energy (kWh)" isAnimationActive />
              <Line yAxisId="right" type="monotone" dataKey="pump_speed" stroke="#f59e0b"
                strokeWidth={1} dot={false} name="Pump Speed (RPM)" opacity={0.5} isAnimationActive />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Event Distribution */}
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={16} style={{ color: '#f59e0b' }} />
            <h2 className="text-sm font-semibold text-slate-300">Event Distribution</h2>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Normal', key: 'normal', color: '#10b981' },
              { label: 'Blockage', key: 'blockage', color: '#ef4444' },
              { label: 'Surge', key: 'surge', color: '#f43f5e' },
              { label: 'Leak', key: 'leak', color: '#f59e0b' },
              { label: 'Degradation', key: 'degradation', color: '#06b6d4' },
            ].map(({ label, key, color }) => {
              const count = events[key] || 0
              const total = Object.values(events).reduce((a: number, b: any) => a + b, 0)
              const pct = total > 0 ? (count / total * 100) : 0
              return (
                <div key={key}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color }}>{label}</span>
                    <span className="text-slate-400 font-mono">{count} ({pct.toFixed(1)}%)</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(39,39,42,0.5)' }}>
                    <div className="h-full rounded-full transition-all duration-1000"
                      style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-4 pt-4 border-t" style={{ borderColor: 'rgba(39,39,42,0.5)' }}>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} style={{ color: '#10b981' }} />
              <span className="text-xs text-slate-400">
                <span className="font-bold" style={{ color: '#10b981' }}>{summary?.normal_count}</span> normal operations
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Alarms Table */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle size={16} style={{ color: '#f59e0b' }} />
          <h2 className="text-sm font-semibold text-slate-300">Recent Alarm Events</h2>
          <span className="ml-auto text-xs text-slate-500">Last 20 alarms</span>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table w-full">
            <thead>
              <tr>
                <th className="text-left">Timestamp</th>
                <th className="text-left">Segment</th>
                <th className="text-left">Event Type</th>
                <th className="text-right">Pressure</th>
                <th className="text-right">Flow Rate</th>
                <th className="text-right">Temperature</th>
                <th className="text-center">Severity</th>
              </tr>
            </thead>
            <tbody>
              {alarms.slice(0, 10).map((alarm, i) => (
                <tr key={i} className="fade-in">
                  <td className="font-mono text-xs text-slate-400">{alarm.timestamp}</td>
                  <td className="text-center">
                    <span className="px-2 py-1 rounded text-xs font-bold" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>
                      SEG-{alarm.segment_id}
                    </span>
                  </td>
                  <td><span className="capitalize text-slate-300">{alarm.event_type}</span></td>
                  <td className="text-right font-mono text-sm" style={{ color: alarm.pressure > 90 ? '#ef4444' : '#94a3b8' }}>
                    {alarm.pressure.toFixed(1)}
                  </td>
                  <td className="text-right font-mono text-sm" style={{ color: alarm.flow_rate < 2.5 ? '#ef4444' : '#94a3b8' }}>
                    {alarm.flow_rate.toFixed(2)}
                  </td>
                  <td className="text-right font-mono text-sm text-slate-400">{alarm.temperature.toFixed(1)}</td>
                  <td className="text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold badge-${alarm.severity.toLowerCase()}`}>
                      {alarm.severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
