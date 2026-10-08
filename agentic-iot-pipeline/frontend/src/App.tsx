import { useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import AIDiagnostics from './pages/AIDiagnostics'
import ManualInput from './pages/ManualInput'
import SafetyProtocols from './pages/SafetyProtocols'
import PipelineMap from './pages/PipelineMap'
import Login from './pages/Login'
import MCPVisualization from './pages/MCPVisualization'

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  return (
    <BrowserRouter>
      <ErrorBoundary>
        {!isAuthenticated ? (
          <Login onLogin={() => setIsAuthenticated(true)} />
        ) : (
          <div className="min-h-screen hex-grid" style={{ background: 'var(--dark)' }}>
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
              <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-10"
                style={{ background: 'radial-gradient(circle, #00d4ff 0%, transparent 70%)' }} />
              <div className="absolute top-1/2 right-0 w-96 h-96 rounded-full opacity-5"
                style={{ background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)' }} />
              <div className="absolute bottom-0 left-1/2 w-96 h-96 rounded-full opacity-5"
                style={{ background: 'radial-gradient(circle, #00d4ff 0%, transparent 70%)' }} />
            </div>
            <Navbar />
            <main className="relative z-10">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/ai-diagnostics" element={<AIDiagnostics />} />
                <Route path="/manual-input" element={<ManualInput />} />
                <Route path="/pipeline-map" element={<PipelineMap />} />
                <Route path="/mcp-flow" element={<MCPVisualization />} />
                <Route path="/safety" element={<SafetyProtocols />} />
              </Routes>
            </main>
          </div>
        )}
      </ErrorBoundary>
    </BrowserRouter>
  )
}
