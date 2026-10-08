import { useState } from 'react'
import axios from 'axios'
import {
  Brain, Send, AlertTriangle, CheckCircle2, ShieldCheck, Database,
  Loader2, ChevronDown, ChevronUp, MessageSquare, Cpu
} from 'lucide-react'

interface DiagnosticResult {
  segment_id: number
  reading: any
  anomaly_detection: {
    anomalies: string[]
    severity: string
    event_type: string
    alarm_triggered: boolean
  }
  rag_context: {
    technical_chunks: string[]
    safety_chunks: string[]
  }
  ai_recommendation: string
  safety_validation: {
    is_safe: boolean
    overall_status: string
    violations: string[]
    warnings: string[]
    mandatory_safety_steps: string[]
    validated_at: string
  }
  ollama_available: boolean
  pipeline_status: string
}

const severityColor: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f59e0b',
  MEDIUM: '#f43f5e',
  NORMAL: '#10b981',
}

function CollapsibleSection({ title, count, color, children }: {
  title: string; count?: number; color?: string; children: React.ReactNode
}) {
  const [open, setOpen] = useState(true)
  return (
    <div className="rounded-xl overflow-hidden" style={{ border: `1px solid rgba(39,39,42,0.5)` }}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/5 transition-colors"
        style={{ background: 'rgba(24,24,27,0.5)' }}
      >
        <span className="text-sm font-semibold flex items-center gap-2" style={{ color: color || '#f59e0b' }}>
          {title}
          {count !== undefined && (
            <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: `${color}20`, color }}>
              {count}
            </span>
          )}
        </span>
        {open ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
      </button>
      {open && <div className="p-4 space-y-2">{children}</div>}
    </div>
  )
}

export default function AIDiagnostics() {
  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState<{ role: string; content: string }[]>([
    {
      role: 'system',
      content: 'Welcome to RAGuard AI Diagnostics. I can answer questions about pipeline maintenance, safety protocols, and anomaly analysis using the Multi-RAG engine. Try asking: "What should I do if pressure exceeds 100 PSI?" or submit a manual reading for full AI analysis.'
    }
  ])
  const [chatLoading, setChatLoading] = useState(false)
  const [lastDiagnostic, setLastDiagnostic] = useState<DiagnosticResult | null>(null)
  const [diagLoading, setDiagLoading] = useState(false)

  // Quick diagnostic form (simplified)
  const [quickReading] = useState({
    segment_id: 16,
    pressure: 98.49,
    flow_rate: 1.61,
    temperature: 30.61,
    valve_status: 2,
    pump_state: 1,
    pump_speed: 1368.7,
    compressor_state: 1,
    energy_consumption: 37.07,
  })

  async function runDiagnostic(reading = quickReading) {
    setDiagLoading(true)
    try {
      const res = await axios.post('/api/diagnose', {
        reading,
        include_ai: true
      })
      setLastDiagnostic(res.data)
    } catch (err: any) {
      setChatHistory(h => [...h, {
        role: 'error',
        content: 'Diagnostic failed: ' + (err?.message || 'Backend offline')
      }])
    } finally {
      setDiagLoading(false)
    }
  }

  async function sendChat() {
    if (!chatInput.trim()) return
    const msg = chatInput.trim()
    setChatInput('')
    setChatHistory(h => [...h, { role: 'user', content: msg }])
    setChatLoading(true)

    try {
      const res = await axios.post('/api/chat', {
        message: msg,
        telemetry: lastDiagnostic?.reading || null
      })
      setChatHistory(h => [...h, {
        role: 'assistant',
        content: res.data.response + (res.data.ollama_available ? '' : '\n\n_[Offline Mode - Using rule-based response]_')
      }])
    } catch (err: any) {
      setChatHistory(h => [...h, {
        role: 'error',
        content: 'Chat failed: ' + (err?.message || 'Backend offline')
      }])
    } finally {
      setChatLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-screen-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: '#f59e0b' }}>AI Diagnostics — RAGuard Engine</h1>
        <p className="text-sm text-slate-500 mt-1">
          Multi-RAG powered diagnosis with mandatory safety validation via MCP
        </p>
      </div>

      {/* Architecture Banner */}
      <div className="glass-card p-4 mb-6 flex items-center gap-4 overflow-x-auto">
        {[
          { label: 'SCADA Telemetry', color: '#f59e0b', icon: '📡' },
          { label: '→', color: '#475569', icon: '' },
          { label: 'Anomaly Detection', color: '#f59e0b', icon: '⚡' },
          { label: '→', color: '#475569', icon: '' },
          { label: 'Technical FAISS DB', color: '#f43f5e', icon: '🗄️' },
          { label: '+', color: '#475569', icon: '' },
          { label: 'Safety FAISS DB', color: '#ef4444', icon: '🛡️' },
          { label: '→', color: '#475569', icon: '' },
          { label: 'MCP Gateway', color: '#10b981', icon: '🔒' },
          { label: '→', color: '#475569', icon: '' },
          { label: 'Ollama phi3', color: '#f59e0b', icon: '🤖' },
          { label: '→', color: '#475569', icon: '' },
          { label: 'Validated Output', color: '#10b981', icon: '✅' },
        ].map((item, i) => (
          item.icon
            ? <div key={i} className="flex items-center gap-1.5 whitespace-nowrap">
              <span>{item.icon}</span>
              <span className="text-xs font-medium" style={{ color: item.color }}>{item.label}</span>
            </div>
            : <span key={i} className="text-slate-500 font-bold">{item.label}</span>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Chat Interface */}
        <div className="glass-card flex flex-col h-[600px]">
          <div className="flex items-center gap-3 px-5 py-4 border-b" style={{ borderColor: 'rgba(39,39,42,0.5)' }}>
            <MessageSquare size={18} style={{ color: '#f59e0b' }} />
            <div>
              <h2 className="text-sm font-semibold text-slate-200">RAGuard Chat Interface</h2>
              <p className="text-xs text-slate-500">Powered by Multi-RAG + Ollama phi3 (local)</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
              style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              RAGuard Active
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {chatHistory.map((msg, i) => (
              <div key={i} className={`${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                {msg.role === 'user' ? (
                  <div className="inline-block px-4 py-2 rounded-2xl rounded-tr-sm text-sm max-w-[80%]"
                    style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)', color: '#e2e8f0' }}>
                    {msg.content}
                  </div>
                ) : msg.role === 'error' ? (
                  <div className="inline-block px-4 py-2 rounded-2xl text-sm max-w-[80%]"
                    style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
                    ⚠️ {msg.content}
                  </div>
                ) : (
                  <div className="flex gap-2 items-start">
                    <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center"
                      style={{ background: 'rgba(244,63,94,0.2)', border: '1px solid rgba(244,63,94,0.3)' }}>
                      <Brain size={14} style={{ color: '#f43f5e' }} />
                    </div>
                    <div className="px-4 py-3 rounded-2xl rounded-tl-sm text-sm max-w-[85%] ai-response"
                      style={{ color: '#e2e8f0', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                      {msg.content}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {chatLoading && (
              <div className="flex items-center gap-2 text-slate-500 text-sm">
                <Loader2 size={14} className="animate-spin" style={{ color: '#f43f5e' }} />
                RAGuard is processing...
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-4 border-t" style={{ borderColor: 'rgba(39,39,42,0.5)' }}>
            <div className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendChat()}
                placeholder="Ask about pipeline maintenance, safety, or anomalies..."
                className="flex-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                style={{
                  background: 'rgba(24,24,27,0.8)',
                  border: '1px solid rgba(39,39,42,0.5)',
                  color: '#e2e8f0',
                }}
              />
              <button
                onClick={sendChat}
                disabled={chatLoading || !chatInput.trim()}
                className="px-4 py-2.5 rounded-xl font-medium text-sm transition-all hover:scale-105 disabled:opacity-50"
                style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)', color: '#f59e0b' }}
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Diagnostic Result Panel */}
        <div className="space-y-4">
          {/* Quick Diagnose Button */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <Cpu size={16} style={{ color: '#f59e0b' }} />
                Quick Anomaly Diagnostic
              </h2>
              <span className="text-xs text-slate-500">Uses sample blockage reading</span>
            </div>
            <div className="grid grid-cols-3 gap-2 mb-3 text-xs font-mono">
              {[
                { label: 'Pressure', value: '98.49 PSI', color: '#ef4444' },
                { label: 'Flow Rate', value: '1.61 L/min', color: '#ef4444' },
                { label: 'Segment', value: 'SEG-16', color: '#f59e0b' },
              ].map(({ label, value, color }) => (
                <div key={label} className="text-center p-2 rounded-lg" style={{ background: 'rgba(24,24,27,0.6)' }}>
                  <p className="text-slate-500 text-xs mb-1">{label}</p>
                  <p style={{ color }}>{value}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => runDiagnostic()}
              disabled={diagLoading}
              className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all hover:scale-[1.01] disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.2), rgba(244,63,94,0.2))', border: '1px solid rgba(245,158,11,0.3)', color: '#f59e0b' }}
            >
              {diagLoading ? <Loader2 size={16} className="animate-spin" /> : <Brain size={16} />}
              {diagLoading ? 'Running RAGuard Analysis...' : 'Run Full RAGuard Diagnosis'}
            </button>
          </div>

          {lastDiagnostic && (
            <div className="space-y-3">
              {/* Status Header */}
              <div className="glass-card p-4 flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{
                    background: `${severityColor[lastDiagnostic.pipeline_status] || '#10b981'}15`,
                    border: `1px solid ${severityColor[lastDiagnostic.pipeline_status] || '#10b981'}30`
                  }}>
                  <AlertTriangle size={22} style={{ color: severityColor[lastDiagnostic.pipeline_status] || '#10b981' }} />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Pipeline Status</p>
                  <p className="text-xl font-bold font-mono" style={{ color: severityColor[lastDiagnostic.pipeline_status] || '#10b981' }}>
                    {lastDiagnostic.pipeline_status}
                  </p>
                  <p className="text-xs text-slate-500">
                    Event Type: <span className="text-slate-300 capitalize">{lastDiagnostic.anomaly_detection.event_type}</span>
                    {' | '}Segment {lastDiagnostic.segment_id}
                    {' | '}Ollama: {lastDiagnostic.ollama_available ? '🟢 Online' : '🟡 Offline (Rule-based)'}
                  </p>
                </div>
              </div>

              {/* Anomalies */}
              {lastDiagnostic.anomaly_detection.anomalies.length > 0 && (
                <CollapsibleSection title="⚡ Detected Anomalies" count={lastDiagnostic.anomaly_detection.anomalies.length} color="#f59e0b">
                  {lastDiagnostic.anomaly_detection.anomalies.map((a, i) => (
                    <p key={i} className="text-sm text-slate-300 flex items-start gap-2">
                      <AlertTriangle size={14} style={{ color: '#f59e0b', flexShrink: 0, marginTop: 3 }} />
                      {a}
                    </p>
                  ))}
                </CollapsibleSection>
              )}

              {/* RAG Context */}
              <CollapsibleSection title="🗄️ Multi-RAG Context Retrieved" color="#f43f5e">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs font-semibold mb-2" style={{ color: '#f43f5e' }}>Technical DB ({lastDiagnostic.rag_context.technical_chunks.length} chunks)</p>
                    {lastDiagnostic.rag_context.technical_chunks.slice(0, 1).map((c, i) => (
                      <p key={i} className="text-xs text-slate-400 line-clamp-4 p-2 rounded"
                        style={{ background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.15)' }}>
                        {c.slice(0, 200)}...
                      </p>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs font-semibold mb-2" style={{ color: '#ef4444' }}>Safety DB ({lastDiagnostic.rag_context.safety_chunks.length} chunks)</p>
                    {lastDiagnostic.rag_context.safety_chunks.slice(0, 1).map((c, i) => (
                      <p key={i} className="text-xs text-slate-400 line-clamp-4 p-2 rounded"
                        style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)' }}>
                        {c.slice(0, 200)}...
                      </p>
                    ))}
                  </div>
                </div>
              </CollapsibleSection>

              {/* AI Recommendation */}
              {lastDiagnostic.ai_recommendation && (
                <CollapsibleSection title="🤖 AI Maintenance Procedure" color="#f59e0b">
                  <pre className="text-xs text-slate-300 whitespace-pre-wrap ai-response p-4 rounded-lg leading-relaxed font-mono">
                    {lastDiagnostic.ai_recommendation}
                  </pre>
                </CollapsibleSection>
              )}

              {/* Safety Validation */}
              <CollapsibleSection
                title={lastDiagnostic.safety_validation.is_safe ? '✅ Safety Validation: APPROVED' : '❌ Safety Validation: REJECTED'}
                color={lastDiagnostic.safety_validation.is_safe ? '#10b981' : '#ef4444'}
              >
                <div className="space-y-2">
                  {lastDiagnostic.safety_validation.violations.length > 0 && (
                    <div className="p-3 rounded-lg" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                      {lastDiagnostic.safety_validation.violations.map((v, i) => (
                        <p key={i} className="text-xs text-red-400">⛔ {v}</p>
                      ))}
                    </div>
                  )}
                  {lastDiagnostic.safety_validation.mandatory_safety_steps.map((step, i) => (
                    <p key={i} className="text-xs text-slate-300 flex items-start gap-1.5">
                      <CheckCircle2 size={12} style={{ color: '#10b981', flexShrink: 0, marginTop: 2 }} />
                      {step}
                    </p>
                  ))}
                </div>
              </CollapsibleSection>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
