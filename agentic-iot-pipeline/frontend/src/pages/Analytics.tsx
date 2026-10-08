import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { useScadaData } from '../hooks/useScadaData'
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, Radar, BarChart, Bar, Cell, Legend,
  ComposedChart, Line, LineChart, AreaChart, Area
} from 'recharts'
import {
  BarChart3, Cpu, TrendingUp, AlertTriangle,
  Wifi, WifiOff, RefreshCw, Activity, Zap, Droplets, Thermometer
} from 'lucide-react'

const COLORS = ['#10b981', '#ef4444', '#f43f5e', '#f59e0b', '#06b6d4']
const EVENT_COLOR: Record<string, string> = {
  normal: '#10b981', blockage: '#ef4444',
  leak: '#f59e0b', surge: '#f43f5e', degradation: '#06b6d4',
}

interface LiveReading {
  timestamp: string
  segment_id: number
  pressure: number
  flow_rate: number
  temperature: number
  energy_consumption: number
  pump_speed: number
  event_type: string
  severity: string
  alarm_triggered: number
}

function SectionHeader({ icon: Icon, title, subtitle, live }: {
  icon: any; title: string; subtitle?: string; live?: boolean
}) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="p-2 rounded-lg" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>
        <Icon size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <h2 className="text-sm font-semibold text-slate-200">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
      </div>
      {live && (
        <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 flex-shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping absolute" />
          <span className="w-2 h-2 rounded-full bg-emerald-400 relative" />
          LIVE
        </span>
      )}
    </div>
  )
}

export default function Analytics() {
  const { timeSeries, segments, events: baseEvents, summary, loading, error } = useScadaData()

  // Live mode state — persisted in sessionStorage so navigation doesn't reset it
  const [liveMode, setLiveMode]         = useState(() => sessionStorage.getItem('analytics_live') === 'true')
  const [liveReadings, setLiveReadings] = useState<LiveReading[]>([])
  const [fetching, setFetching]         = useState(false)
  const [liveCount, setLiveCount]       = useState(0)
  const [lastReading, setLastReading]   = useState<LiveReading | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const fetchingRef = useRef(false)

  // Single fetch — ref guards concurrent calls (no stale-closure issues)
  async function fetchLive() {
    if (fetchingRef.current) return
    fetchingRef.current = true
    setFetching(true)
    try {
      const res = await axios.get('/api/live-refresh')
      const r: LiveReading = res.data
      setLastReading(r)
      setLiveReadings(prev => [...prev, r].slice(-60))
      setLiveCount(c => c + 1)
    } catch (e) {
      console.error('Live fetch error', e)
    } finally {
      fetchingRef.current = false
      setFetching(false)
    }
  }

  // Manual toggle — saves preference to sessionStorage
  function toggleLive() {
    if (liveMode) {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
      sessionStorage.setItem('analytics_live', 'false')
      setLiveMode(false)
    } else {
      sessionStorage.setItem('analytics_live', 'true')
      setLiveMode(true)
      setLiveReadings([])
      setLiveCount(0)
      fetchLive()
      intervalRef.current = setInterval(fetchLive, 3000)
    }
  }

  // On mount: if live was ON before navigation → restart the interval automatically
  useEffect(() => {
    if (liveMode) {
      setLiveReadings([])
      setLiveCount(0)
      fetchLive()
      intervalRef.current = setInterval(fetchLive, 3000)
    }
    return () => {
      // Cleanup interval on unmount — but keep sessionStorage so it restarts on next visit
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-12 h-12 rounded-full border-2 border-amber-400/20 border-t-amber-400 animate-spin" />
    </div>
  )
  if (error) return <div className="p-8 text-center text-red-400"><p>{error}</p></div>

  // ── Derive chart data ─────────────────────────────────────────────────────
  // When live mode ON → use ONLY live readings so every new point is clearly visible
  // When live mode OFF → use full CSV dataset

  const showLive = liveMode && liveReadings.length > 0

  // Time-series line chart data
  const trendData = showLive
    ? liveReadings.map((r, i) => ({
        i,
        pressure: r.pressure,
        flow_rate: r.flow_rate,
        temperature: r.temperature,
        energy: r.energy_consumption,
        label: r.timestamp.slice(11, 19),   // HH:MM:SS
      }))
    : timeSeries.slice(-60).map((r, i) => ({
        i,
        pressure: r.pressure,
        flow_rate: r.flow_rate,
        temperature: r.temperature,
        energy: r.energy_consumption,
        label: r.timestamp.slice(11, 16),
      }))

  // Scatter data
  const activeTS = showLive ? liveReadings : timeSeries.slice(0, 500)
  const scatterNormal  = activeTS.filter((t: any) => t.event_type === 'normal')
  const scatterAnomaly = activeTS.filter((t: any) => t.event_type !== 'normal')

  // Event counts
  const liveEventCounts: Record<string, number> = liveReadings.reduce((acc, r) => {
    acc[r.event_type] = (acc[r.event_type] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const activeEvents = showLive ? liveEventCounts : baseEvents
  const totalEvents  = Object.values(activeEvents).reduce((a, b) => a + b, 0)

  const eventBarData = [{
    name: 'Events',
    normal:      activeEvents.normal      || 0,
    blockage:    activeEvents.blockage    || 0,
    leak:        activeEvents.leak        || 0,
    surge:       activeEvents.surge       || 0,
    degradation: activeEvents.degradation || 0,
  }]

  // Hourly bins — when live, bucket by reading index (groups of 5) so change is visible
  const hourlyBins = showLive
    ? Array.from({ length: Math.max(1, Math.ceil(liveReadings.length / 3)) }, (_, i) => {
        const slice = liveReadings.slice(i * 3, i * 3 + 3)
        return {
          hour: `R${i * 3 + 1}-${i * 3 + 3}`,
          pressure: slice.reduce((s, r) => s + r.pressure, 0) / (slice.length || 1),
          flow_rate: slice.reduce((s, r) => s + r.flow_rate, 0) / (slice.length || 1),
          alarms: slice.filter(r => r.alarm_triggered).length,
        }
      })
    : Array.from({ length: 17 }, (_, hour) => {
        const pts = timeSeries.filter(t => {
          const h = parseInt(t.timestamp.split(' ')[1]?.split(':')[0] || '0')
          return h === hour
        })
        return {
          hour: `${hour.toString().padStart(2, '0')}:00`,
          pressure: pts.length ? pts.reduce((s, r) => s + r.pressure, 0) / pts.length : 0,
          flow_rate: pts.length ? pts.reduce((s, r) => s + r.flow_rate, 0) / pts.length : 0,
          alarms: pts.filter(r => r.alarm_triggered).length,
        }
      })

  // Live KPI values
  const last5 = liveReadings.slice(-5)
  const livePressure = last5.length ? last5.reduce((s, r) => s + r.pressure, 0) / last5.length : summary?.avg_pressure
  const liveFlow     = last5.length ? last5.reduce((s, r) => s + r.flow_rate, 0) / last5.length : summary?.avg_flow_rate
  const liveTemp     = last5.length ? last5.reduce((s, r) => s + r.temperature, 0) / last5.length : summary?.avg_temperature
  const liveEnergy   = last5.length ? last5.reduce((s, r) => s + r.energy_consumption, 0) / last5.length : summary?.avg_energy
  const liveAnomalyRate = liveReadings.length
    ? (liveReadings.filter(r => r.event_type !== 'normal').length / liveReadings.length * 100)
    : summary?.anomaly_rate

  // Segment radar (always from CSV baseline — segment data doesn't change live)
  const topSegments = [...segments].sort((a, b) => b.alarm_rate - a.alarm_rate).slice(0, 8)
  const radarData   = topSegments.map(s => ({
    subject: `S${s.segment_id}`,
    health: s.health_score,
    alarmRate: s.alarm_rate * 100,
    pressure: s.avg_pressure,
  }))

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">

      {/* ── Header ─────────────────────────────────────── */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#f59e0b' }}>Pipeline Analytics</h1>
          <p className="text-sm text-slate-500 mt-1">
            {showLive
              ? <span className="text-emerald-400 font-medium">Live Mode active — showing {liveCount} real-time readings</span>
              : 'Statistical analysis of SCADA telemetry data'}
          </p>
        </div>

        {/* ── MANUAL Live Mode Button ── */}
        <button
          onClick={toggleLive}
          className="flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 hover:scale-105 select-none"
          style={{
            background: liveMode
              ? 'linear-gradient(135deg,rgba(16,185,129,.25),rgba(6,182,212,.15))'
              : 'rgba(39,39,42,.5)',
            border: `1.5px solid ${liveMode ? 'rgba(16,185,129,.6)' : 'rgba(39,39,42,.7)'}`,
            color: liveMode ? '#10b981' : '#64748b',
            boxShadow: liveMode ? '0 0 20px rgba(16,185,129,.2)' : 'none',
          }}
        >
          {liveMode ? <Wifi size={15} /> : <WifiOff size={15} />}
          {liveMode
            ? <><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />Live ON — Click to Stop</>
            : 'Start Live Mode'}
          {fetching && <RefreshCw size={12} className="animate-spin opacity-60 ml-1" />}
        </button>
      </div>

      {/* ── Latest reading flash row ──────────────────── */}
      {showLive && lastReading && (
        <div className="rounded-xl px-5 py-3 flex items-center gap-6 flex-wrap"
          style={{
            background: `${EVENT_COLOR[lastReading.event_type] || '#10b981'}12`,
            border: `1px solid ${EVENT_COLOR[lastReading.event_type] || '#10b981'}40`,
          }}>
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">Last Reading — Seg {lastReading.segment_id}</p>
            <p className="text-sm font-bold" style={{ color: EVENT_COLOR[lastReading.event_type] }}>
              ● {lastReading.event_type.toUpperCase()} · {lastReading.severity}
            </p>
          </div>
          {[
            { label: 'Pressure',    val: `${lastReading.pressure} PSI`,            color: '#f59e0b' },
            { label: 'Flow Rate',   val: `${lastReading.flow_rate} L/min`,          color: '#f43f5e' },
            { label: 'Temperature', val: `${lastReading.temperature}°C`,            color: '#06b6d4' },
            { label: 'Energy',      val: `${lastReading.energy_consumption} kWh`,   color: '#10b981' },
            { label: 'Pump Speed',  val: `${lastReading.pump_speed} RPM`,           color: '#7c3aed' },
          ].map(({ label, val, color }) => (
            <div key={label}>
              <p className="text-[10px] text-slate-500">{label}</p>
              <p className="text-sm font-mono font-bold" style={{ color }}>{val}</p>
            </div>
          ))}
          <p className="ml-auto text-xs font-mono text-slate-600">{lastReading.timestamp}</p>
        </div>
      )}

      {/* ── KPI Row ───────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Records',  value: showLive ? `${liveCount} live` : summary?.total_records?.toLocaleString(), color: '#f59e0b' },
          { label: 'Segments',       value: summary?.total_segments,                                                   color: '#f43f5e' },
          { label: 'Avg Pressure',   value: `${(livePressure || 0).toFixed(1)} PSI`,                                  color: '#10b981' },
          { label: 'Avg Flow',       value: `${(liveFlow || 0).toFixed(2)} L/min`,                                    color: '#06b6d4' },
          { label: 'Anomaly Rate',   value: `${(liveAnomalyRate || 0).toFixed(1)}%`,                                  color: '#ef4444' },
        ].map(({ label, value, color }) => (
          <div key={label} className="glass-card p-4 text-center relative overflow-hidden">
            {liveMode && <div className="absolute top-0 inset-x-0 h-0.5 animate-pulse"
              style={{ background: `linear-gradient(90deg,transparent,${color},transparent)` }} />}
            <p className="text-xs text-slate-500 mb-1">{label}</p>
            <p className="text-xl font-bold font-mono transition-all duration-500" style={{ color }}>{value}</p>
          </div>
        ))}
      </div>

      {/* ── Sensor Trend (always visible, updates live) ─ */}
      <div className="glass-card p-5">
        <SectionHeader
          icon={Activity}
          title={showLive ? `Live Sensor Trend — Last ${liveReadings.length} readings` : 'Sensor Trend — Last 60 CSV readings'}
          subtitle={showLive ? 'All values change every 3 seconds' : 'Switch to Live Mode to see real-time changes'}
          live={showLive}
        />
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={trendData} key={liveCount}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(39,39,42,.5)" />
            <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 9 }} interval={Math.max(1, Math.floor(trendData.length / 10))} />
            <YAxis yAxisId="p" tick={{ fill: '#64748b', fontSize: 10 }} domain={['auto', 'auto']} />
            <YAxis yAxisId="f" orientation="right" tick={{ fill: '#64748b', fontSize: 10 }} />
            <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #27272a', borderRadius: 8, fontSize: 11 }} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
            <Line yAxisId="p" type="monotone" dataKey="pressure"    stroke="#f59e0b" strokeWidth={2} dot={false} name="Pressure (PSI)"  isAnimationActive={false} />
            <Line yAxisId="f" type="monotone" dataKey="flow_rate"   stroke="#f43f5e" strokeWidth={2} dot={false} name="Flow (L/min)"     isAnimationActive={false} />
            <Line yAxisId="p" type="monotone" dataKey="temperature" stroke="#06b6d4" strokeWidth={1.5} dot={false} name="Temp (°C)"    strokeDasharray="4 2" isAnimationActive={false} />
            <Line yAxisId="f" type="monotone" dataKey="energy"      stroke="#10b981" strokeWidth={1.5} dot={false} name="Energy (kWh)" strokeDasharray="2 3" isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* ── Charts Row 1 ──────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Pressure/Alarm Bars */}
        <div className="glass-card p-5">
          <SectionHeader
            icon={BarChart3}
            title={showLive ? 'Pressure per Reading Group (Live)' : 'Hourly Avg Pressure Trend'}
            subtitle={showLive ? `Grouped by 3 readings · ${liveReadings.length} readings total` : 'Pressure by time of day'}
            live={showLive}
          />
          <ResponsiveContainer width="100%" height={220}>
            <ComposedChart data={hourlyBins} key={liveCount}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(39,39,42,.5)" />
              <XAxis dataKey="hour" tick={{ fill: '#64748b', fontSize: 9 }}
                interval={Math.max(0, Math.floor(hourlyBins.length / 8) - 1)} />
              <YAxis yAxisId="left"  tick={{ fill: '#64748b', fontSize: 10 }} domain={[40, 130]} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #27272a', borderRadius: 8, fontSize: 12 }} />
              <Bar     yAxisId="left"  dataKey="pressure"  fill="#f59e0b" fillOpacity={.75} name="Avg Pressure" radius={[2,2,0,0]} isAnimationActive={false} />
              <Line    yAxisId="right" type="monotone" dataKey="alarms" stroke="#ef4444" strokeWidth={2} name="Alarms" dot={{ fill: '#ef4444', r: 3 }} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Scatter */}
        <div className="glass-card p-5">
          <SectionHeader
            icon={TrendingUp}
            title="Pressure vs Flow Correlation"
            subtitle={showLive
              ? `${scatterNormal.length} normal · ${scatterAnomaly.length} anomaly (live only)`
              : 'CSV scatter — Normal vs Anomaly events'}
            live={showLive}
          />
          <ResponsiveContainer width="100%" height={220}>
            <ScatterChart key={liveCount}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(39,39,42,.5)" />
              <XAxis dataKey="pressure" name="Pressure" tick={{ fill: '#64748b', fontSize: 10 }} domain={[40, 130]}
                label={{ value: 'Pressure (PSI)', fill: '#64748b', fontSize: 10, position: 'insideBottom', offset: -5 }} />
              <YAxis dataKey="flow" name="Flow" tick={{ fill: '#64748b', fontSize: 10 }}
                label={{ value: 'Flow (L/min)', fill: '#64748b', fontSize: 10, angle: -90, position: 'insideLeft' }} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{ background: '#18181b', border: '1px solid #27272a', borderRadius: 8, fontSize: 12 }} />
              <Scatter
                name="Normal"
                data={scatterNormal.map((t: any) => ({ pressure: t.pressure, flow: t.flow_rate }))}
                fill="#10b981" fillOpacity={showLive ? .9 : .4}
              />
              <Scatter
                name="Anomaly"
                data={scatterAnomaly.map((t: any) => ({ pressure: t.pressure, flow: t.flow_rate }))}
                fill="#ef4444" fillOpacity={.9}
              />
            </ScatterChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 text-xs text-slate-500">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full" style={{ background: '#10b981' }} /> Normal ({scatterNormal.length})</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full" style={{ background: '#ef4444' }} /> Anomaly ({scatterAnomaly.length})</span>
          </div>
        </div>
      </div>

      {/* ── Charts Row 2 ──────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Radar — always CSV */}
        <div className="glass-card p-5">
          <SectionHeader icon={Cpu} title="Segment Health Radar" subtitle="Top 8 alarmed segments (CSV baseline)" />
          <ResponsiveContainer width="100%" height={270}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(39,39,42,.5)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} />
              <Radar name="Health" dataKey="health" stroke="#10b981" fill="#10b981" fillOpacity={.2} />
              <Radar name="Alarm %" dataKey="alarmRate" stroke="#ef4444" fill="#ef4444" fillOpacity={.15} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Alarm Rate by Segment */}
        <div className="glass-card p-5 lg:col-span-2">
          <SectionHeader icon={AlertTriangle} title="Alarm Rate by Segment" subtitle="Segments with highest alarm frequency (CSV baseline)" />
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={topSegments} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(39,39,42,.5)" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} domain={[0, 1]}
                tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
              <YAxis type="category" dataKey="segment_id" tick={{ fill: '#94a3b8', fontSize: 11 }}
                tickFormatter={v => `Seg ${v}`} width={55} />
              <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #27272a', borderRadius: 8, fontSize: 12 }}
                formatter={(v: number) => [`${(v * 100).toFixed(1)}%`, 'Alarm Rate']} />
              <Bar dataKey="alarm_rate" radius={[0, 4, 4, 0]} name="Alarm Rate">
                {topSegments.map((e, i) => (
                  <Cell key={i} fill={e.alarm_rate > 0.5 ? '#ef4444' : e.alarm_rate > 0.3 ? '#f59e0b' : '#10b981'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Event Distribution ────────────────────────── */}
      <div className="glass-card p-5">
        <SectionHeader
          icon={BarChart3}
          title="Event Type Distribution"
          subtitle={showLive
            ? `Live counts — ${liveReadings.length} readings so far this session`
            : 'Total events across full CSV dataset'}
          live={showLive}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={eventBarData} key={liveCount}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(39,39,42,.5)" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #27272a', borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <Bar dataKey="normal"      stackId="a" fill="#10b981" name="Normal"      isAnimationActive={false} />
              <Bar dataKey="blockage"    stackId="a" fill="#ef4444" name="Blockage"    isAnimationActive={false} />
              <Bar dataKey="leak"        stackId="a" fill="#f59e0b" name="Leak"        isAnimationActive={false} />
              <Bar dataKey="surge"       stackId="a" fill="#f43f5e" name="Surge"       isAnimationActive={false} />
              <Bar dataKey="degradation" stackId="a" fill="#06b6d4" name="Degradation" radius={[4,4,0,0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>

          <div className="space-y-2.5 self-center">
            {Object.entries(activeEvents).map(([event, count], i) => {
              const pct = totalEvents > 0 ? (count / totalEvents * 100) : 0
              return (
                <div key={event} className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: EVENT_COLOR[event] || COLORS[i % COLORS.length] }} />
                  <span className="text-sm text-slate-300 capitalize w-24">{event}</span>
                  <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(39,39,42,.5)' }}>
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: EVENT_COLOR[event] || COLORS[i % COLORS.length] }} />
                  </div>
                  <span className="text-xs font-mono text-slate-400 w-28 text-right">
                    {count.toLocaleString()} ({pct.toFixed(1)}%)
                  </span>
                </div>
              )
            })}
            {showLive && (
              <p className="text-xs text-emerald-400 pt-2 border-t border-white/5">
                ● Counts update every 3 s — session total: {liveCount} readings
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
