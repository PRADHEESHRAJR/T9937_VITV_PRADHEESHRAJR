import { useEffect, useRef, useState } from 'react'
import { Bot, Play, Square, Wifi, WifiOff, AlertTriangle, CheckCircle, Loader2, Brain } from 'lucide-react'
import { clsx } from 'clsx'
import api from '../services/api'

interface LogEntry {
  id: number
  message: string
  timestamp: string
  type: 'info' | 'success' | 'warning' | 'error' | 'agent'
}

function classifyLog(msg: string): LogEntry['type'] {
  if (msg.includes('❌') || msg.includes('failed') || msg.includes('Error')) return 'error'
  if (msg.includes('✅') || msg.includes('✔') || msg.includes('complete')) return 'success'
  if (msg.includes('⚠️') || msg.includes('Fallback')) return 'warning'
  if (msg.includes('🤖') || msg.includes('[Agent]') || msg.includes('🧠') || msg.includes('⚖️')) return 'agent'
  return 'info'
}

function LogLine({ entry }: { entry: LogEntry }) {
  const cls = {
    info: 'log-info',
    success: 'log-success',
    warning: 'log-warning',
    error: 'log-error',
    agent: 'log-agent',
  }[entry.type]

  return (
    <div className={cls}>
      <span className="text-slate-600 mr-2 text-xs">{entry.timestamp}</span>
      {entry.message}
    </div>
  )
}

export default function AgentOrchestrator() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [running, setRunning] = useState(false)
  const [wsConnected, setWsConnected] = useState(false)
  const [agentResult, setAgentResult] = useState<{ weights: number[]; reasoning: string; ollama_available: boolean } | null>(null)
  const [ollamaStatus, setOllamaStatus] = useState<boolean | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const logEndRef = useRef<HTMLDivElement>(null)
  const logCountRef = useRef(0)

  useEffect(() => {
    api.agentStatus().then(s => setOllamaStatus(s.ollama_available)).catch(() => setOllamaStatus(false))
  }, [])

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  const addLog = (msg: string) => {
    const now = new Date()
    const ts = `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}:${now.getSeconds().toString().padStart(2,'0')}.${now.getMilliseconds().toString().padStart(3,'0')}`
    setLogs(prev => [...prev, {
      id: ++logCountRef.current,
      message: msg,
      timestamp: ts,
      type: classifyLog(msg)
    }])
  }

  const connectAndRun = () => {
    if (running) return
    setLogs([])
    setAgentResult(null)
    setRunning(true)

    // Use WebSocket proxy via Vite
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/api/ws/agent-log`
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      setWsConnected(true)
      addLog('🔌 [System] WebSocket connected to orchestration server.')
      ws.send(JSON.stringify({ action: 'run_agent' }))
    }

    ws.onmessage = (evt) => {
      const data = JSON.parse(evt.data)
      if (data.type === 'log') {
        addLog(data.message)
      } else if (data.type === 'result') {
        setAgentResult(data)
        addLog(`🎯 [System] Agentic aggregation complete! Weights received for ${data.weights?.length ?? 0} nodes.`)
      } else if (data.type === 'error') {
        addLog(`❌ [Error] ${data.message}`)
      }
    }

    ws.onclose = () => {
      setWsConnected(false)
      setRunning(false)
      addLog('🔌 [System] WebSocket disconnected.')
    }

    ws.onerror = () => {
      setWsConnected(false)
      setRunning(false)
      addLog('❌ [System] WebSocket error. Is the backend running on port 8000?')
    }
  }

  const stopAgent = () => {
    wsRef.current?.close()
    setRunning(false)
    setWsConnected(false)
  }

  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Header Card */}
      <div className="glass-card p-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.3), rgba(14,165,233,0.2))' }}>
                <Brain className="w-6 h-6 text-purple-400" />
              </div>
              {running && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full border-2 border-surface-800 animate-pulse" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-100">Autonomous LLM Agent</h2>
              <p className="text-sm text-slate-400 mt-0.5">
                Real-time orchestration — watch the AI reason about mathematical aggregation weights
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Ollama status */}
            <div className={clsx(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm',
              ollamaStatus === true ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
              ollamaStatus === false ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
              'bg-slate-700/20 border-slate-700/30 text-slate-500'
            )}>
              {ollamaStatus === true ? <Wifi className="w-3.5 h-3.5" /> :
               ollamaStatus === false ? <WifiOff className="w-3.5 h-3.5" /> :
               <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Ollama {ollamaStatus === true ? 'Online' : ollamaStatus === false ? 'Offline' : '...'}</span>
            </div>

            <button
              onClick={running ? stopAgent : connectAndRun}
              className={running ? 'btn-secondary flex items-center gap-2' : 'btn-accent flex items-center gap-2'}
            >
              {running
                ? <><Square className="w-4 h-4" /> Stop Agent</>
                : <><Play className="w-4 h-4" /> Start Agent Session</>
              }
            </button>
          </div>
        </div>

        {/* Info boxes */}
        {ollamaStatus === false && (
          <div className="mt-4 flex items-start gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-300">
              <strong>Ollama is offline.</strong> The agent will use fallback Inverse-MSE weighting. 
              Install Ollama from <code className="text-amber-400">ollama.com</code>, then run{' '}
              <code className="bg-black/30 px-1 rounded">ollama pull llama3.2:3b</code> and{' '}
              <code className="bg-black/30 px-1 rounded">ollama serve</code> for LLM-powered aggregation.
            </div>
          </div>
        )}
      </div>

      {/* Live Log Terminal */}
      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-rose-500" />
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
            </div>
            <span className="text-xs font-mono text-slate-500 ml-2">agent-orchestrator.log</span>
          </div>
          <div className="flex items-center gap-3">
            {wsConnected && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </div>
            )}
            <span className="text-xs text-slate-600 font-mono">{logs.length} lines</span>
          </div>
        </div>

        <div
          className="p-4 font-mono text-xs overflow-y-auto"
          style={{ minHeight: '400px', maxHeight: '520px', background: '#080c14' }}>
          {logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-80 text-slate-600">
              <Bot className="w-12 h-12 mb-3 opacity-30" />
              <p>Click <strong>"Start Agent Session"</strong> to launch the autonomous orchestrator</p>
              <p className="text-xs mt-1 opacity-60">The agent will train edge nodes, then call the LLM to reason about aggregation weights</p>
            </div>
          ) : (
            <>
              {logs.map(entry => <LogLine key={entry.id} entry={entry} />)}
              <div ref={logEndRef} />
            </>
          )}
        </div>
      </div>

      {/* Agent Result */}
      {agentResult && (
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
            <div className="section-title">Agentic Aggregation Result</div>
          </div>

          {/* Reasoning */}
          <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 mb-4">
            <div className="text-xs font-semibold text-purple-300 mb-1">LLM Reasoning</div>
            <div className="text-sm text-slate-300">{agentResult.reasoning}</div>
          </div>

          {/* Weights Visual */}
          <div>
            <div className="section-subtitle mb-3">Assigned Aggregation Weights</div>
            <div className="space-y-2">
              {agentResult.weights.map((w, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-500 w-16">Node {i + 1}</span>
                  <div className="flex-1 h-5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full flex items-center justify-end pr-2 text-xs font-bold text-white transition-all duration-700"
                      style={{
                        width: `${Math.min(w * 100, 100)}%`,
                        background: `linear-gradient(90deg, ${['#0ea5e9','#8b5cf6','#10b981','#f59e0b','#f43f5e','#06b6d4','#ec4899','#84cc16','#6366f1','#14b8a6'][i % 10]}, ${['#0284c7','#7c3aed','#059669','#d97706','#e11d48','#0891b2','#db2777','#65a30d','#4f46e5','#0d9488'][i % 10]})`
                      }}>
                      {(w * 100).toFixed(1)}%
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-400 w-14">{w.toFixed(4)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
