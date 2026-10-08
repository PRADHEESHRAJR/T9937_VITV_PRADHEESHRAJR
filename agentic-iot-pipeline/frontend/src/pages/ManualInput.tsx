import { useState, useRef } from 'react'
import axios from 'axios'
import {
  Pencil, Send, AlertTriangle, CheckCircle2, Loader2, Brain, ShieldCheck,
  Gauge, Droplets, Thermometer, Zap, Activity, RotateCcw, Cpu,
  UploadCloud, FileText, X, BookOpen, Shield
} from 'lucide-react'
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts'

interface Reading {
  segment_id: number
  pressure: number
  flow_rate: number
  temperature: number
  valve_status: number
  pump_state: number
  pump_speed: number
  compressor_state: number
  energy_consumption: number
}

const defaultReading: Reading = {
  segment_id: 1, pressure: 75.0, flow_rate: 4.5, temperature: 32.0,
  valve_status: 1, pump_state: 1, pump_speed: 1300,
  compressor_state: 1, energy_consumption: 25.0,
}

const anomalyPresets = [
  { label: '🔴 Blockage', desc: 'High pressure + low flow', reading: { segment_id: 16, pressure: 98.49, flow_rate: 1.61, temperature: 30.61, valve_status: 2, pump_state: 1, pump_speed: 1368.7, compressor_state: 1, energy_consumption: 37.07 } },
  { label: '🟡 Leak',     desc: 'Low pressure + low flow', reading: { segment_id: 7,  pressure: 56.7,  flow_rate: 2.2,  temperature: 31.2,  valve_status: 0, pump_state: 1, pump_speed: 1572.3, compressor_state: 1, energy_consumption: 39.55 } },
  { label: '🟠 Surge',    desc: 'Very high pressure spike', reading: { segment_id: 27, pressure: 107.5, flow_rate: 5.47, temperature: 30.7,  valve_status: 1, pump_state: 1, pump_speed: 1224.4, compressor_state: 1, energy_consumption: 29.72 } },
  { label: '🔵 Degradation', desc: 'Low pump + high energy', reading: { segment_id: 33, pressure: 77.68, flow_rate: 4.9, temperature: 31.31, valve_status: 1, pump_state: 1, pump_speed: 864.6, compressor_state: 0, energy_consumption: 55.0 } },
]

const NORMAL = { pressure: 76, flow_rate: 4.4, temperature: 32, energy_consumption: 26, pump_speed: 1300 }

const severityColor: Record<string, string> = {
  CRITICAL: '#ef4444', HIGH: '#f59e0b', MEDIUM: '#f43f5e', NORMAL: '#10b981',
}

function Field({ label, name, value, onChange, min, max, step = 0.01, icon: Icon, color = '#f59e0b' }: any) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <Icon size={12} style={{ color }} />{label}
      </label>
      <input type="number" name={name} value={value} onChange={onChange} min={min} max={max} step={step}
        className="w-full rounded-lg px-3 py-2 text-sm font-mono outline-none transition-colors focus:ring-1"
        style={{ background: 'rgba(24,24,27,0.8)', border: '1px solid rgba(39,39,42,0.7)', color: '#e2e8f0' }} />
      <div className="flex justify-between text-xs text-slate-600">
        <span>{min}</span>
        <span className="text-slate-400 font-mono font-bold" style={{ color }}>{parseFloat(value).toFixed(step < 1 ? 2 : 0)}</span>
        <span>{max}</span>
      </div>
      <input type="range" value={value} min={min} max={max} step={step} onChange={onChange} name={name}
        className="w-full h-1 rounded-full cursor-pointer accent-amber-400" />
    </div>
  )
}

interface DocUploadProps {
  type: 'technical' | 'safety'
  onUploaded: (info: { filename: string; chunks: number }) => void
}

function DocUpload({ type, onUploaded }: DocUploadProps) {
  const [file, setFile]       = useState<File | null>(null)
  const [status, setStatus]   = useState<'idle'|'uploading'|'done'|'error'>('idle')
  const [info, setInfo]       = useState<{ filename: string; chunks: number } | null>(null)
  const [errMsg, setErrMsg]   = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const isTech = type === 'technical'
  const color  = isTech ? '#00d4ff' : '#7c3aed'
  const Icon   = isTech ? BookOpen : Shield
  const label  = isTech ? 'Technical Manual' : 'Safety Protocols'
  const endpoint = isTech ? '/api/upload-technical' : '/api/upload-safety'

  async function handleUpload() {
    if (!file) return
    setStatus('uploading')
    setErrMsg('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await axios.post(endpoint, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      const uploadInfo = { filename: res.data.filename, chunks: res.data.chunks_created }
      setInfo(uploadInfo)
      setStatus('done')
      onUploaded(uploadInfo)
    } catch (e: any) {
      setErrMsg(e?.response?.data?.detail || 'Upload failed')
      setStatus('error')
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f) { setFile(f); setStatus('idle') }
  }

  return (
    <div className="rounded-xl p-4 space-y-3"
      style={{ background: 'rgba(24,24,27,0.6)', border: `1px solid ${color}25` }}>
      <div className="flex items-center gap-2">
        <Icon size={14} style={{ color }} />
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color }}>{label}</p>
        {status === 'done' && info && (
          <span className="ml-auto flex items-center gap-1 text-xs text-emerald-400 font-medium">
            <CheckCircle2 size={11} /> {info.chunks} chunks loaded
          </span>
        )}
      </div>

      {/* Drop zone */}
      <div
        onDrop={handleDrop} onDragOver={e => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors hover:border-opacity-60"
        style={{ borderColor: `${color}40`, background: `${color}05` }}>
        <UploadCloud size={20} className="mx-auto mb-1" style={{ color: `${color}80` }} />
        {file ? (
          <div className="flex items-center justify-center gap-2 text-xs text-slate-300">
            <FileText size={12} style={{ color }} />
            <span className="truncate max-w-[160px]">{file.name}</span>
            <button onClick={e => { e.stopPropagation(); setFile(null); setStatus('idle') }}>
              <X size={12} className="text-slate-500 hover:text-red-400" />
            </button>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Drop <strong>.txt</strong> file here or click to browse</p>
        )}
        <input ref={inputRef} type="file" accept=".txt,.pdf" className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) { setFile(f); setStatus('idle') } }} />
      </div>

      {file && status !== 'done' && (
        <button onClick={handleUpload} disabled={status === 'uploading'}
          className="w-full py-2 rounded-lg text-xs font-semibold transition-all hover:scale-[1.01] disabled:opacity-50 flex items-center justify-center gap-2"
          style={{ background: `${color}20`, border: `1px solid ${color}50`, color }}>
          {status === 'uploading' ? <><Loader2 size={13} className="animate-spin" />Rebuilding FAISS index...</> : <><UploadCloud size={13} />Upload &amp; Rebuild Index</>}
        </button>
      )}

      {status === 'done' && info && (
        <p className="text-xs text-slate-500 text-center">
          ✅ <span className="text-slate-300">{info.filename}</span> → {info.chunks} vector chunks indexed. AI will now use this document.
        </p>
      )}
      {status === 'error' && <p className="text-xs text-red-400">⚠️ {errMsg}</p>}
    </div>
  )
}

export default function ManualInput() {
  const [reading, setReading] = useState<Reading>(defaultReading)
  const [result, setResult]   = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [techDoc, setTechDoc] = useState<{ filename: string; chunks: number } | null>(null)
  const [safetyDoc, setSafetyDoc] = useState<{ filename: string; chunks: number } | null>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target
    setReading(r => ({ ...r, [name]: parseFloat(value) || 0 }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError(''); setResult(null)
    try {
      const res = await axios.post('/api/diagnose', { reading, include_ai: true })
      setResult(res.data)
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Backend connection failed.')
    } finally {
      setLoading(false)
    }
  }

  function loadPreset(preset: typeof anomalyPresets[0]) {
    setReading({ ...defaultReading, ...preset.reading }); setResult(null); setError('')
  }

  // Build mini-chart data comparing current vs normal
  const miniData = [
    { name: 'Normal', pressure: NORMAL.pressure, flow_rate: NORMAL.flow_rate, temperature: NORMAL.temperature, energy: NORMAL.energy_consumption },
    { name: 'Current', pressure: reading.pressure, flow_rate: reading.flow_rate, temperature: reading.temperature, energy: reading.energy_consumption },
    ...(result ? [{ name: 'Result', pressure: result.reading.pressure, flow_rate: result.reading.flow_rate, temperature: result.reading.temperature, energy: result.reading.energy_consumption }] : [])
  ]

  return (
    <div className="p-6 max-w-screen-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: '#f59e0b' }}>Manual SCADA Input</h1>
        <p className="text-sm text-slate-500 mt-1">
          Enter telemetry data manually to trigger the RAGuard AI diagnostic pipeline
          {(techDoc || safetyDoc) && (
            <span className="ml-3 text-emerald-400 font-medium">
              | Custom docs: {[techDoc && '📗 Tech', safetyDoc && '📕 Safety'].filter(Boolean).join(', ')}
            </span>
          )}
        </p>
      </div>

      {/* Presets */}
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Quick Anomaly Presets</p>
        <div className="flex flex-wrap gap-2">
          {anomalyPresets.map(preset => (
            <button key={preset.label} onClick={() => loadPreset(preset)}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-all hover:scale-105"
              style={{ background: 'rgba(39,39,42,0.5)', border: '1px solid rgba(39,39,42,0.8)', color: '#94a3b8' }}>
              {preset.label}
              <span className="text-xs text-slate-500 ml-2">{preset.desc}</span>
            </button>
          ))}
          <button onClick={() => { setReading(defaultReading); setResult(null) }}
            className="px-3 py-2 rounded-xl text-sm flex items-center gap-1.5 text-slate-500 hover:text-slate-300 transition-colors"
            style={{ border: '1px solid rgba(39,39,42,0.5)' }}>
            <RotateCcw size={13} /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Left: Input Form + Doc Upload */}
        <div className="xl:col-span-2 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="glass-card p-5">
              <h2 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
                <Pencil size={15} style={{ color: '#f59e0b' }} />
                Sensor Readings — Segment {reading.segment_id}
              </h2>
              <div className="mb-4">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1">Segment ID (1-50)</label>
                <select name="segment_id" value={reading.segment_id} onChange={handleChange}
                  className="w-full rounded-lg px-3 py-2 text-sm font-mono outline-none"
                  style={{ background: 'rgba(24,24,27,0.8)', border: '1px solid rgba(39,39,42,0.7)', color: '#e2e8f0' }}>
                  {Array.from({ length: 50 }, (_, i) => i + 1).map(n => (
                    <option key={n} value={n}>Segment {n}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-4">
                <Field label="Pressure (PSI)" name="pressure" value={reading.pressure} onChange={handleChange} min={40} max={130} step={0.1} icon={Gauge} color="#f59e0b" />
                <Field label="Flow Rate (L/min)" name="flow_rate" value={reading.flow_rate} onChange={handleChange} min={1} max={8} step={0.01} icon={Droplets} color="#f43f5e" />
                <Field label="Temperature (°C)" name="temperature" value={reading.temperature} onChange={handleChange} min={20} max={50} step={0.1} icon={Thermometer} color="#f59e0b" />
                <Field label="Energy Consumption (kWh)" name="energy_consumption" value={reading.energy_consumption} onChange={handleChange} min={5} max={70} step={0.1} icon={Zap} color="#10b981" />
                <Field label="Pump Speed (RPM)" name="pump_speed" value={reading.pump_speed} onChange={handleChange} min={0} max={2000} step={10} icon={Activity} color="#06b6d4" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { label: 'Valve Status', name: 'valve_status', options: [{ v: 0, l: 'Closed' }, { v: 1, l: 'Open' }, { v: 2, l: 'Partial' }] },
                  { label: 'Pump State', name: 'pump_state', options: [{ v: 0, l: 'Off' }, { v: 1, l: 'On' }] },
                  { label: 'Compressor', name: 'compressor_state', options: [{ v: 0, l: 'Off' }, { v: 1, l: 'On' }] },
                ].map(({ label, name, options }) => (
                  <div key={name}>
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1">{label}</label>
                    <select name={name} value={(reading as any)[name]} onChange={handleChange}
                      className="w-full rounded-lg px-2 py-1.5 text-xs font-mono outline-none"
                      style={{ background: 'rgba(24,24,27,0.8)', border: '1px solid rgba(39,39,42,0.7)', color: '#e2e8f0' }}>
                      {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-sm transition-all hover:scale-[1.01] disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.25), rgba(244,63,94,0.25))', border: '1px solid rgba(245,158,11,0.4)', color: '#f59e0b' }}>
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              {loading ? 'Running RAGuard Analysis...' : 'Submit for AI Diagnosis'}
            </button>
            {error && (
              <div className="p-3 rounded-xl text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
                ⚠️ {error}
              </div>
            )}
          </form>

          {/* ── DOCUMENT UPLOAD SECTION ─────────────────────────────── */}
          <div className="glass-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <UploadCloud size={15} style={{ color: '#00d4ff' }} />
              Upload RAG Knowledge Documents
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Upload your own <strong className="text-slate-400">.txt</strong> files to replace the default manuals.
              The AI diagnostic output will be based <strong className="text-emerald-400">only on your uploaded documents</strong>.
            </p>
            <DocUpload type="technical" onUploaded={setTechDoc} />
            <DocUpload type="safety"    onUploaded={setSafetyDoc} />
          </div>

          {/* ── LIVE PREVIEW MINI CHARTS ────────────────────────────── */}
          <div className="glass-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Activity size={15} style={{ color: '#f59e0b' }} />
              Live Parameter Preview
            </h2>
            <p className="text-xs text-slate-500">Current values vs dataset normal baseline</p>

            {/* Pressure mini chart */}
            <div>
              <p className="text-xs text-slate-500 mb-1">Pressure (PSI)</p>
              <ResponsiveContainer width="100%" height={80}>
                <AreaChart data={miniData} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                  <defs>
                    <linearGradient id="pMini" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="2 2" stroke="rgba(39,39,42,0.4)" />
                  <ReferenceLine y={90} stroke="#ef4444" strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} />
                  <YAxis domain={[40, 130]} tick={{ fill: '#64748b', fontSize: 9 }} width={28} />
                  <Tooltip contentStyle={{ background: '#0a0f1e', border: '1px solid #27272a', fontSize: 11 }} />
                  <Area type="monotone" dataKey="pressure" stroke="#f59e0b" fill="url(#pMini)" strokeWidth={2} dot={{ fill: '#f59e0b', r: 3 }} isAnimationActive />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Flow + Energy mini chart */}
            <div>
              <p className="text-xs text-slate-500 mb-1">Flow Rate (L/min) &amp; Energy (kWh)</p>
              <ResponsiveContainer width="100%" height={80}>
                <LineChart data={miniData} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                  <CartesianGrid strokeDasharray="2 2" stroke="rgba(39,39,42,0.4)" />
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 9 }} width={28} />
                  <Tooltip contentStyle={{ background: '#0a0f1e', border: '1px solid #27272a', fontSize: 11 }} />
                  <Line type="monotone" dataKey="flow_rate" stroke="#f43f5e" strokeWidth={2} dot={{ fill: '#f43f5e', r: 3 }} name="Flow" isAnimationActive />
                  <Line type="monotone" dataKey="energy" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 3 }} name="Energy" isAnimationActive />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right: Results Panel */}
        <div className="xl:col-span-3">
          {!result && !loading && (
            <div className="glass-card p-8 text-center h-full flex flex-col items-center justify-center gap-4">
              <div className="w-20 h-20 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(245,158,11,0.08)', border: '2px dashed rgba(245,158,11,0.2)' }}>
                <Brain size={36} style={{ color: 'rgba(245,158,11,0.4)' }} />
              </div>
              <div>
                <p className="text-slate-400 text-sm">Enter telemetry values and submit to run the</p>
                <p className="text-slate-300 font-semibold">RAGuard Multi-RAG Diagnostic Pipeline</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs text-slate-500 mt-2">
                {['Multi-RAG FAISS retrieval', 'Technical manual lookup', 'Safety protocol validation', 'Ollama phi3 reasoning'].map(f => (
                  <div key={f} className="flex items-center gap-2 px-3 py-2 rounded-lg"
                    style={{ background: 'rgba(24,24,27,0.5)', border: '1px solid rgba(39,39,42,0.4)' }}>
                    <CheckCircle2 size={12} style={{ color: '#10b981' }} />{f}
                  </div>
                ))}
              </div>
              {(techDoc || safetyDoc) && (
                <div className="mt-3 p-3 rounded-xl text-xs text-emerald-400 text-center"
                  style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
                  Custom documents loaded — AI will use your uploaded content
                </div>
              )}
            </div>
          )}

          {loading && (
            <div className="glass-card p-8 text-center flex flex-col items-center justify-center gap-4 h-full">
              <div className="relative">
                <div className="w-20 h-20 rounded-full border-2 border-amber-400/20 border-t-amber-400 animate-spin" />
                <div className="absolute inset-2 rounded-full border border-rose-500/30 border-b-rose-500 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
              </div>
              <div className="space-y-1">
                {['Detecting anomaly patterns...', 'Querying Technical FAISS DB...', 'Querying Safety Protocol DB...', 'RAGuard Multi-RAG cross-referencing...', 'phi3 generating AI recommendation...', 'Validating against safety constraints...'].map((step, i) => (
                  <p key={i} className="text-xs text-slate-400 flex items-center justify-center gap-2"
                    style={{ animationDelay: `${i * 0.5}s`, opacity: 0.6 + i * 0.07 }}>
                    <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#f59e0b' }} />{step}
                  </p>
                ))}
              </div>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-4">
              {/* Status Card */}
              <div className="glass-card p-5 flex items-start gap-4">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: `${severityColor[result.pipeline_status] || '#10b981'}12`, border: `2px solid ${severityColor[result.pipeline_status] || '#10b981'}40` }}>
                  <AlertTriangle size={24} style={{ color: severityColor[result.pipeline_status] || '#10b981' }} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <p className="text-2xl font-bold font-mono" style={{ color: severityColor[result.pipeline_status] || '#10b981' }}>
                      {result.pipeline_status}
                    </p>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold capitalize"
                      style={{ background: `${severityColor[result.pipeline_status] || '#10b981'}15`, color: severityColor[result.pipeline_status] || '#10b981', border: `1px solid ${severityColor[result.pipeline_status] || '#10b981'}30` }}>
                      {result.anomaly_detection.event_type}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div><span className="text-slate-500">Pressure:</span> <span className="font-mono text-slate-200">{result.reading.pressure} PSI</span></div>
                    <div><span className="text-slate-500">Flow:</span> <span className="font-mono text-slate-200">{result.reading.flow_rate} L/min</span></div>
                    <div><span className="text-slate-500">Temp:</span> <span className="font-mono text-slate-200">{result.reading.temperature}°C</span></div>
                  </div>
                </div>
                <div className="text-xs text-right">
                  <p className="text-slate-500">AI Engine</p>
                  <p style={{ color: result.ollama_available ? '#10b981' : '#f59e0b' }}>
                    {result.ollama_available ? '🟢 Ollama phi3' : '🟡 Rule-Based'}
                  </p>
                  {(techDoc || safetyDoc) && <p className="text-emerald-400 mt-1">📎 Custom docs</p>}
                </div>
              </div>

              {/* Anomalies */}
              {result.anomaly_detection.anomalies.length > 0 && (
                <div className="glass-card p-4 space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: '#f59e0b' }}>⚡ Detected Anomalies</h3>
                  {result.anomaly_detection.anomalies.map((a: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-sm p-2.5 rounded-lg"
                      style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
                      <AlertTriangle size={14} style={{ color: '#f59e0b', flexShrink: 0, marginTop: 2 }} />
                      <span className="text-slate-300">{a}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* RAG Context */}
              <div className="glass-card p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-2" style={{ color: '#f43f5e' }}>
                  <Cpu size={12} /> Multi-RAG Context (Dual FAISS DB)
                  {(techDoc || safetyDoc) && <span className="ml-auto text-emerald-400 text-[10px]">⬆ Using custom uploaded docs</span>}
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg space-y-1" style={{ background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.15)' }}>
                    <p className="text-xs font-semibold" style={{ color: '#00d4ff' }}>📗 Technical DB{techDoc ? ` (${techDoc.filename})` : ''}</p>
                    <p className="text-xs text-slate-400 line-clamp-4">{result.rag_context.technical_chunks[0]?.slice(0, 200)}...</p>
                  </div>
                  <div className="p-3 rounded-lg space-y-1" style={{ background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.15)' }}>
                    <p className="text-xs font-semibold" style={{ color: '#7c3aed' }}>📕 Safety DB{safetyDoc ? ` (${safetyDoc.filename})` : ''}</p>
                    <p className="text-xs text-slate-400 line-clamp-4">{result.rag_context.safety_chunks[0]?.slice(0, 200)}...</p>
                  </div>
                </div>
              </div>

              {/* AI Recommendation */}
              {result.ai_recommendation && (
                <div className="glass-card p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-2" style={{ color: '#f59e0b' }}>
                    <Brain size={12} /> AI Maintenance Recommendation
                  </h3>
                  <pre className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed font-mono ai-response p-4 rounded-lg overflow-x-auto">
                    {result.ai_recommendation}
                  </pre>
                </div>
              )}

              {/* Safety Validation */}
              <div className="glass-card p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-2"
                  style={{ color: result.safety_validation.is_safe ? '#10b981' : '#ef4444' }}>
                  <ShieldCheck size={12} />
                  Safety Validation — {result.safety_validation.overall_status}
                </h3>
                <div className="space-y-1.5">
                  {result.safety_validation.mandatory_safety_steps.map((step: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <CheckCircle2 size={12} style={{ color: '#10b981', flexShrink: 0, marginTop: 2 }} />{step}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-600 mt-3 border-t pt-2" style={{ borderColor: 'rgba(39,39,42,0.5)' }}>
                  {result.safety_validation.validated_at}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
