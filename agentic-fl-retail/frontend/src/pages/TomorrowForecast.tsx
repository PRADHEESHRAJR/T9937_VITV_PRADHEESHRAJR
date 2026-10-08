import { useState, useMemo } from 'react'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import {
  CalendarDays, TrendingUp, TrendingDown, Plus, Trash2,
  ShoppingCart, AlertTriangle, Zap, RefreshCw, PackageCheck,
  ArrowUpRight, ArrowDownRight, CloudRain, Sun, Snowflake,
  DollarSign, Leaf, ShoppingBag,
} from 'lucide-react'

// ── Day-of-week ratios derived from Instacart statistics ─────────────────────
const DOW_RATIOS: Record<number, Record<string, number>> = {
  0: { produce: 0.260, dairy: 0.195, snacks: 0.110, beverages: 0.100, personal_care: 0.060, other: 0.275 },
  1: { produce: 0.265, dairy: 0.190, snacks: 0.115, beverages: 0.100, personal_care: 0.060, other: 0.270 },
  2: { produce: 0.270, dairy: 0.185, snacks: 0.118, beverages: 0.102, personal_care: 0.058, other: 0.267 },
  3: { produce: 0.275, dairy: 0.183, snacks: 0.120, beverages: 0.103, personal_care: 0.058, other: 0.261 },
  4: { produce: 0.285, dairy: 0.178, snacks: 0.128, beverages: 0.105, personal_care: 0.057, other: 0.247 },
  5: { produce: 0.305, dairy: 0.165, snacks: 0.138, beverages: 0.098, personal_care: 0.052, other: 0.242 },
  6: { produce: 0.295, dairy: 0.172, snacks: 0.130, beverages: 0.095, personal_care: 0.054, other: 0.254 },
}

const PROMO_BOOST: Record<string, number> = {
  produce: 1.10, dairy: 1.22, snacks: 1.38, beverages: 1.28, personal_care: 1.18, other: 1.12,
}

// ── Feature 5: Weather multipliers per category ───────────────────────────────
const WEATHER_MULTIPLIERS: Record<string, Record<string, number>> = {
  sunny: { produce: 1.12, dairy: 1.00, snacks: 1.08, beverages: 1.25, personal_care: 1.05, other: 1.00 },
  rain:  { produce: 0.85, dairy: 1.05, snacks: 1.18, beverages: 0.80, personal_care: 1.00, other: 1.22 },
  snow:  { produce: 0.70, dairy: 1.18, snacks: 1.30, beverages: 0.65, personal_care: 0.95, other: 1.35 },
}

// ── Feature 2: Product Affinity Matrix (cross-sell boost) ─────────────────────
// If category A is on promo → category B gets a spillover boost
const AFFINITY_BOOST: Record<string, Record<string, number>> = {
  snacks:       { beverages: 1.15, other: 1.05 },
  beverages:    { snacks: 1.10 },
  produce:      { dairy: 1.08 },
  dairy:        { produce: 1.06, other: 1.04 },
  personal_care:{ other: 1.03 },
  other:        {},
}

const BASKET_PROMO_BOOST = 1.18
const AVG_BASKET: Record<number, number> = { 0: 13.8, 1: 14.2, 2: 14.5, 3: 14.8, 4: 15.3, 5: 16.1, 6: 15.7 }
const PEAK_HOUR: Record<number, number>  = { 0: 10, 1: 10, 2: 11, 3: 10, 4: 15, 5: 13, 6: 14 }

const COLORS = ['#10b981', '#0ea5e9', '#8b5cf6', '#f59e0b', '#f43f5e', '#06b6d4']
const DOW_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const CATEGORIES = ['produce', 'dairy', 'snacks', 'beverages', 'personal_care', 'other']
const CATEGORY_LABELS: Record<string, string> = {
  produce: '🥦 Produce', dairy: '🥛 Dairy', snacks: '🍟 Snacks',
  beverages: '🥤 Beverages', personal_care: '🧴 Personal Care', other: '📦 Other',
}

// ── Sample product data ───────────────────────────────────────────────────────
const SAMPLE_PRODUCTS = [
  { id: 1, name: 'Organic Bananas',   category: 'produce',       qty: 320, price: 1.29, stock: 400, cost: 0.60, perishable: true  },
  { id: 2, name: 'Whole Milk 1L',     category: 'dairy',         qty: 210, price: 1.49, stock: 280, cost: 0.75, perishable: true  },
  { id: 3, name: 'Kettle Chips',      category: 'snacks',        qty: 145, price: 2.99, stock: 200, cost: 1.20, perishable: false },
  { id: 4, name: 'Sparkling Water',   category: 'beverages',     qty: 190, price: 0.99, stock: 250, cost: 0.30, perishable: false },
  { id: 5, name: 'Shampoo 400ml',     category: 'personal_care', qty: 80,  price: 3.49, stock: 120, cost: 1.50, perishable: false },
  { id: 6, name: 'Whole Grain Bread', category: 'other',         qty: 175, price: 2.29, stock: 200, cost: 0.90, perishable: true  },
]

interface Product {
  id: number
  name: string
  category: string
  qty: number
  price: number
  stock: number    // Feature 1: Current Stock on Hand
  cost: number     // Feature 3: Cost per unit for profit calculation
  perishable: boolean // Feature 4: Spoilage risk flag
}

// ── Hourly demand curve ───────────────────────────────────────────────────────
function buildHourlyData(totalSales: number, peakHour: number) {
  const weights = Array.from({ length: 13 }, (_, i) => {
    const h = 8 + i
    const dist = Math.abs(h - peakHour)
    return Math.max(0.02, 1 - dist * 0.13)
  })
  const sum = weights.reduce((a, b) => a + b, 0)
  return weights.map((w, i) => ({
    hour: `${8 + i}:00`,
    sales: Math.round((w / sum) * totalSales),
  }))
}

// ── Tooltip ───────────────────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card px-4 py-3 text-sm">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">
          {p.name}: {typeof p.value === 'number' ? `€${p.value.toLocaleString()}` : p.value}
        </p>
      ))}
    </div>
  )
}

// ── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({
  label, value, sub, icon: Icon, color, change,
}: { label: string; value: string; sub?: string; icon: any; color: string; change?: number }) {
  return (
    <div className="glass-card p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}20` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        {change !== undefined && (
          <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${change >= 0 ? 'text-emerald-400 bg-emerald-400/10' : 'text-rose-400 bg-rose-400/10'}`}>
            {change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {Math.abs(change).toFixed(1)}%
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

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function TomorrowForecast() {
  const today       = new Date()
  const tomorrow    = new Date(today); tomorrow.setDate(today.getDate() + 1)
  const todayDow    = today.getDay()
  const tomorrowDow = tomorrow.getDay()

  const [products, setProducts]             = useState<Product[]>(SAMPLE_PRODUCTS)
  const [promoToday, setPromoToday]         = useState(false)
  const [promoTomorrow, setPromoTomorrow]   = useState(false)
  const [customerChange, setCustomerChange] = useState(0)
  const [weather, setWeather]               = useState<'sunny' | 'rain' | 'snow'>('sunny') // Feature 5
  const [predicted, setPredicted]           = useState(false)

  // ── Add / Remove / Update product rows ───────────────────────────────────
  const addRow = () => setProducts(p => [...p, {
    id: Date.now(), name: '', category: 'produce', qty: 0, price: 0,
    stock: 0, cost: 0, perishable: false,
  }])
  const removeRow = (id: number) => setProducts(p => p.filter(x => x.id !== id))
  const updateRow = (id: number, field: keyof Product, val: string | number | boolean) =>
    setProducts(p => p.map(x => x.id === id ? { ...x, [field]: val } : x))

  // ── Today totals ─────────────────────────────────────────────────────────
  const todayTotal = useMemo(
    () => products.reduce((s, p) => s + p.qty * p.price, 0),
    [products]
  )

  // ── Prediction engine ─────────────────────────────────────────────────────
  const prediction = useMemo(() => {
    if (!predicted || todayTotal === 0) return null

    const custFactor     = 1 + customerChange / 100
    const todayRatios    = DOW_RATIOS[todayDow]
    const tomorrowRatios = DOW_RATIOS[tomorrowDow]
    const weatherMult    = WEATHER_MULTIPLIERS[weather]

    // Feature 2: Calculate which categories are on promo tomorrow (for affinity)
    const promoCategories = promoTomorrow ? CATEGORIES : []

    // Per-category today sales
    const todayCatSales: Record<string, number> = {}
    CATEGORIES.forEach(cat => {
      const ratio = todayRatios[cat]
      const boost = promoToday ? PROMO_BOOST[cat] : 1
      todayCatSales[cat] = todayTotal * ratio * boost
    })

    // Per-category tomorrow prediction WITH weather + affinity
    const tomorrowCatSales: Record<string, number> = {}
    CATEGORIES.forEach(cat => {
      const tRatio = tomorrowRatios[cat]
      const promoB = promoTomorrow ? PROMO_BOOST[cat] : 1
      const weatherB = weatherMult[cat]

      // Feature 2: Affinity boost — if any promo cat has affinity with this cat
      let affinityB = 1.0
      promoCategories.forEach(promoCat => {
        if (AFFINITY_BOOST[promoCat]?.[cat]) {
          affinityB = Math.max(affinityB, AFFINITY_BOOST[promoCat][cat])
        }
      })

      tomorrowCatSales[cat] = todayTotal * tRatio * promoB * custFactor * weatherB * affinityB
    })

    const tomorrowTotal = Object.values(tomorrowCatSales).reduce((a, b) => a + b, 0)
    const changePct = ((tomorrowTotal - todayTotal) / todayTotal) * 100

    // Per-product predictions with all 5 features
    const productPredictions = products.map(p => {
      const tRatio     = tomorrowRatios[p.category] ?? 0.1
      const todayRatio = todayRatios[p.category] ?? 0.1
      const promoB     = promoTomorrow ? PROMO_BOOST[p.category] ?? 1.1 : 1
      const weatherB   = weatherMult[p.category] ?? 1.0

      // Feature 2: Affinity boost for this product's category
      let affinityB = 1.0
      promoCategories.forEach(promoCat => {
        if (AFFINITY_BOOST[promoCat]?.[p.category]) {
          affinityB = Math.max(affinityB, AFFINITY_BOOST[promoCat][p.category])
        }
      })

      const factor   = (tRatio / todayRatio) * promoB * custFactor * weatherB * affinityB
      const predQty  = Math.round(p.qty * factor)
      const predRev  = predQty * p.price
      const todayRev = p.qty * p.price

      // Feature 3: Profit calculation
      const todayProfit  = p.qty * (p.price - p.cost)
      const predProfit   = predQty * (p.price - p.cost)

      // Feature 1: Reorder calculation (Stock on Hand - Predicted Qty)
      const reorderQty = Math.max(0, predQty - p.stock)

      // Feature 4: Spoilage risk — perishable + traffic drop
      const trafficDrop = custFactor < 0.95 || changePct < -5
      const spoilageRisk = p.perishable && trafficDrop
        ? predQty < p.stock * 0.5 ? 'HIGH' : 'MEDIUM'
        : 'NONE'

      // Stock alert logic (enhanced)
      const stockAlert = reorderQty > 0
        ? reorderQty > p.stock * 0.5 ? 'HIGH' : 'MEDIUM'
        : 'LOW'

      return {
        ...p,
        pred_qty:     predQty,
        pred_rev:     predRev,
        today_rev:    todayRev,
        change_pct:   todayRev > 0 ? ((predRev - todayRev) / todayRev) * 100 : 0,
        stock_alert:  stockAlert,
        reorder_qty:  reorderQty,       // Feature 1
        today_profit: todayProfit,      // Feature 3
        pred_profit:  predProfit,       // Feature 3
        spoilage_risk: spoilageRisk,    // Feature 4
      }
    })

    // Feature 3: Total profit
    const totalTodayProfit = productPredictions.reduce((s, p) => s + p.today_profit, 0)
    const totalPredProfit  = productPredictions.reduce((s, p) => s + p.pred_profit, 0)
    const profitChangePct  = totalTodayProfit > 0
      ? ((totalPredProfit - totalTodayProfit) / totalTodayProfit) * 100
      : 0

    // Basket size
    const basket = AVG_BASKET[tomorrowDow] * (promoTomorrow ? BASKET_PROMO_BOOST : 1)

    // Category bar data
    const catComparison = CATEGORIES.map(cat => ({
      category: CATEGORY_LABELS[cat],
      Today:    Math.round(todayCatSales[cat]),
      Tomorrow: Math.round(tomorrowCatSales[cat]),
    }))

    // Pie data
    const pieData = CATEGORIES.map(cat => ({
      name:  CATEGORY_LABELS[cat],
      value: Math.round(tomorrowCatSales[cat]),
    }))

    // Profit pie data
    const profitPieData = productPredictions
      .filter(p => p.pred_profit > 0)
      .map(p => ({ name: p.name || 'Product', value: Math.round(p.pred_profit) }))

    // Hourly curves
    const todayHourly    = buildHourlyData(todayTotal, PEAK_HOUR[todayDow])
    const tomorrowHourly = buildHourlyData(tomorrowTotal, PEAK_HOUR[tomorrowDow])
    const hourlyData = todayHourly.map((h, i) => ({
      hour: h.hour, Today: h.sales, Tomorrow: tomorrowHourly[i].sales,
    }))

    // Feature 1: Purchase order items
    const purchaseOrders = productPredictions.filter(p => p.reorder_qty > 0)

    // Feature 4: Spoilage warnings
    const spoilageWarnings = productPredictions.filter(p => p.spoilage_risk !== 'NONE')

    return {
      tomorrowTotal, changePct, tomorrowCatSales, catComparison, pieData,
      profitPieData, hourlyData, productPredictions, basket,
      peakHour: PEAK_HOUR[tomorrowDow],
      totalTodayProfit, totalPredProfit, profitChangePct,
      purchaseOrders, spoilageWarnings,
    }
  }, [predicted, products, promoToday, promoTomorrow, customerChange, weather,
      todayTotal, todayDow, tomorrowDow])

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-[1400px]">

      {/* ── Page Header ── */}
      <div className="glass-card p-6" style={{
        background: 'linear-gradient(135deg,rgba(16,185,129,0.10) 0%,rgba(14,165,233,0.08) 100%)',
        border: '1px solid rgba(16,185,129,0.2)',
      }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-emerald-500/20">
            <CalendarDays className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="section-title">Tomorrow's Sales Forecast</div>
            <div className="section-subtitle">
              Enter today's ({DOW_LABELS[todayDow]}) sales → Predict {DOW_LABELS[tomorrowDow]}'s revenue, profit, reorder needs &amp; spoilage risks
            </div>
          </div>
        </div>
      </div>

      {/* ── Settings Row ── */}
      <div className="glass-card p-5">
        <div className="section-title mb-4">Forecast Settings</div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 items-end">
          {/* Today */}
          <div>
            <label className="label">Today ({DOW_LABELS[todayDow]})</label>
            <input readOnly value={today.toLocaleDateString('en-GB')} className="input-field text-slate-400 cursor-not-allowed" />
          </div>
          {/* Tomorrow */}
          <div>
            <label className="label">Predicting for ({DOW_LABELS[tomorrowDow]})</label>
            <input readOnly value={tomorrow.toLocaleDateString('en-GB')} className="input-field text-emerald-400 cursor-not-allowed" />
          </div>
          {/* Customer change */}
          <div>
            <label className="label">Expected Customer Change (%)</label>
            <input
              type="number" min={-50} max={100} value={customerChange}
              onChange={e => setCustomerChange(+e.target.value)}
              className="input-field"
              placeholder="e.g. +10 for 10% more"
            />
          </div>
          {/* Feature 5: Weather dropdown */}
          <div>
            <label className="label">Tomorrow's Weather</label>
            <select
              value={weather}
              onChange={e => setWeather(e.target.value as any)}
              className="input-field"
            >
              <option value="sunny">☀️ Sunny</option>
              <option value="rain">🌧️ Rain</option>
              <option value="snow">❄️ Snow</option>
            </select>
          </div>
          {/* Run button */}
          <button
            onClick={() => setPredicted(true)}
            disabled={products.length === 0 || todayTotal === 0}
            className="btn-primary flex items-center justify-center gap-2"
          >
            <TrendingUp className="w-4 h-4" />
            Predict Tomorrow
          </button>
        </div>

        {/* Promo toggles */}
        <div className="flex gap-6 mt-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={promoToday} onChange={e => setPromoToday(e.target.checked)} className="w-4 h-4 accent-emerald-500" />
            <span className="text-sm text-slate-300">Promotion Active <span className="text-slate-500">(Today)</span></span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={promoTomorrow} onChange={e => setPromoTomorrow(e.target.checked)} className="w-4 h-4 accent-emerald-500" />
            <span className="text-sm text-slate-300">Promotion Active <span className="text-slate-500">(Tomorrow)</span></span>
          </label>
        </div>

        {/* Feature 5: Weather impact note */}
        <div className="mt-3 p-3 rounded-xl flex items-center gap-2" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
          {weather === 'sunny' && <Sun className="w-4 h-4 text-amber-400 flex-shrink-0" />}
          {weather === 'rain'  && <CloudRain className="w-4 h-4 text-blue-400 flex-shrink-0" />}
          {weather === 'snow'  && <Snowflake className="w-4 h-4 text-cyan-400 flex-shrink-0" />}
          <span className="text-xs text-slate-400">
            {weather === 'sunny' && 'Sunny weather boosts Beverages (+25%) and Produce (+12%). Cold drinks fly off shelves.'}
            {weather === 'rain'  && 'Rain shifts demand — Snacks +18%, Other (soups/canned) +22%. Beverages drop -20%. Produce suffers -15%.'}
            {weather === 'snow'  && 'Snow triggers stockpiling — Dairy +18%, Snacks +30%. Beverages drop -35%. Produce falls -30%.'}
          </span>
        </div>
      </div>

      {/* ── Today's Sales Input Table ── */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="section-title">Today's Sales Data</div>
            <div className="section-subtitle">Enter actual product sales — include stock on hand, cost price &amp; perishability</div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => { setProducts(SAMPLE_PRODUCTS); setPredicted(false) }}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Load Sample
            </button>
            <button onClick={addRow} className="btn-primary flex items-center gap-2 text-sm">
              <Plus className="w-3.5 h-3.5" /> Add Product
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'rgba(15,20,32,0.8)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                {['#', 'Product Name', 'Category', "Today's Qty Sold", 'Unit Price (€)', 'Cost Price (€)', 'Stock on Hand', 'Perishable?', "Today's Revenue", ''].map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => (
                <tr key={p.id} className="hover:bg-white/2 transition-colors" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <td className="px-3 py-2.5 text-xs text-slate-600 font-mono">{i + 1}</td>
                  <td className="px-3 py-2.5">
                    <input
                      value={p.name}
                      onChange={e => updateRow(p.id, 'name', e.target.value)}
                      placeholder="Product name"
                      className="input-field py-1.5 text-sm w-36"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      value={p.category}
                      onChange={e => updateRow(p.id, 'category', e.target.value)}
                      className="input-field py-1.5 text-sm"
                    >
                      {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="number" min={0} value={p.qty}
                      onChange={e => updateRow(p.id, 'qty', +e.target.value)}
                      className="input-field py-1.5 text-sm w-20"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="number" min={0} step={0.01} value={p.price}
                      onChange={e => updateRow(p.id, 'price', +e.target.value)}
                      className="input-field py-1.5 text-sm w-20"
                    />
                  </td>
                  {/* Feature 3: Cost price */}
                  <td className="px-3 py-2.5">
                    <input
                      type="number" min={0} step={0.01} value={p.cost}
                      onChange={e => updateRow(p.id, 'cost', +e.target.value)}
                      className="input-field py-1.5 text-sm w-20"
                      placeholder="0.00"
                    />
                  </td>
                  {/* Feature 1: Stock on hand */}
                  <td className="px-3 py-2.5">
                    <input
                      type="number" min={0} value={p.stock}
                      onChange={e => updateRow(p.id, 'stock', +e.target.value)}
                      className="input-field py-1.5 text-sm w-20"
                    />
                  </td>
                  {/* Feature 4: Perishable checkbox */}
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={p.perishable}
                      onChange={e => updateRow(p.id, 'perishable', e.target.checked)}
                      className="w-4 h-4 accent-amber-500"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-sm font-semibold text-slate-100 whitespace-nowrap">
                    €{(p.qty * p.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-3 py-2.5">
                    <button onClick={() => removeRow(p.id)} className="text-slate-600 hover:text-rose-400 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {/* Totals row */}
              <tr style={{ background: 'rgba(16,185,129,0.05)', borderTop: '1px solid rgba(16,185,129,0.2)' }}>
                <td colSpan={8} className="px-3 py-3 text-sm font-bold text-slate-300 uppercase tracking-wider">Total Today</td>
                <td className="px-3 py-3 text-lg font-bold text-emerald-400 whitespace-nowrap">
                  €{todayTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── RESULTS ── */}
      {prediction && (
        <>
          {/* ── 6 KPI Cards ── */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <KpiCard label="Predicted Revenue"
              value={`€${Math.round(prediction.tomorrowTotal).toLocaleString()}`}
              sub={`vs €${Math.round(todayTotal).toLocaleString()} today`}
              icon={TrendingUp} color="#10b981" change={prediction.changePct} />
            <KpiCard label="Revenue Change"
              value={`${prediction.changePct >= 0 ? '+' : ''}${prediction.changePct.toFixed(1)}%`}
              sub={prediction.changePct >= 0 ? 'Revenue increase' : 'Revenue decrease'}
              icon={prediction.changePct >= 0 ? TrendingUp : TrendingDown}
              color={prediction.changePct >= 0 ? '#0ea5e9' : '#f43f5e'} />
            {/* Feature 3: Profit card */}
            <KpiCard label="Predicted Profit"
              value={`€${Math.round(prediction.totalPredProfit).toLocaleString()}`}
              sub={`vs €${Math.round(prediction.totalTodayProfit).toLocaleString()} today`}
              icon={DollarSign} color="#8b5cf6" change={prediction.profitChangePct} />
            <KpiCard label="Avg Basket Size"
              value={`${prediction.basket.toFixed(1)} items`}
              sub={`Peak hour: ${prediction.peakHour}:00`}
              icon={ShoppingCart} color="#f59e0b" />
            {/* Feature 1: Reorder card */}
            <KpiCard label="Items to Reorder"
              value={`${prediction.purchaseOrders.length} products`}
              sub={prediction.purchaseOrders.length > 0
                ? `${prediction.purchaseOrders.reduce((s, p) => s + p.reorder_qty, 0)} total units`
                : 'Stock sufficient'}
              icon={ShoppingBag} color="#f43f5e" />
            {/* Feature 4: Spoilage card */}
            <KpiCard label="Spoilage Risk"
              value={`${prediction.spoilageWarnings.length} items`}
              sub={prediction.spoilageWarnings.length > 0 ? 'Do NOT over-restock' : 'No spoilage risk'}
              icon={Leaf} color={prediction.spoilageWarnings.length > 0 ? '#f59e0b' : '#10b981'} />
          </div>

          {/* Feature 1: Purchase Order Box */}
          {prediction.purchaseOrders.length > 0 && (
            <div className="glass-card p-5" style={{ border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.04)' }}>
              <div className="flex items-center gap-3 mb-4">
                <ShoppingBag className="w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <div className="section-title text-rose-400">🛒 Automated Purchase Order — Tonight</div>
                  <div className="section-subtitle">These products need restocking before opening tomorrow</div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: 'rgba(15,20,32,0.8)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      {['Product', 'Category', 'Stock on Hand', 'Predicted Sell', 'Reorder Qty', 'Urgency'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {prediction.purchaseOrders.map((p, i) => (
                      <tr key={i} className="hover:bg-white/2 transition-colors" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td className="px-4 py-3 text-sm text-slate-100 font-medium">{p.name || '—'}</td>
                        <td className="px-4 py-3 text-xs text-slate-400">{CATEGORY_LABELS[p.category]}</td>
                        <td className="px-4 py-3 text-sm font-mono text-slate-300">{p.stock} units</td>
                        <td className="px-4 py-3 text-sm font-mono text-amber-400">{p.pred_qty} units</td>
                        <td className="px-4 py-3 text-sm font-mono font-bold text-rose-400">+{p.reorder_qty} units</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            p.stock_alert === 'HIGH'   ? 'text-rose-400 bg-rose-400/10' :
                            p.stock_alert === 'MEDIUM' ? 'text-amber-400 bg-amber-400/10' :
                                                         'text-emerald-400 bg-emerald-400/10'
                          }`}>
                            {p.stock_alert === 'HIGH' ? '🚨 ORDER NOW' : '⚠️ ORDER TONIGHT'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Feature 4: Spoilage Warning Box */}
          {prediction.spoilageWarnings.length > 0 && (
            <div className="glass-card p-5" style={{ border: '1px solid rgba(245,158,11,0.25)', background: 'rgba(245,158,11,0.04)' }}>
              <div className="flex items-center gap-3 mb-3">
                <Leaf className="w-5 h-5 text-amber-400 flex-shrink-0" />
                <div>
                  <div className="section-title text-amber-400">⚠️ Spoilage Risk Warning</div>
                  <div className="section-subtitle">Perishable items at risk due to predicted traffic drop. Do NOT over-restock these items tonight.</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {prediction.spoilageWarnings.map((p, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-xl"
                    style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
                    <span className="text-xs font-semibold text-amber-400">{p.name || 'Product'}</span>
                    <span className="text-[10px] text-amber-600 px-1.5 py-0.5 rounded-full bg-amber-400/10">
                      {p.spoilage_risk} RISK
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Chart Row 1 — Hourly Demand + Category Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Hourly Demand Curve */}
            <div className="glass-card p-5">
              <div className="section-title mb-1">Hourly Demand Curve</div>
              <div className="section-subtitle mb-4">Today vs Tomorrow — hour-by-hour revenue distribution</div>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={prediction.hourlyData}>
                  <defs>
                    <linearGradient id="gToday" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#0ea5e9" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gTomorrow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="hour" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `€${(v/1000).toFixed(1)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Area type="monotone" dataKey="Today"    stroke="#0ea5e9" strokeWidth={2} fill="url(#gToday)" />
                  <Area type="monotone" dataKey="Tomorrow" stroke="#10b981" strokeWidth={2} fill="url(#gTomorrow)" strokeDasharray="5 3" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Category Bar Comparison */}
            <div className="glass-card p-5">
              <div className="section-title mb-1">Category Revenue Comparison</div>
              <div className="section-subtitle mb-4">Today vs Tomorrow by product category (incl. weather &amp; affinity effects)</div>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={prediction.catComparison} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="category" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `€${(v/1000).toFixed(1)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar dataKey="Today"    fill="#0ea5e9" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Tomorrow" fill="#10b981" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart Row 2 — Revenue Pie + Profit Pie */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tomorrow Revenue Pie */}
            <div className="glass-card p-5">
              <div className="section-title mb-1">Tomorrow's Revenue Split</div>
              <div className="section-subtitle mb-4">Predicted distribution by category</div>
              <div className="flex items-center gap-6">
                <ResponsiveContainer width="55%" height={220}>
                  <PieChart>
                    <Pie data={prediction.pieData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" paddingAngle={3}>
                      {prediction.pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 flex-1">
                  {prediction.pieData.map((d, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-xs text-slate-400">{d.name}</span>
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-200">€{d.value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Feature 3: Profit Pie */}
            <div className="glass-card p-5">
              <div className="section-title mb-1">Predicted Profit by Product</div>
              <div className="section-subtitle mb-4">Tomorrow's net profit per product (after cost of goods)</div>
              <div className="flex items-center gap-6">
                <ResponsiveContainer width="55%" height={220}>
                  <PieChart>
                    <Pie data={prediction.profitPieData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" paddingAngle={3}>
                      {prediction.profitPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 flex-1 max-h-52 overflow-y-auto">
                  {prediction.profitPieData.map((d, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-xs text-slate-400 truncate max-w-[90px]">{d.name}</span>
                      </div>
                      <span className="text-xs font-mono font-semibold text-violet-400">€{d.value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Product-level Horizontal Bar */}
          <div className="glass-card p-5">
            <div className="section-title mb-1">Product Revenue: Today vs Tomorrow</div>
            <div className="section-subtitle mb-4">Per-product revenue comparison (weather &amp; promo affinity applied)</div>
            <ResponsiveContainer width="100%" height={Math.max(200, products.length * 42)}>
              <BarChart
                data={prediction.productPredictions.map(p => ({
                  name:     p.name.length > 14 ? p.name.slice(0, 14) + '…' : p.name,
                  Today:    Math.round(p.today_rev),
                  Tomorrow: Math.round(p.pred_rev),
                  Profit:   Math.round(p.pred_profit),
                }))}
                layout="vertical" barGap={2}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={v => `€${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar dataKey="Today"    fill="#0ea5e9" radius={[0, 3, 3, 0]} />
                <Bar dataKey="Tomorrow" fill="#10b981" radius={[0, 3, 3, 0]} />
                <Bar dataKey="Profit"   fill="#8b5cf6" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Full Product Forecast Table with all 5 features */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-3 mb-4">
              <PackageCheck className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="section-title">Complete Product Forecast — All Features</div>
                <div className="section-subtitle">Revenue, Profit, Reorder Qty, Perishable Status &amp; Stock Alerts</div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: 'rgba(15,20,32,0.8)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    {['Product', 'Category', 'Perishable', 'Today Qty', 'Tmrw Qty', 'Today Rev', 'Tmrw Rev', 'Today Profit', 'Tmrw Profit', 'Change', 'Stock', 'Reorder', 'Spoilage', 'Alert'].map(h => (
                      <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {prediction.productPredictions.map((p, i) => (
                    <tr key={i} className="hover:bg-white/2 transition-colors" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      <td className="px-3 py-3 text-sm text-slate-100 font-medium whitespace-nowrap">{p.name || '—'}</td>
                      <td className="px-3 py-3 text-xs text-slate-400 whitespace-nowrap">{CATEGORY_LABELS[p.category]}</td>
                      {/* Feature 4 */}
                      <td className="px-3 py-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${p.perishable ? 'text-amber-400 bg-amber-400/10' : 'text-slate-600 bg-slate-600/10'}`}>
                          {p.perishable ? '🌿 Yes' : 'No'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-sm font-mono text-slate-300">{p.qty}</td>
                      <td className="px-3 py-3 text-sm font-mono text-emerald-400 font-semibold">{p.pred_qty}</td>
                      <td className="px-3 py-3 text-sm font-mono text-slate-300">€{p.today_rev.toFixed(2)}</td>
                      <td className="px-3 py-3 text-sm font-mono text-emerald-400 font-semibold">€{p.pred_rev.toFixed(2)}</td>
                      {/* Feature 3 */}
                      <td className="px-3 py-3 text-sm font-mono text-slate-300">€{p.today_profit.toFixed(2)}</td>
                      <td className="px-3 py-3 text-sm font-mono text-violet-400 font-semibold">€{p.pred_profit.toFixed(2)}</td>
                      <td className="px-3 py-3">
                        <span className={`flex items-center gap-1 text-xs font-semibold ${p.change_pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {p.change_pct >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                          {Math.abs(p.change_pct).toFixed(1)}%
                        </span>
                      </td>
                      {/* Feature 1 */}
                      <td className="px-3 py-3 text-sm font-mono text-slate-300">{p.stock}</td>
                      <td className="px-3 py-3">
                        {p.reorder_qty > 0
                          ? <span className="text-sm font-bold text-rose-400">+{p.reorder_qty}</span>
                          : <span className="text-xs text-emerald-500">✓ OK</span>}
                      </td>
                      {/* Feature 4 */}
                      <td className="px-3 py-3">
                        {p.spoilage_risk !== 'NONE'
                          ? <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${p.spoilage_risk === 'HIGH' ? 'text-rose-400 bg-rose-400/10' : 'text-amber-400 bg-amber-400/10'}`}>⚠️ {p.spoilage_risk}</span>
                          : <span className="text-xs text-slate-600">—</span>}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          p.stock_alert === 'HIGH'   ? 'text-rose-400 bg-rose-400/10' :
                          p.stock_alert === 'MEDIUM' ? 'text-amber-400 bg-amber-400/10' :
                                                       'text-emerald-400 bg-emerald-400/10'
                        }`}>
                          {p.stock_alert}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {/* Summary row */}
                  <tr style={{ background: 'rgba(16,185,129,0.06)', borderTop: '1px solid rgba(16,185,129,0.2)' }}>
                    <td colSpan={5} className="px-3 py-3 text-sm font-bold text-slate-300 uppercase tracking-wider">Grand Total</td>
                    <td className="px-3 py-3 text-sm font-bold text-slate-100">€{todayTotal.toFixed(2)}</td>
                    <td className="px-3 py-3 text-sm font-bold text-emerald-400">€{Math.round(prediction.tomorrowTotal).toLocaleString()}</td>
                    <td className="px-3 py-3 text-sm font-bold text-slate-100">€{prediction.totalTodayProfit.toFixed(2)}</td>
                    <td className="px-3 py-3 text-sm font-bold text-violet-400">€{prediction.totalPredProfit.toFixed(2)}</td>
                    <td className="px-3 py-3">
                      <span className={`text-sm font-bold ${prediction.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {prediction.changePct >= 0 ? '+' : ''}{prediction.changePct.toFixed(1)}%
                      </span>
                    </td>
                    <td colSpan={4} />
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Insight Banner */}
          <div className="glass-card p-4 flex items-start gap-3" style={{ border: '1px solid rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.05)' }}>
            <Zap className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-slate-300 space-y-1">
              <p>
                <strong className="text-emerald-400">AI Insight:</strong>{' '}
                Tomorrow is a <strong className="text-slate-100">{DOW_LABELS[tomorrowDow]}</strong>.
                Peak shopping expected at <strong className="text-slate-100">{prediction.peakHour}:00</strong>,
                avg basket <strong className="text-slate-100">{prediction.basket.toFixed(1)} items</strong>.
              </p>
              {weather !== 'sunny' && (
                <p>
                  <strong className="text-amber-400">Weather Alert:</strong>{' '}
                  {weather === 'rain' && '🌧️ Rain predicted — Snacks & canned goods demand spikes. Reduce fresh produce orders. Push online delivery.'}
                  {weather === 'snow' && '❄️ Snow predicted — Customers will stockpile. Heavy demand on Dairy & Snacks. Minimize fresh produce restock.'}
                </p>
              )}
              {promoTomorrow && (
                <p>
                  <strong className="text-violet-400">Promo Affinity:</strong>{' '}
                  Promotion active — expect cross-category spillover. Snacks promo will boost Beverages by ~15%. Produce promo lifts Dairy by ~8%.
                </p>
              )}
              {prediction.purchaseOrders.length > 0 && (
                <p>
                  <strong className="text-rose-400">Action Required:</strong>{' '}
                  {prediction.purchaseOrders.length} product(s) need restocking tonight. Total reorder: {prediction.purchaseOrders.reduce((s, p) => s + p.reorder_qty, 0)} units.
                </p>
              )}
              {prediction.spoilageWarnings.length > 0 && (
                <p>
                  <strong className="text-amber-400">Spoilage Warning:</strong>{' '}
                  {prediction.spoilageWarnings.map(p => p.name).join(', ')} — perishable items at risk. Do NOT over-order tonight.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
