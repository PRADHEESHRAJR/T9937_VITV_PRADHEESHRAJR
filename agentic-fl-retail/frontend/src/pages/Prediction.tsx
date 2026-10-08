import { useState } from 'react'
import {
  TrendingUp, AlertCircle, Loader2, Info, CheckCircle,
  Package, Clock, ShoppingCart, Leaf, AlertTriangle,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Cell, PieChart, Pie, Legend,
} from 'recharts'
import api from '../services/api'
import type { PredictionResult } from '../types'

const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

interface FormState {
  store_id: number; customers: number; promo: number
  state_holiday: number; school_holiday: number; day_of_week: number
  month: number; week_of_year: number; year: number
}

function FieldGroup({ label, children, tooltip }: { label: string; children: React.ReactNode; tooltip?: string }) {
  return (
    <div>
      <label className="label flex items-center gap-1.5">
        {label}
        {tooltip && (
          <div className="group relative">
            <Info className="w-3 h-3 text-slate-600 cursor-help" />
            <div className="absolute bottom-5 left-0 z-10 w-48 p-2 rounded-lg text-xs text-slate-300 bg-slate-800 border border-white/10 invisible group-hover:visible whitespace-normal">
              {tooltip}
            </div>
          </div>
        )}
      </label>
      {children}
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
          {p.name}: €{p.value?.toLocaleString()}
        </p>
      ))}
    </div>
  )
}

const RISK_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  HIGH:   { color: '#f43f5e', bg: 'rgba(244,63,94,0.12)',  label: '🔴 HIGH' },
  MEDIUM: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', label: '🟡 MEDIUM' },
  LOW:    { color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  label: '🟢 LOW' },
  CLOSED: { color: '#64748b', bg: 'rgba(100,116,139,0.12)',label: '⚪ CLOSED' },
}

const CATEGORY_CONFIG = [
  { key: 'produce_sales',       label: 'Fresh Produce', emoji: '🥦', color: '#22c55e' },
  { key: 'dairy_sales',         label: 'Dairy & Eggs',  emoji: '🥛', color: '#0ea5e9' },
  { key: 'snacks_sales',        label: 'Snacks',        emoji: '🍟', color: '#f59e0b' },
  { key: 'beverages_sales',     label: 'Beverages',     emoji: '🥤', color: '#8b5cf6' },
  { key: 'personal_care_sales', label: 'Personal Care', emoji: '🧴', color: '#ec4899' },
  { key: 'other_sales',         label: 'Other',         emoji: '📦', color: '#64748b' },
]

export default function Prediction() {
  const [form, setForm] = useState<FormState>({
    store_id: 1, customers: 600, promo: 0, state_holiday: 0,
    school_holiday: 0, day_of_week: 1, month: 6, week_of_year: 24, year: 2015,
  })
  const [result, setResult] = useState<PredictionResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [field]: Number(e.target.value) }))

  const handlePredict = async () => {
    setError(null); setLoading(true)
    try {
      const res = await api.predict(form as any)
      setResult(res as any)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const cb = result?.category_breakdown as any

  // Pie data
  const pieData = cb
    ? CATEGORY_CONFIG
        .map(c => ({ name: c.label, value: cb[c.key] ?? 0, color: c.color }))
        .filter(d => d.value > 0)
    : []

  // Bar confidence data
  const barData = result ? [
    { name: 'Low',       value: result.confidence_low,    fill: '#64748b' },
    { name: 'Predicted', value: result.predicted_sales,   fill: '#0ea5e9' },
    { name: 'High',      value: result.confidence_high,   fill: '#8b5cf6' },
  ] : []

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Sales Prediction</h2>
          <p className="text-slate-500 text-sm mt-1">
            AI-powered forecast — {(result as any)?.dataset_features ?? 8} features ·
            {(result as any)?.is_synthetic ? ' 🧬 Synthetic Dataset' : ' 📊 Rossmann Dataset'}
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs"
          style={{ background: 'rgba(14,165,233,0.1)', border: '1px solid rgba(14,165,233,0.2)' }}>
          <TrendingUp className="w-3.5 h-3.5 text-primary-400" />
          <span className="text-primary-400 font-medium">Federated SGD Model</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Input Form */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">Input Features</h3>

          <div className="grid grid-cols-2 gap-3">
            <FieldGroup label="Store ID" tooltip="Store number (1–1115)">
              <input type="number" min={1} max={1115} value={form.store_id}
                onChange={update('store_id')} className="input-field" />
            </FieldGroup>
            <FieldGroup label="Customers" tooltip="Expected footfall">
              <input type="number" min={0} max={3000} value={form.customers}
                onChange={update('customers')} className="input-field" />
            </FieldGroup>
          </div>

          <FieldGroup label="Day of Week">
            <select value={form.day_of_week} onChange={update('day_of_week')} className="input-field">
              {DAYS.slice(1).map((d, i) => <option key={i+1} value={i+1}>{d}</option>)}
            </select>
          </FieldGroup>

          <div className="grid grid-cols-2 gap-3">
            <FieldGroup label="Month">
              <select value={form.month} onChange={update('month')} className="input-field">
                {MONTHS.slice(1).map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
              </select>
            </FieldGroup>
            <FieldGroup label="Year">
              <select value={form.year} onChange={update('year')} className="input-field">
                {[2013,2014,2015].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </FieldGroup>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FieldGroup label="Promotion" tooltip="Is a sale/discount running?">
              <select value={form.promo} onChange={update('promo')} className="input-field">
                <option value={0}>No Promo</option>
                <option value={1}>Promo Active</option>
              </select>
            </FieldGroup>
            <FieldGroup label="School Holiday">
              <select value={form.school_holiday} onChange={update('school_holiday')} className="input-field">
                <option value={0}>No</option>
                <option value={1}>Yes</option>
              </select>
            </FieldGroup>
          </div>

          <FieldGroup label="State Holiday" tooltip="Public holiday type">
            <select value={form.state_holiday} onChange={update('state_holiday')} className="input-field">
              <option value={0}>None</option>
              <option value={1}>Public Holiday</option>
              <option value={2}>Easter</option>
              <option value={3}>Christmas</option>
            </select>
          </FieldGroup>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span className="text-xs text-rose-300">{error}</span>
            </div>
          )}

          <button onClick={handlePredict} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Predicting...</> : <><TrendingUp className="w-4 h-4" />Predict Sales</>}
          </button>
        </div>

        {/* Right: Results */}
        <div className="xl:col-span-2 space-y-4">
          {result ? (
            <>
              {/* Revenue Hero Card */}
              <div className="glass-card p-6"
                style={{ background: 'linear-gradient(135deg, rgba(14,165,233,0.08) 0%, rgba(139,92,246,0.08) 100%)' }}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Predicted Daily Revenue</p>
                    <div className="text-4xl font-black text-white">
                      €{result.predicted_sales.toLocaleString()}
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
                      <span>📉 Low: €{result.confidence_low.toLocaleString()}</span>
                      <span>📈 High: €{result.confidence_high.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400 text-sm font-medium">Confidence: {result.confidence_level}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">MSE: {result.node_mse?.toFixed(0) ?? 'N/A'}</p>
                    <p className="text-xs text-slate-600">{(result as any).dataset_features} features used</p>
                  </div>
                </div>
                {/* Confidence bar chart */}
                <div className="h-20">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} barCategoryGap="30%">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                      <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="value" radius={[4,4,0,0]}>
                        {barData.map((b, i) => <Cell key={i} fill={b.fill} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Category Breakdown */}
              {cb && (
                <div className="glass-card p-6">
                  <div className="flex items-center gap-2 mb-5">
                    <Package className="w-4 h-4 text-primary-400" />
                    <h3 className="text-sm font-semibold text-slate-300">Category Revenue Breakdown</h3>
                    <span className="text-xs text-slate-600 ml-auto">Derived from Instacart patterns</span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Category Table */}
                    <div className="space-y-2">
                      {CATEGORY_CONFIG.map(cat => {
                        const val = cb[cat.key] ?? 0
                        const pct = result.predicted_sales > 0
                          ? Math.round((val / result.predicted_sales) * 100) : 0
                        return (
                          <div key={cat.key} className="flex items-center gap-3 p-2.5 rounded-xl"
                            style={{ background: cat.color + '11', border: `1px solid ${cat.color}22` }}>
                            <span className="text-base w-6 text-center">{cat.emoji}</span>
                            <span className="text-xs text-slate-300 flex-1">{cat.label}</span>
                            <div className="text-right">
                              <div className="text-sm font-semibold text-white">€{val.toLocaleString()}</div>
                              <div className="text-[10px] text-slate-500">{pct}%</div>
                            </div>
                            <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: cat.color }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {/* Pie Chart */}
                    <div className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={pieData} dataKey="value" nameKey="name"
                            cx="50%" cy="50%" outerRadius={75} paddingAngle={2}>
                            {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                          </Pie>
                          <Tooltip formatter={(v: any) => `€${Number(v).toLocaleString()}`} />
                          <Legend iconSize={8} iconType="circle"
                            formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 11 }}>{v}</span>} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {/* Stock Risk + Product Insights */}
              {cb && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Stock Risk */}
                  <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                      <h3 className="text-sm font-semibold text-slate-300">Stock Risk Alerts</h3>
                    </div>
                    <div className="space-y-2.5">
                      {[
                        { label: 'Overall Stockout', key: 'stockout_risk' },
                        { label: 'Fresh Produce',    key: 'produce_risk' },
                        { label: 'Dairy & Eggs',     key: 'dairy_risk' },
                      ].map(({ label, key }) => {
                        const riskVal = cb[key] as string
                        const cfg = RISK_CONFIG[riskVal] || RISK_CONFIG.LOW
                        return (
                          <div key={key} className="flex items-center justify-between p-2.5 rounded-lg"
                            style={{ background: cfg.bg, border: `1px solid ${cfg.color}33` }}>
                            <span className="text-xs text-slate-400">{label}</span>
                            <span className="text-xs font-bold" style={{ color: cfg.color }}>{cfg.label}</span>
                          </div>
                        )
                      })}
                      <div className="flex items-center gap-2 pt-1">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span className="text-xs text-slate-500">
                          Est. stockout in <span className="text-amber-400 font-semibold">{cb.hours_to_stockout}h</span> at current demand
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Product Insights */}
                  <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <ShoppingCart className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-sm font-semibold text-slate-300">Product Insights</h3>
                    </div>
                    <div className="space-y-2.5 text-xs">
                      <div className="p-2.5 rounded-lg bg-emerald-500/8 border border-emerald-500/15">
                        <span className="text-slate-500">🏆 #1 Product Today</span>
                        <div className="font-semibold text-slate-200 mt-0.5">{cb.top_product_name}</div>
                        <div className="text-emerald-500 text-[10px] capitalize">{cb.top_product_category}</div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-sky-500/8 border border-sky-500/15">
                        <span className="text-slate-500">🥈 #2 Product Today</span>
                        <div className="font-semibold text-slate-200 mt-0.5">{cb.second_product_name}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2 rounded-lg bg-white/3 border border-white/6">
                          <div className="text-slate-500">⏰ Peak Hour</div>
                          <div className="font-bold text-primary-400">{cb.peak_hour}:00</div>
                        </div>
                        <div className="p-2 rounded-lg bg-white/3 border border-white/6">
                          <div className="text-slate-500">🛒 Avg Basket</div>
                          <div className="font-bold text-primary-400">{cb.avg_basket_size} items</div>
                        </div>
                        <div className="p-2 rounded-lg bg-white/3 border border-white/6">
                          <div className="text-slate-500">🔁 Reorder Rate</div>
                          <div className="font-bold text-primary-400">{Math.round(cb.reorder_rate * 100)}%</div>
                        </div>
                        <div className="p-2 rounded-lg bg-white/3 border border-white/6">
                          <div className="flex items-center gap-1">
                            <Leaf className="w-3 h-3 text-emerald-400" />
                            <span className="text-slate-500">Organic Idx</span>
                          </div>
                          <div className="font-bold text-emerald-400">{cb.organic_demand_index}×</div>
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white/3 border border-white/6">
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-500">🌅 Morning (9–12)</span>
                          <span className="text-slate-300">{Math.round(cb.morning_demand_pct * 100)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">🌆 Evening (4–8PM)</span>
                          <span className="text-slate-300">{Math.round(cb.evening_demand_pct * 100)}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="glass-card p-16 text-center h-full flex flex-col items-center justify-center">
              <TrendingUp className="w-12 h-12 text-slate-700 mb-4" />
              <h3 className="text-lg font-medium text-slate-400">Run a prediction</h3>
              <p className="text-sm text-slate-600 mt-2 max-w-sm">
                Fill in the store parameters and click <strong className="text-slate-400">Predict Sales</strong>.
                You'll get revenue forecast + full category breakdown + stock risk alerts.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
