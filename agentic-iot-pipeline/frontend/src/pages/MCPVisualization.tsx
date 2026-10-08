import { useState } from 'react'
import axios from 'axios'
import { Play, Loader2, CheckCircle2, ChevronRight, Clock, AlertTriangle, Shield, Brain, Database, Radio, Cpu } from 'lucide-react'

const anomalyPresets = [
  { label: '🔴 Blockage', reading: { segment_id: 16, pressure: 98.49, flow_rate: 1.61, temperature: 30.61, valve_status: 2, pump_state: 1, pump_speed: 1368.7, compressor_state: 1, energy_consumption: 37.07 } },
  { label: '🟡 Leak',     reading: { segment_id: 7,  pressure: 56.7,  flow_rate: 2.2,  temperature: 31.2,  valve_status: 0, pump_state: 1, pump_speed: 1572.3, compressor_state: 1, energy_consumption: 39.55 } },
  { label: '🟠 Surge',    reading: { segment_id: 27, pressure: 107.5, flow_rate: 5.47, temperature: 30.7,  valve_status: 1, pump_state: 1, pump_speed: 1224.4, compressor_state: 1, energy_consumption: 29.72 } },
  { label: '🔵 Degrad.',  reading: { segment_id: 33, pressure: 77.68, flow_rate: 4.9,  temperature: 31.31, valve_status: 1, pump_state: 1, pump_speed: 864.6,  compressor_state: 0, energy_consumption: 55.0 } },
]

const NODES = [
  { id: 1, label: 'IoT Sensor',       icon: Radio,     color: '#00d4ff', desc: 'Physical pressure, flow, temperature sensors installed on pipeline segments. Sends telemetry every minute.' },
  { id: 2, label: 'Anomaly Detector', icon: AlertTriangle, color: '#f59e0b', desc: 'Rule-based detection engine. Compares sensor values against safe thresholds. Classifies into: Normal / Blockage / Leak / Surge / Degradation.' },
  { id: 3, label: 'MCP Dispatcher',   icon: Cpu,       color: '#f43f5e', desc: 'Model Context Protocol gateway. Controls which AI tools are invoked, in what order, and logs every tool call for audit trail.' },
  { id: 4, label: 'Multi-RAG Engine', icon: Database,  color: '#7c3aed', desc: 'Simultaneously queries two FAISS vector databases: Technical Manuals (how to fix) + Safety Protocols (is it safe). Retrieves top-3 relevant chunks from each.' },
  { id: 5, label: 'Ollama phi3',      icon: Brain,     color: '#10b981', desc: 'Local LLM (Microsoft phi3) running fully offline. Reads RAG context + anomaly data, then writes a complete step-by-step maintenance procedure.' },
  { id: 6, label: 'Safety Validator', icon: Shield,    color: '#06b6d4', desc: 'Deterministic Python safety gate. Checks AI output against forbidden actions, adds mandatory safety steps (LOTO, PPE, 2-person rule), and blocks unsafe advice.' },
]

const NODE_COLORS_BG: Record<number, string> = {
  1: 'rgba(0,212,255,0.08)',
  2: 'rgba(245,158,11,0.08)',
  3: 'rgba(244,63,94,0.08)',
  4: 'rgba(124,58,237,0.08)',
  5: 'rgba(16,185,129,0.08)',
  6: 'rgba(6,182,212,0.08)',
}

function NodeCard({ node, active, done, step }: { node: typeof NODES[0], active: boolean, done: boolean, step?: any }) {
  const Icon = node.icon
  return (
    <div className={`relative rounded-2xl p-4 transition-all duration-500 ${active ? 'scale-[1.02]' : ''}`}
      style={{
        background: done ? NODE_COLORS_BG[node.id] : 'rgba(15,18,30,0.6)',
        border: `1px solid ${done ? node.color + '60' : active ? node.color + '40' : 'rgba(39,39,42,0.4)'}`,
        boxShadow: active ? `0 0 20px ${node.color}30` : done ? `0 0 8px ${node.color}15` : 'none',
      }}>
      {/* Step number */}
      <div className="absolute -top-3 -left-3 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center"
        style={{ background: done ? node.color : 'rgba(39,39,42,0.8)', color: done ? '#0a0f1e' : '#64748b', border: `1px solid ${done ? node.color : 'rgba(39,39,42,0.5)'}` }}>
        {node.id}
      </div>

      {/* Icon + label */}
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: `${node.color}15`, border: `1px solid ${node.color}30` }}>
          <Icon size={16} style={{ color: done || active ? node.color : '#64748b' }} />
        </div>
        <div>
          <p className="text-xs font-bold" style={{ color: done || active ? node.color : '#94a3b8' }}>{node.label}</p>
          {done && step && <p className="text-[10px] text-slate-500 font-mono">{step.duration_ms}ms</p>}
        </div>
        {done && <CheckCircle2 size={14} className="ml-auto" style={{ color: node.color }} />}
        {active && <div className="ml-auto w-3 h-3 rounded-full animate-pulse" style={{ background: node.color }} />}
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">{node.desc}</p>

      {/* Step output */}
      {done && step && (
        <div className="mt-3 p-2 rounded-lg text-[10px] font-mono leading-relaxed"
          style={{ background: 'rgba(0,0,0,0.3)', color: '#94a3b8', border: '1px solid rgba(39,39,42,0.4)' }}>
          <p className="text-slate-600 mb-0.5">OUTPUT:</p>
          <p className="text-slate-400 line-clamp-3">{step.output}</p>
        </div>
      )}
    </div>
  )
}

export default function MCPVisualization() {
  const [selectedPreset, setSelectedPreset] = useState(0)
  const [running, setRunning] = useState(false)
  const [activeStep, setActiveStep] = useState(0)
  const [trace, setTrace] = useState<any[]>([])
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  async function runTrace() {
    setRunning(true)
    setTrace([])
    setResult(null)
    setError('')
    setActiveStep(0)

    try {
      // Animate nodes lighting up one by one while waiting for response
      const preset = anomalyPresets[selectedPreset]
      
      // Start animation first
      for (let i = 1; i <= 6; i++) {
        setActiveStep(i)
        await new Promise(r => setTimeout(r, 300))
      }

      const res = await axios.post('/api/mcp-trace', {
        reading: preset.reading, include_ai: true
      })

      setTrace(res.data.trace)
      setResult(res.data)
      setActiveStep(0)
    } catch (e: any) {
      setError(e?.response?.data?.detail || e?.message || 'Backend not reachable')
      setActiveStep(0)
    } finally {
      setRunning(false)
    }
  }

  const totalMs = trace.reduce((s, t) => s + (t.duration_ms || 0), 0)

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#f43f5e' }}>MCP Flow Visualization</h1>
          <p className="text-sm text-slate-500 mt-1">
            Step-by-step trace of the Model Context Protocol pipeline — from IoT sensor to validated AI output
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex gap-2">
            {anomalyPresets.map((p, i) => (
              <button key={i} onClick={() => setSelectedPreset(i)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={{
                  background: selectedPreset === i ? 'rgba(244,63,94,0.2)' : 'rgba(39,39,42,0.4)',
                  border: `1px solid ${selectedPreset === i ? 'rgba(244,63,94,0.5)' : 'rgba(39,39,42,0.5)'}`,
                  color: selectedPreset === i ? '#f43f5e' : '#64748b',
                }}>
                {p.label}
              </button>
            ))}
          </div>
          <button onClick={runTrace} disabled={running}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all hover:scale-105 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #f43f5e, #7c3aed)', color: '#fff', boxShadow: '0 0 20px rgba(244,63,94,0.3)' }}>
            {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            {running ? 'Running Trace...' : 'Run Live Trace'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
          ⚠️ {error} — Make sure <code className="bg-black/30 px-1 rounded">python main.py</code> is running on port 8000
        </div>
      )}

      {/* Pipeline Flow Diagram */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-6">
          <Cpu size={16} style={{ color: '#f43f5e' }} />
          <h2 className="text-sm font-semibold text-slate-300">RAGuard MCP Pipeline — 6 Steps</h2>
          {trace.length > 0 && (
            <span className="ml-auto flex items-center gap-1.5 text-xs text-emerald-400">
              <Clock size={12} />Total: {totalMs.toFixed(1)}ms
            </span>
          )}
        </div>

        {/* Desktop: horizontal pipeline */}
        <div className="hidden lg:flex items-stretch gap-3">
          {NODES.map((node, i) => {
            const stepData = trace.find(t => t.step === node.id)
            const isDone = stepData !== undefined
            const isActive = running && activeStep === node.id
            return (
              <div key={node.id} className="flex items-center flex-1 min-w-0">
                <div className="flex-1 min-w-0">
                  <NodeCard node={node} active={isActive} done={isDone} step={stepData} />
                </div>
                {i < NODES.length - 1 && (
                  <div className="flex-shrink-0 mx-1">
                    <ChevronRight size={18} style={{ color: isDone ? NODES[i].color : '#27272a' }} />
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Mobile: vertical pipeline */}
        <div className="lg:hidden space-y-3">
          {NODES.map((node, i) => {
            const stepData = trace.find(t => t.step === node.id)
            const isDone = stepData !== undefined
            const isActive = running && activeStep === node.id
            return (
              <div key={node.id}>
                <NodeCard node={node} active={isActive} done={isDone} step={stepData} />
                {i < NODES.length - 1 && (
                  <div className="flex justify-center my-1">
                    <div className="w-px h-4" style={{ background: isDone ? node.color : '#27272a' }} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Results Section */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* RAG Context */}
          <div className="glass-card p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ color: '#7c3aed' }}>
              <Database size={12} /> Multi-RAG Retrieved Context
            </h3>
            <div className="space-y-3">
              <div className="p-3 rounded-xl" style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.2)' }}>
                <p className="text-xs font-bold text-[#00d4ff] mb-2">📗 Technical Manual — Top 3 Chunks</p>
                {(trace.find(t => t.step === 4)?.technical_chunks || []).map((chunk: string, i: number) => (
                  <div key={i} className="mb-2 last:mb-0">
                    <p className="text-[10px] text-slate-600 font-mono mb-0.5">Chunk {i+1}:</p>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{chunk}</p>
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.2)' }}>
                <p className="text-xs font-bold text-[#7c3aed] mb-2">📕 Safety Protocols — Top 3 Chunks</p>
                {(trace.find(t => t.step === 4)?.safety_chunks || []).map((chunk: string, i: number) => (
                  <div key={i} className="mb-2 last:mb-0">
                    <p className="text-[10px] text-slate-600 font-mono mb-0.5">Chunk {i+1}:</p>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{chunk}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AI Output + Safety */}
          <div className="space-y-4">
            <div className="glass-card p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-2" style={{ color: '#10b981' }}>
                <Brain size={12} /> Ollama phi3 Output
                <span className="ml-auto text-[10px]" style={{ color: result.ollama_available ? '#10b981' : '#f59e0b' }}>
                  {result.ollama_available ? '🟢 phi3 online' : '🟡 Rule-based fallback'}
                </span>
              </h3>
              <pre className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed font-mono bg-black/20 p-4 rounded-xl overflow-auto max-h-72">
                {result.ai_recommendation}
              </pre>
            </div>

            <div className="glass-card p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-2" style={{ color: '#06b6d4' }}>
                <Shield size={12} /> Safety Validation Gate — {result.safety_validation?.overall_status}
              </h3>
              <div className="space-y-1.5">
                {result.safety_validation?.mandatory_safety_steps?.map((step: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <CheckCircle2 size={11} style={{ color: '#06b6d4', flexShrink: 0, marginTop: 2 }} />
                    <span className="text-slate-300">{step}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Timing table */}
            <div className="glass-card p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-3 text-slate-500 flex items-center gap-2">
                <Clock size={11} /> Step Timing
              </h3>
              <div className="space-y-1.5">
                {trace.map(step => (
                  <div key={step.step} className="flex items-center gap-2 text-xs">
                    <span className="text-slate-600 font-mono w-4">{step.step}.</span>
                    <span className="text-slate-400 flex-1">{step.node}</span>
                    <span className="font-mono text-slate-500">{step.duration_ms}ms</span>
                  </div>
                ))}
                <div className="border-t pt-1.5 mt-1.5" style={{ borderColor: 'rgba(39,39,42,0.5)' }}>
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="text-slate-500 flex-1">Total Pipeline</span>
                    <span className="font-mono text-emerald-400">{totalMs.toFixed(1)}ms</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Idle info card */}
      {!result && !running && (
        <div className="glass-card p-8 text-center">
          <Cpu size={40} className="mx-auto mb-4 opacity-20" style={{ color: '#f43f5e' }} />
          <p className="text-slate-400">Select an anomaly preset and click <strong className="text-slate-300">Run Live Trace</strong></p>
          <p className="text-slate-600 text-sm mt-1">Each node will light up in sequence as the MCP pipeline executes in real-time</p>
          <div className="mt-6 grid grid-cols-3 gap-3 max-w-lg mx-auto">
            {[
              { label: 'MCP Protocol', desc: 'Governs tool invocation order and permissions' },
              { label: 'Multi-RAG', desc: 'Searches 2 FAISS databases simultaneously' },
              { label: 'Safety Gate', desc: 'Deterministic validator — cannot be bypassed' },
            ].map(c => (
              <div key={c.label} className="p-3 rounded-xl text-left" style={{ background: 'rgba(24,24,27,0.5)', border: '1px solid rgba(39,39,42,0.4)' }}>
                <p className="text-xs font-semibold text-slate-300 mb-1">{c.label}</p>
                <p className="text-[11px] text-slate-500">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
