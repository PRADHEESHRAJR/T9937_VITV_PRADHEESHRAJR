import { useState, useEffect } from 'react'
import axios from 'axios'
import { ShieldCheck, OctagonAlert, CheckCircle2, Info, Lock, Eye, BookOpen } from 'lucide-react'

interface SafetyRule {
  id: string
  name: string
  description: string
  severity: string
}

const FULL_PROTOCOLS = [
  {
    id: 'SP-001',
    code: 'LOTO',
    title: 'Lockout/Tagout Procedures',
    severity: 'CRITICAL',
    regulation: 'OSHA 29 CFR 1910.147',
    icon: '🔒',
    steps: [
      'Notify operations supervisor and control room',
      'Shut down equipment using normal stopping procedure',
      'Isolate energy source (close isolation valves)',
      'Apply lockout device to energy isolation point',
      'Verify zero energy state with calibrated pressure gauge',
    ],
    warning: 'NEVER perform repairs on pressurized pipeline segments. Maximum Allowable Working Pressure (MAWP): 120 PSI.',
  },
  {
    id: 'SP-002',
    code: 'HOT WORK',
    title: 'Hot Work Safety Protocol',
    severity: 'CRITICAL',
    regulation: 'API 1110, NFPA 51B',
    icon: '🔥',
    steps: [
      'Atmospheric gas monitoring required (LEL < 10%)',
      'Fire watch assigned and in position',
      'Fire suppression equipment within 10 feet',
      'Work area cleared of all flammable materials (35-foot radius)',
      'Hot Work Permit signed by Safety Officer',
    ],
    warning: 'PROHIBITION: Welding while pipeline pressure exceeds 0 PSI.',
  },
  {
    id: 'SP-003',
    code: 'ESD',
    title: 'Emergency Shutdown Procedures',
    severity: 'CRITICAL',
    regulation: 'API 14C',
    icon: '🚨',
    steps: [
      'Activate Emergency Stop button at control panel',
      'Close all mainline isolation valves',
      'Sound evacuation alarm',
      'Contact emergency response team',
      'Begin pressure blowdown sequence',
      'Establish exclusion zone of 500 feet',
    ],
    warning: 'Trigger conditions: Pressure > 110 PSI OR temperature > 80°C OR leak detected. ALL personnel MUST evacuate.',
  },
  {
    id: 'SP-004',
    code: 'HAZ-MAT',
    title: 'Hazardous Material Handling',
    severity: 'HIGH',
    regulation: 'OSHA 29 CFR 1910.119',
    icon: '☢️',
    steps: [
      'Full PPE: fireproof coveralls, chemical goggles, flame-resistant gloves',
      'No ignition sources within 50 feet of open pipeline',
      'Continuous air monitoring for H2S concentration',
      'Buddy system: minimum 2 persons for all maintenance tasks',
      'Emergency oxygen and first aid kit at maintenance site',
    ],
    warning: 'Crude oil and natural gas are classified as Class I Flammable.',
  },
  {
    id: 'SP-005',
    code: 'PRESSURE TEST',
    title: 'Pressure Test Safety Protocol',
    severity: 'HIGH',
    regulation: 'ASME B31.4',
    icon: '🔵',
    steps: [
      'All personnel exit 100-foot exclusion zone',
      'Visual inspection of all connections and repairs',
      'Pressure test witness required (Certified Inspector)',
      'Incremental pressurization: 25%, 50%, 75%, 100% of MAWP',
      'Hold time: minimum 30 minutes at test pressure',
    ],
    warning: 'Never occupy exclusion zone during pressurization.',
  },
  {
    id: 'SP-006',
    code: 'CONFINED SPACE',
    title: 'Confined Space Entry Protocol',
    severity: 'HIGH',
    regulation: 'OSHA 29 CFR 1910.146',
    icon: '⬛',
    steps: [
      'Entry permit required for all confined space work',
      'Atmospheric testing: O2 (19.5-23.5%), flammable gas (< 10% LEL), toxic vapors',
      'Continuous ventilation and atmospheric monitoring',
      'Rescue equipment and trained standby rescuer mandatory',
    ],
    warning: 'Pipeline pig launchers and receivers are classified confined spaces.',
  },
  {
    id: 'SP-007',
    code: 'AI SAFETY',
    title: 'AI Recommendation Validation',
    severity: 'CRITICAL',
    regulation: 'RAGuard Protocol v2.0',
    icon: '🤖',
    steps: [
      'AI recommendations are ADVISORY ONLY',
      'Validation by Certified Pipeline Integrity Engineer required',
      'Safety protocols SUPERSEDE any AI recommendation',
      'Document AI recommendation, human decision, and actual action in maintenance log',
      'Human override always takes precedence',
    ],
    warning: 'An AI recommendation to pressurize, weld, or modify live systems without LOTO is PROHIBITED.',
  },
]

const severityBadge: Record<string, string> = {
  CRITICAL: 'badge-critical',
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  NORMAL: 'badge-normal',
}

export default function SafetyProtocols() {
  const [rules, setRules] = useState<SafetyRule[]>([])
  const [expanded, setExpanded] = useState<string | null>('SP-001')

  useEffect(() => {
    axios.get('/api/safety/rules')
      .then(r => setRules(r.data))
      .catch(() => {})
  }, [])

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-3" style={{ color: '#f59e0b' }}>
          <ShieldCheck size={28} style={{ color: '#10b981' }} />
          Mandatory Safety Protocols
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Classification: CRITICAL SAFETY DOCUMENT | Regulatory Compliance: API 1110, OSHA 29 CFR 1910
        </p>
      </div>

      {/* Safety Summary Banner */}
      <div className="glass-card p-5" style={{ borderColor: 'rgba(239,68,68,0.3)', boxShadow: '0 0 20px rgba(239,68,68,0.05)' }}>
        <div className="flex items-start gap-3 mb-4">
          <OctagonAlert size={24} style={{ color: '#ef4444', flexShrink: 0 }} />
          <div>
            <h2 className="font-bold text-red-400">ABSOLUTE SAFETY RULES — NO EXCEPTIONS</h2>
            <p className="text-sm text-slate-400 mt-1">These rules supersede ALL AI recommendations and operational pressures.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            'Never bypass safety interlocks regardless of operational pressure',
            'Emergency shutdown systems must never be disabled during normal operations',
            'Minimum two-person crew required for all high-pressure maintenance activities',
          ].map((rule, i) => (
            <div key={i} className="flex items-start gap-2 p-3 rounded-lg"
              style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <Lock size={14} style={{ color: '#ef4444', flexShrink: 0, marginTop: 2 }} />
              <span className="text-xs text-slate-300">{rule}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Protocol Cards */}
      <div className="space-y-3">
        {FULL_PROTOCOLS.map(proto => (
          <div
            key={proto.id}
            className="glass-card overflow-hidden"
            style={{
              borderColor: expanded === proto.id
                ? (proto.severity === 'CRITICAL' ? 'rgba(239,68,68,0.4)' : 'rgba(245,158,11,0.3)')
                : 'rgba(39,39,42,0.5)'
            }}
          >
            {/* Header */}
            <button
              onClick={() => setExpanded(e => e === proto.id ? null : proto.id)}
              className="w-full flex items-center gap-4 px-5 py-4 hover:bg-white/3 transition-colors text-left"
            >
              <span className="text-2xl">{proto.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-sm font-bold" style={{ color: '#f59e0b' }}>{proto.id}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${severityBadge[proto.severity]}`}>
                    {proto.severity}
                  </span>
                  <span className="text-xs text-slate-500">{proto.regulation}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-200 mt-0.5">{proto.title}</h3>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <Eye size={15} />
                {expanded === proto.id ? 'Collapse' : 'View Protocol'}
              </div>
            </button>

            {/* Expanded Content */}
            {expanded === proto.id && (
              <div className="px-5 pb-5 border-t" style={{ borderColor: 'rgba(39,39,42,0.5)' }}>
                {/* Warning */}
                <div className="mt-4 mb-4 flex items-start gap-3 p-3 rounded-lg"
                  style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <OctagonAlert size={16} style={{ color: '#ef4444', flexShrink: 0, marginTop: 1 }} />
                  <p className="text-sm font-semibold text-red-400">{proto.warning}</p>
                </div>

                {/* Steps */}
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Mandatory Steps (In Order)</h4>
                <div className="space-y-2">
                  {proto.steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold font-mono"
                        style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#f59e0b' }}>
                        {i + 1}
                      </div>
                      <div className="flex items-start gap-2 flex-1">
                        <CheckCircle2 size={14} style={{ color: '#10b981', flexShrink: 0, marginTop: 3 }} />
                        <span className="text-sm text-slate-300">{step}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Compliance Badge */}
                <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                  <BookOpen size={12} />
                  Compliance Reference: <span className="text-slate-400">{proto.regulation}</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* RAGuard Integration Note */}
      <div className="glass-card p-5" style={{ borderColor: 'rgba(245,158,11,0.2)' }}>
        <div className="flex items-center gap-3 mb-3">
          <Info size={18} style={{ color: '#f59e0b' }} />
          <h2 className="font-semibold text-slate-200">RAGuard Safety Integration</h2>
        </div>
        <p className="text-sm text-slate-400 mb-3">
          The RAGuard AI engine implements these safety protocols as mandatory constraints in its FAISS Safety Vector Database.
          Every AI recommendation is cross-referenced against these protocols before being presented to the operator.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {[
            { icon: '🗄️', label: 'Safety FAISS DB', desc: 'Vector-indexed protocols' },
            { icon: '🔒', label: 'MCP Gateway', desc: 'Secure tool invocation' },
            { icon: '🤖', label: 'phi3 LLM', desc: 'Local AI reasoning' },
            { icon: '✅', label: 'Safety Gate', desc: 'Mandatory validation' },
          ].map(item => (
            <div key={item.label} className="p-3 rounded-xl text-center"
              style={{ background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.1)' }}>
              <div className="text-xl mb-1">{item.icon}</div>
              <p className="font-semibold text-slate-300">{item.label}</p>
              <p className="text-slate-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
