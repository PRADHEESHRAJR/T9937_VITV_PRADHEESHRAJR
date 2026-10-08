import { useEffect, useState } from 'react'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ComposedChart, Line, Cell
} from 'recharts'
import { Store, TrendingUp, Users, Percent, Search, ChevronRight } from 'lucide-react'
import api from '../services/api'
import type { StoreInfo, StoreTimeseries } from '../types'

const COLORS = ['#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e', '#06b6d4']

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

export default function StoreAnalytics() {
  const [stores, setStores] = useState<number[]>([])
  const [selectedStore, setSelectedStore] = useState<number | null>(null)
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null)
  const [timeseries, setTimeseries] = useState<StoreTimeseries[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.listStores().then(r => {
      setStores(r.stores)
      if (r.stores.length > 0) selectStore(r.stores[0])
    })
  }, [])

  const selectStore = async (sid: number) => {
    setSelectedStore(sid)
    setLoading(true)
    try {
      const [info, ts] = await Promise.all([
        api.storeInfo(sid),
        api.storeTimeseries(sid),
      ])
      setStoreInfo(info)
      setTimeseries(ts.timeseries)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const filtered = stores.filter(s => s.toString().includes(search))

  // Monthly avg chart data
  const monthlyChartData = timeseries.slice(-12).map(t => ({
    month: t.YearMonth,
    avg_sales: Math.round(t.avg_sales),
    total_sales: Math.round(t.total_sales),
    avg_customers: Math.round(t.avg_customers),
    promo_days: t.promo_days,
  }))

  return (
    <div className="flex gap-6 max-w-[1400px]">
      {/* Store List */}
      <div className="w-52 flex-shrink-0">
        <div className="glass-card p-4">
          <div className="section-title mb-3">Edge Nodes</div>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              placeholder="Search store..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-8 py-2 text-xs"
            />
          </div>
          <div className="space-y-1 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
            {filtered.map(sid => (
              <button
                key={sid}
                onClick={() => selectStore(sid)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all duration-150 ${
                  selectedStore === sid
                    ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full"
                    style={{ background: selectedStore === sid ? '#0ea5e9' : '#334155' }} />
                  Store #{sid}
                </div>
                <ChevronRight className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Store Detail */}
      <div className="flex-1 space-y-5">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-slate-400 text-sm">Loading store data...</p>
            </div>
          </div>
        ) : storeInfo ? (
          <>
            {/* Store header */}
            <div className="glass-card p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary-500/20">
                    <Store className="w-6 h-6 text-primary-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-100">Store #{storeInfo.store_id}</h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="badge-blue">{storeInfo.total_records.toLocaleString()} records</span>
                      {storeInfo.is_trained && <span className="badge-green">Model Trained</span>}
                      <span className="text-xs text-slate-500">
                        {storeInfo.date_range.start} → {storeInfo.date_range.end}
                      </span>
                    </div>
                  </div>
                </div>
                {storeInfo.last_mse && (
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Last MSE</div>
                    <div className="text-lg font-bold text-amber-400">{storeInfo.last_mse.toLocaleString()}</div>
                  </div>
                )}
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { icon: TrendingUp, label: 'Avg Daily Sales', value: `€${storeInfo.avg_sales.toLocaleString()}`, color: '#0ea5e9' },
                { icon: TrendingUp, label: 'Total Revenue', value: `€${storeInfo.total_sales.toLocaleString()}`, color: '#8b5cf6' },
                { icon: Users, label: 'Avg Customers', value: storeInfo.avg_customers.toFixed(0), color: '#10b981' },
                { icon: Percent, label: 'Promo Rate', value: `${storeInfo.promo_rate.toFixed(1)}%`, color: '#f59e0b' },
              ].map((k, i) => (
                <div key={i} className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <k.icon className="w-4 h-4" style={{ color: k.color }} />
                    <span className="text-xs text-slate-500">{k.label}</span>
                  </div>
                  <div className="text-xl font-bold text-slate-100">{k.value}</div>
                </div>
              ))}
            </div>

            {/* Sales Timeseries */}
            <div className="glass-card p-5">
              <div className="section-title mb-1">Sales Timeseries (Last 12 Months)</div>
              <div className="section-subtitle mb-4">Average and total sales per month for this store</div>
              <ResponsiveContainer width="100%" height={240}>
                <ComposedChart data={monthlyChartData}>
                  <defs>
                    <linearGradient id="storeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={v => v?.slice(2)} />
                  <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={v => `€${(v/1000).toFixed(0)}k`} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area yAxisId="left" type="monotone" dataKey="avg_sales" name="Avg Sales (€)"
                    stroke="#0ea5e9" fill="url(#storeGrad)" strokeWidth={2} />
                  <Line yAxisId="right" type="monotone" dataKey="avg_customers" name="Avg Customers"
                    stroke="#8b5cf6" strokeWidth={2} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Promo impact */}
            <div className="glass-card p-5">
              <div className="section-title mb-1">Promotion Impact Analysis</div>
              <div className="section-subtitle mb-4">Promo days vs sales correlation over time</div>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={monthlyChartData.slice(-6)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={v => v?.slice(2)} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="promo_days" name="Promo Days" radius={[4, 4, 0, 0]}>
                    {monthlyChartData.slice(-6).map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-64 text-slate-500">
            Select a store from the left panel
          </div>
        )}
      </div>
    </div>
  )
}
