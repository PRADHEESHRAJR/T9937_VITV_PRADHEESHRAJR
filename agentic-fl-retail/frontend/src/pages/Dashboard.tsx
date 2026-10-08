import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  Store, TrendingUp, Users, Percent,
  Network, Bot, ArrowRight, Activity,
  ShoppingCart, Calendar, BarChart2, Star,
} from 'lucide-react'
import api from '../services/api'
import type { DatasetStats, HealthStatus } from '../types'

const COLORS = ['#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e', '#06b6d4', '#ec4899', '#84cc16', '#6366f1', '#14b8a6']

function StatCard({ icon: Icon, label, value, sub, color = '#0ea5e9', trend }: {
  icon: React.ElementType; label: string; value: string; sub?: string; color?: string; trend?: number
}) {
  return (
    <div className="glass-card p-5 flex flex-col gap-3 group hover:border-white/10 transition-all duration-300 hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}20` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${trend >= 0 ? 'text-emerald-400 bg-emerald-400/10' : 'text-rose-400 bg-rose-400/10'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
      <div>
        <div className="text-xs text-slate-500 uppercase tracking-wider font-medium">{label}</div>
        <div className="text-2xl font-bold text-slate-100 mt-0.5">{value}</div>
        {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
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
          {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
        </p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<DatasetStats | null>(null)
  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.datasetStats(), api.health()])
      .then(([s, h]) => { setStats(s); setHealth(h) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const monthlyData = stats
    ? Object.entries(stats.sales_by_month).map(([m, v]) => ({
        month: ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m],
        sales: Math.round(v),
      }))
    : []

  const dowData = stats
    ? Object.entries(stats.sales_by_dayofweek).map(([d, v]) => ({
        day: ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][+d],
        sales: Math.round(v),
      }))
    : []

  const topStoreData = stats
    ? Object.entries(stats.top_10_stores).map(([sid, sales]) => ({
        store: `S${sid}`, sales
      }))
    : []

  const pieData = [
    { name: 'With Promo', value: stats?.promotion_rate ?? 0 },
    { name: 'No Promo', value: 100 - (stats?.promotion_rate ?? 0) },
  ]

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-400 text-sm">Loading Rossmann dataset...</p>
      </div>
    </div>
  )

  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden p-6"
        style={{
          background: 'linear-gradient(135deg, rgba(14,165,233,0.12) 0%, rgba(139,92,246,0.12) 50%, rgba(16,185,129,0.08) 100%)',
          border: '1px solid rgba(14,165,233,0.2)',
        }}>
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="badge-blue">Live System</span>
              <span className="badge-green">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {health?.dataset_loaded ? 'Dataset Loaded' : 'Loading...'}
              </span>
            </div>
            <h2 className="text-3xl font-bold text-slate-100 mb-1">
              Agentic-FL <span className="text-gradient-blue">Control Center</span>
            </h2>
            <p className="text-slate-400 max-w-lg">
              Federated Learning orchestrated by autonomous LLM agents — 
              <strong className="text-slate-300"> {stats?.total_records?.toLocaleString() ?? '—'} records</strong> across{' '}
              <strong className="text-slate-300">{stats?.total_stores ?? '—'} stores</strong>, zero raw data exposure.
            </p>
          </div>
          <div className="hidden lg:flex items-center gap-3">
            <button onClick={() => navigate('/federated')} className="btn-primary flex items-center gap-2">
              <Network className="w-4 h-4" /> Run FL Round
            </button>
            <button onClick={() => navigate('/predict')} className="btn-secondary flex items-center gap-2">
              <TrendingUp className="w-4 h-4" /> Predict Sales
            </button>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Store} label="Total Stores" value={stats?.total_stores?.toLocaleString() ?? '—'} sub="European retail nodes" color="#0ea5e9" />
        <StatCard icon={ShoppingCart} label="Total Records" value={stats?.total_records?.toLocaleString() ?? '—'} sub={`${stats?.date_range.start} → ${stats?.date_range.end}`} color="#8b5cf6" />
        <StatCard icon={TrendingUp} label="Avg Daily Sales" value={`€${stats?.avg_daily_sales?.toLocaleString() ?? '—'}`} sub="Per store average" color="#10b981" trend={2.4} />
        <StatCard icon={Users} label="Avg Customers" value={stats?.avg_customers?.toFixed(0) ?? '—'} sub="Per store per day" color="#f59e0b" />
      </div>

      {/* Second stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Percent} label="Promo Rate" value={`${stats?.promotion_rate?.toFixed(1) ?? '—'}%`} sub="Days with promotion" color="#f43f5e" />
        <StatCard icon={Calendar} label="Holiday Rate" value={`${stats?.holiday_rate?.toFixed(1) ?? '—'}%`} sub="State/public holidays" color="#06b6d4" />
        <StatCard icon={Network} label="Edge Nodes" value={health?.edge_nodes?.toString() ?? '—'} sub="FL simulated nodes" color="#ec4899" />
        <StatCard icon={BarChart2} label="Peak Sales" value={`€${stats?.max_daily_sales?.toLocaleString() ?? '—'}`} sub="Single-day max" color="#84cc16" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Sales Trend */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="section-title">Monthly Sales Trend</div>
              <div className="section-subtitle">Average daily sales by month</div>
            </div>
            <Activity className="w-4 h-4 text-slate-500" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `€${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="sales" name="Avg Sales (€)" stroke="#0ea5e9" strokeWidth={2} fill="url(#salesGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Day of Week Pattern */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="section-title">Weekly Sales Pattern</div>
              <div className="section-subtitle">Average daily sales by day of week</div>
            </div>
            <BarChart2 className="w-4 h-4 text-slate-500" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dowData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `€${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="sales" name="Avg Sales (€)" radius={[4, 4, 0, 0]}>
                {dowData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top 10 Stores */}
        <div className="glass-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="section-title">Top 10 Stores by Revenue</div>
              <div className="section-subtitle">Total sales volume — FL edge node candidates</div>
            </div>
            <Star className="w-4 h-4 text-amber-400" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topStoreData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `€${(v/1000000).toFixed(1)}M`} />
              <YAxis type="category" dataKey="store" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="sales" name="Total Sales (€)" radius={[0, 4, 4, 0]}>
                {topStoreData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Promo Pie */}
        <div className="glass-card p-5 flex flex-col">
          <div className="mb-4">
            <div className="section-title">Promotion Distribution</div>
            <div className="section-subtitle">% days with active promotions</div>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                  <Cell fill="#0ea5e9" />
                  <Cell fill="#1e293b" />
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex gap-4 mt-2">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary-500" />
                <span className="text-xs text-slate-400">Promo {stats?.promotion_rate?.toFixed(1)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-slate-700" />
                <span className="text-xs text-slate-400">Normal {(100 - (stats?.promotion_rate ?? 0)).toFixed(1)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { title: 'Run Federated Round', desc: 'Train all edge nodes and aggregate with LLM', icon: Network, color: '#0ea5e9', path: '/federated' },
          { title: 'Agent Orchestrator', desc: 'Watch the LLM reason about aggregation weights live', icon: Bot, color: '#8b5cf6', path: '/agent' },
          { title: 'Predict Sales', desc: 'Enter store data manually and get AI forecasts', icon: TrendingUp, color: '#10b981', path: '/predict' },
        ].map(item => (
          <button key={item.path} onClick={() => navigate(item.path)}
            className="glass-card p-5 text-left group hover:border-white/10 transition-all duration-300 hover:-translate-y-0.5">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${item.color}20` }}>
                <item.icon className="w-5 h-5" style={{ color: item.color }} />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 group-hover:translate-x-1 transition-all" />
            </div>
            <div className="font-semibold text-slate-100 mb-1">{item.title}</div>
            <div className="text-xs text-slate-500">{item.desc}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
