import { useState } from 'react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Cell, Legend
} from 'recharts'
import { Network, Play, CheckCircle, AlertCircle, Loader2, Bot, Zap, TrendingDown } from 'lucide-react'
import api from '../services/api'
import type { FLRunResult, FLRound } from '../types'

const COLORS = ['#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e', '#06b6d4', '#ec4899', '#84cc16', '#6366f1', '#14b8a6']

function NodeCard({ node, index }: { node: FLRunResult['rounds'][0]['nodes'][0]; index: number }) {
  const isGood = node.mse < 50000
  const color = COLORS[index % COLORS.length]
  return (
    <div className="glass-card p-4 hover:border-white/10 transition-all duration-200">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider">Store #{node.store_id}</div>
          <div className="font-semibold text-slate-100 text-sm">Edge Node {index + 1}</div>
        </div>
        <div className="flex flex-col items-end gap-1">
          {isGood
            ? <span className="badge-green text-xs">Good Model</span>
            : <span className="badge-amber text-xs">High Error</span>}
          <span className="text-xs text-slate-500">w={node.weight?.toFixed(4)}</span>
        </div>
      </div>
      <div className="space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-slate-500">MSE</span>
          <span className="font-mono" style={{ color }}>{node.mse?.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">RMSE</span>
          <span className="font-mono text-slate-300">€{node.rmse?.toFixed(0)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Records</span>
          <span className="text-slate-300">{node.data_volume?.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Avg Sales</span>
          <span className="text-slate-300">€{node.avg_sales?.toFixed(0)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Promo</span>
          <span className="text-slate-300">{(node.promo_rate * 100).toFixed(1)}%</span>
        </div>
      </div>
      {/* Weight bar */}
      <div className="mt-3">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-slate-500">Agentic Weight</span>
          <span style={{ color }}>{((node.weight ?? 0) * 100).toFixed(1)}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-slate-800">
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width: `${Math.min((node.weight ?? 0) * 100 * 10, 100)}%`, background: color }} />
        </div>
      </div>
    </div>
  )
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card px-4 py-3 text-sm">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}
        </p>
      ))}
    </div>
  )
}

export default function FederatedRound() {
  const [numNodes, setNumNodes] = useState(10)
  const [flRounds, setFlRounds] = useState(3)
  const [useAgent, setUseAgent] = useState(true)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<FLRunResult | null>(null)
  const [activeRound, setActiveRound] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const runFL = async () => {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await api.runFL(numNodes, flRounds, useAgent)
      setResult(res)
      setActiveRound(res.rounds.length - 1)
    } catch (e: any) {
      setError(e.message || 'FL run failed')
    } finally {
      setLoading(false)
    }
  }

  const currentRound: FLRound | undefined = result?.rounds[activeRound]

  // MSE progression across rounds
  const mseProgression = result?.rounds.map(r => ({
    round: `Round ${r.round_num}`,
    mse: r.global_mse,
    rmse: Math.sqrt(r.global_mse),
  })) ?? []

  // Weight radar data for current round
  const radarData = currentRound?.nodes.slice(0, 8).map((n, i) => ({
    store: `S${n.store_id}`,
    weight: parseFloat(((n.weight ?? 0) * 100).toFixed(2)),
    mse_normalized: parseFloat((Math.max(0, 100 - n.mse / 1000)).toFixed(2)),
  })) ?? []

  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Config Panel */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-primary-500/20">
            <Network className="w-4 h-4 text-primary-400" />
          </div>
          <div>
            <div className="section-title">Federated Learning Configuration</div>
            <div className="section-subtitle">Configure and execute an FL training round across all simulated edge nodes</div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
          <div>
            <label className="label">Edge Nodes</label>
            <input type="number" min={2} max={10} value={numNodes} onChange={e => setNumNodes(+e.target.value)}
              className="input-field" />
          </div>
          <div>
            <label className="label">FL Rounds</label>
            <input type="number" min={1} max={10} value={flRounds} onChange={e => setFlRounds(+e.target.value)}
              className="input-field" />
          </div>
          <div>
            <label className="label">Aggregation Mode</label>
            <select value={useAgent ? 'agentic' : 'fedavg'} onChange={e => setUseAgent(e.target.value === 'agentic')}
              className="input-field">
              <option value="agentic">Agentic (LLM)</option>
              <option value="fedavg">Classic FedAvg</option>
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={runFL} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {loading ? 'Training...' : 'Run FL Round'}
            </button>
          </div>
        </div>

        {/* Status bar */}
        {loading && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-primary-500/10 border border-primary-500/20">
            <Loader2 className="w-4 h-4 text-primary-400 animate-spin flex-shrink-0" />
            <div>
              <div className="text-sm font-medium text-primary-300">Training edge nodes...</div>
              <div className="text-xs text-slate-500">
                Running SGDRegressor on {numNodes} isolated store partitions, then calling {useAgent ? 'LLM Agentic' : 'FedAvg'} aggregation
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <div className="text-sm text-rose-300">{error}</div>
          </div>
        )}
      </div>

      {/* Results */}
      {result && (
        <>
          {/* Summary Banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Final Global MSE', value: result.final_global_mse?.toLocaleString(), icon: TrendingDown, color: '#10b981' },
              { label: 'Improvement', value: `${result.improvement_pct?.toFixed(1)}%`, icon: Zap, color: '#0ea5e9' },
              { label: 'FL Rounds', value: result.total_rounds.toString(), icon: Network, color: '#8b5cf6' },
              { label: 'Agentic Mode', value: result.ollama_available ? 'LLM Active' : 'Fallback', icon: Bot, color: result.ollama_available ? '#10b981' : '#f59e0b' },
            ].map(s => (
              <div key={s.label} className="glass-card p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${s.color}20` }}>
                  <s.icon className="w-5 h-5" style={{ color: s.color }} />
                </div>
                <div>
                  <div className="text-xs text-slate-500">{s.label}</div>
                  <div className="text-xl font-bold text-slate-100">{s.value}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Round tabs */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
              {result.rounds.map((r, i) => (
                <button key={i} onClick={() => setActiveRound(i)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeRound === i ? 'bg-primary-500 text-white' : 'bg-white/5 text-slate-400 hover:text-slate-200'}`}>
                  Round {r.round_num}
                </button>
              ))}
            </div>

            {currentRound && (
              <div className="space-y-4">
                {/* Agent reasoning */}
                {currentRound.agentic_reasoning && (
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
                    <Bot className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-semibold text-purple-300 mb-1">
                        LLM Agent Reasoning — {currentRound.aggregation_method}
                      </div>
                      <div className="text-sm text-slate-300">{currentRound.agentic_reasoning}</div>
                    </div>
                  </div>
                )}

                {/* Node cards */}
                <div>
                  <div className="section-title mb-3">Edge Node Results</div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    {currentRound.nodes.map((node, i) => (
                      <NodeCard key={node.store_id} node={node} index={i} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* MSE Progression */}
            <div className="glass-card p-5">
              <div className="section-title mb-1">Global MSE Progression</div>
              <div className="section-subtitle mb-4">Error reduction across FL rounds</div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={mseProgression}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="round" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Line type="monotone" dataKey="mse" name="Global MSE" stroke="#0ea5e9" strokeWidth={2} dot={{ fill: '#0ea5e9', r: 4 }} />
                  <Line type="monotone" dataKey="rmse" name="RMSE (€)" stroke="#8b5cf6" strokeWidth={2} dot={{ fill: '#8b5cf6', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Radar: Node weights vs MSE */}
            <div className="glass-card p-5">
              <div className="section-title mb-1">Node Weight vs Quality</div>
              <div className="section-subtitle mb-4">Agentic weight allocation per store node</div>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.05)" />
                  <PolarAngleAxis dataKey="store" tick={{ fill: '#64748b', fontSize: 10 }} />
                  <PolarRadiusAxis tick={{ fill: '#64748b', fontSize: 9 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Radar name="Agentic Weight %" dataKey="weight" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.2} strokeWidth={2} />
                  <Radar name="Model Quality" dataKey="mse_normalized" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.15} strokeWidth={2} />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Weight Bar Chart */}
          <div className="glass-card p-5">
            <div className="section-title mb-1">Aggregation Weights Distribution</div>
            <div className="section-subtitle mb-4">LLM-assigned weights for current round — higher = more influence on global model</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={currentRound?.nodes.map((n, i) => ({ store: `S${n.store_id}`, weight: parseFloat(((n.weight ?? 0) * 100).toFixed(2)), mse: n.mse })) ?? []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="store" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="weight" name="Weight %" radius={[4, 4, 0, 0]}>
                  {(currentRound?.nodes ?? []).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  )
}
