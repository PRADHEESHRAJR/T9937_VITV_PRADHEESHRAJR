import { useEffect, useState } from 'react'
import { Database, ChevronLeft, ChevronRight, Search, Filter } from 'lucide-react'
import api from '../services/api'

export default function DataExplorer() {
  const [data, setData] = useState<Record<string, unknown>[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [pageSize] = useState(50)

  const fetchData = async (p: number) => {
    setLoading(true)
    try {
      const res = await api.dataExplorer(p, pageSize)
      setData(res.data)
      setTotalPages(res.total_pages)
      setTotal(res.total)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData(1) }, [])

  const filtered = search
    ? data.filter(row =>
        Object.values(row).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
      )
    : data

  const columns = data.length > 0 ? Object.keys(data[0]) : []

  const formatCell = (key: string, val: unknown): string => {
    if (val === null || val === undefined) return '—'
    if (key === 'Sales' || key === 'Customers') return Number(val).toLocaleString()
    return String(val)
  }

  const getCellColor = (key: string, val: unknown): string => {
    if (key === 'Promo' && val === 1) return 'text-emerald-400'
    if (key === 'StateHoliday' && val !== 0 && val !== '0') return 'text-amber-400'
    if (key === 'SchoolHoliday' && val === 1) return 'text-primary-400'
    if (key === 'Open' && val === 0) return 'text-rose-400'
    if (key === 'Sales') return 'text-slate-100 font-medium'
    return 'text-slate-400'
  }

  return (
    <div className="space-y-5 max-w-[1400px]">
      {/* Header */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-primary-500/20">
              <Database className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <div className="section-title">Rossmann Store Sales Dataset</div>
              <div className="section-subtitle">
                {total.toLocaleString()} records — partitioned by store ID for FL simulation
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                placeholder="Search records..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="input-field pl-9 py-2 text-sm w-56"
              />
            </div>
            <div className="flex items-center gap-1 px-3 py-2 rounded-xl bg-white/5 border border-white/8 text-sm text-slate-400">
              <Filter className="w-3.5 h-3.5" />
              Page {page}/{totalPages}
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'rgba(15,20,32,0.8)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                {columns.map(col => (
                  <th key={col} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="text-center py-16 text-slate-500">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
                      Loading dataset...
                    </div>
                  </td>
                </tr>
              ) : filtered.map((row, ri) => (
                <tr key={ri}
                  className="border-b border-white/3 hover:bg-white/2 transition-colors"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  {columns.map(col => (
                    <td key={col} className={`px-4 py-2.5 text-xs font-mono whitespace-nowrap ${getCellColor(col, row[col])}`}>
                      {formatCell(col, row[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
          <div className="text-xs text-slate-500">
            Showing rows {((page - 1) * pageSize + 1).toLocaleString()}–{Math.min(page * pageSize, total).toLocaleString()} of {total.toLocaleString()}
            {search && ` (filtered: ${filtered.length})`}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { const p = Math.max(1, page - 1); setPage(p); fetchData(p) }}
              disabled={page === 1 || loading}
              className="btn-secondary !px-3 !py-2 flex items-center gap-1">
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2 + i, totalPages - 4 + i))
              return (
                <button key={p} onClick={() => { setPage(p); fetchData(p) }}
                  className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${p === page ? 'bg-primary-500 text-white' : 'bg-white/5 text-slate-400 hover:text-slate-200'}`}>
                  {p}
                </button>
              )
            })}
            <button
              onClick={() => { const p = Math.min(totalPages, page + 1); setPage(p); fetchData(p) }}
              disabled={page === totalPages || loading}
              className="btn-secondary !px-3 !py-2 flex items-center gap-1">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Schema */}
      <div className="glass-card p-5">
        <div className="section-title mb-3">Dataset Schema</div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { col: 'Store', type: 'int', desc: 'Store ID (1–1115)' },
            { col: 'DayOfWeek', type: 'int', desc: 'Day (1=Mon, 7=Sun)' },
            { col: 'Date', type: 'date', desc: 'Calendar date' },
            { col: 'Sales', type: 'int', desc: 'Revenue target (€)' },
            { col: 'Customers', type: 'int', desc: 'Footfall count' },
            { col: 'Open', type: 'bool', desc: '1=open, 0=closed' },
            { col: 'Promo', type: 'bool', desc: '1=promotion active' },
            { col: 'StateHoliday', type: 'str', desc: 'Holiday type (a/b/c/0)' },
            { col: 'SchoolHoliday', type: 'bool', desc: 'School holidays' },
          ].map(f => (
            <div key={f.col} className="px-3 py-2 rounded-xl bg-white/3 border border-white/5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm text-slate-100">{f.col}</span>
                <span className="badge-purple text-xs">{f.type}</span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
