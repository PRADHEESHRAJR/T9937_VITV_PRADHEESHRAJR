import { useState } from 'react'
import { ShieldCheck, Lock, User, KeyRound, Activity, Database, Check } from 'lucide-react'

export default function Login({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    // Simulate API delay for premium feel
    setTimeout(() => {
      setIsLoading(false)
      onLogin()
    }, 1200)
  }

  return (
    <div className="min-h-screen w-full flex bg-[#09090b] text-slate-200 selection:bg-amber-500/30 overflow-hidden">
      
      {/* LEFT SIDE: Brand & Graphic (Figma-grade visual) */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 relative p-12 overflow-hidden border-r border-white/5">
        
        {/* Animated Background Gradients */}
        <div className="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] rounded-full opacity-20 blur-[120px] bg-[#f59e0b] mix-blend-screen pointer-events-none" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full opacity-10 blur-[100px] bg-[#f43f5e] mix-blend-screen pointer-events-none" />

        {/* Header / Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#f59e0b] to-[#f43f5e] flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.4)]">
              <ShieldCheck size={24} className="text-white" />
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#f59e0b] to-[#f59e0b]">RA</span>
              <span className="text-white">Guard</span>
            </h1>
          </div>
          <p className="text-slate-400 text-lg font-medium tracking-wide">Agentic-IoT Pipeline Monitor</p>
        </div>

        {/* Abstract Glowing Pipeline Network (SVG Graphic) */}
        <div className="absolute inset-0 flex items-center justify-center opacity-40 pointer-events-none">
          <svg width="100%" height="100%" className="absolute" style={{ filter: 'drop-shadow(0 0 8px rgba(245,158,11,0.6))' }}>
            {/* Horizontal Lines */}
            <path d="M 0 400 L 400 400 L 450 350 L 800 350" fill="none" stroke="#f59e0b" strokeWidth="3" className="opacity-80" />
            <path d="M 0 480 L 300 480 L 350 530 L 800 530" fill="none" stroke="#f59e0b" strokeWidth="2" className="opacity-50" />
            
            {/* Vertical Lines */}
            <path d="M 500 0 L 500 250 L 550 300 L 550 800" fill="none" stroke="#f59e0b" strokeWidth="3" className="opacity-80" />
            <path d="M 250 800 L 250 600 L 200 550 L 0 550" fill="none" stroke="#f43f5e" strokeWidth="2" className="opacity-60" />

            {/* Junction Nodes */}
            <circle cx="450" cy="350" r="6" fill="#09090b" stroke="#f59e0b" strokeWidth="2" />
            <circle cx="350" cy="530" r="4" fill="#f59e0b" />
            <circle cx="500" cy="250" r="6" fill="#09090b" stroke="#f59e0b" strokeWidth="2" />
            <circle cx="200" cy="550" r="5" fill="#f43f5e" />

            {/* Flow Animations */}
            <circle cx="0" cy="0" r="3" fill="#fff">
              <animateMotion dur="4s" repeatCount="indefinite" path="M 0 400 L 400 400 L 450 350 L 800 350" />
            </circle>
            <circle cx="0" cy="0" r="3" fill="#fff">
              <animateMotion dur="5s" repeatCount="indefinite" path="M 500 0 L 500 250 L 550 300 L 550 800" />
            </circle>
          </svg>
        </div>

        {/* Floating Stat Cards (Figma Auto Layout style) */}
        <div className="relative z-10 flex flex-col gap-4 max-w-[240px]">
          <div className="bg-white/[0.03] backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-xl transform hover:-translate-y-1 transition-transform duration-300">
            <div className="flex items-center gap-3 text-[#f59e0b] mb-2">
              <Activity size={18} />
              <span className="font-mono text-sm font-semibold uppercase tracking-wider">Active Monitoring</span>
            </div>
            <div className="text-3xl font-bold text-white font-mono">50</div>
            <div className="text-xs text-slate-400 mt-1">Pipeline Segments</div>
          </div>

          <div className="bg-white/[0.03] backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-xl transform translate-x-8 hover:-translate-y-1 transition-transform duration-300">
             <div className="flex items-center gap-3 text-[#10b981] mb-2">
              <Database size={18} />
              <span className="font-mono text-sm font-semibold uppercase tracking-wider">System Status</span>
            </div>
            <div className="text-3xl font-bold text-white font-mono">99.9%</div>
            <div className="text-xs text-slate-400 mt-1">Zero-Cloud Uptime</div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative">
        
        {/* Subtle background glow for right side */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full rounded-full opacity-5 blur-[100px] bg-[#f59e0b] pointer-events-none" />

        <div className="w-full max-w-[420px] bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-3xl p-10 shadow-2xl relative z-10">
          
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-white mb-2">Welcome Back</h2>
            <p className="text-slate-400 text-sm">Secure access to the RAGuard control center</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            
            {/* Username Input */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider pl-1">Operator ID</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                  <User size={18} />
                </div>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black/20 border border-white/10 text-white rounded-xl pl-11 pr-4 py-3 text-sm outline-none focus:border-[#f59e0b] focus:ring-1 focus:ring-[#f59e0b] transition-all"
                  placeholder="Enter your operator ID"
                  required
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between pl-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Password</label>
                <a href="#" className="text-xs text-[#f59e0b] hover:text-[#f43f5e] transition-colors">Forgot password?</a>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                  <KeyRound size={18} />
                </div>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/20 border border-white/10 text-white rounded-xl pl-11 pr-4 py-3 text-sm outline-none focus:border-[#f59e0b] focus:ring-1 focus:ring-[#f59e0b] transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center gap-3 pt-2">
              <label className="relative flex items-center cursor-pointer">
                <input type="checkbox" className="peer sr-only" defaultChecked />
                <div className="w-5 h-5 rounded bg-black/30 border border-white/20 peer-checked:bg-[#f59e0b] peer-checked:border-[#f59e0b] transition-all flex items-center justify-center">
                  <Check size={14} className="text-[#09090b] opacity-0 peer-checked:opacity-100 transition-opacity" strokeWidth={3} />
                </div>
                <span className="ml-3 text-sm text-slate-400 select-none">Remember this device</span>
              </label>
            </div>

            {/* Submit Button */}
            <button 
              type="submit"
              disabled={isLoading}
              className="w-full relative group overflow-hidden rounded-xl font-semibold text-white shadow-[0_0_15px_rgba(245,158,11,0.3)] transition-all hover:shadow-[0_0_25px_rgba(244,63,94,0.5)] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-[#f59e0b] to-[#f43f5e] transition-transform duration-300 group-hover:scale-105" />
              <div className="relative py-3.5 flex items-center justify-center gap-2">
                {isLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <Lock size={18} />
                    <span>Secure Login</span>
                  </>
                )}
              </div>
            </button>

          </form>

          {/* Footer */}
          <div className="mt-8 text-center text-xs text-slate-500">
            <p>Protected by Multi-RAG Validation Protocol v2.0</p>
            <p className="mt-1">Authorized Oil & Gas Personnel Only</p>
          </div>

        </div>
      </div>

    </div>
  )
}
