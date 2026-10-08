import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Sidebar from './components/Layout/Sidebar'
import Header from './components/Layout/Header'
import ProtectedRoute from './components/Layout/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import FederatedRound from './pages/FederatedRound'
import StoreAnalytics from './pages/StoreAnalytics'
import AgentOrchestrator from './pages/AgentOrchestrator'
import Prediction from './pages/Prediction'
import DataExplorer from './pages/DataExplorer'
import TomorrowForecast from './pages/TomorrowForecast'

function AppShell() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return (
    <div className="flex h-screen overflow-hidden bg-surface-950">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto p-6 bg-grid">
          <Routes>
            <Route path="/" element={
              <ProtectedRoute path="/"><Dashboard /></ProtectedRoute>
            } />
            <Route path="/federated" element={
              <ProtectedRoute path="/federated"><FederatedRound /></ProtectedRoute>
            } />
            <Route path="/stores" element={
              <ProtectedRoute path="/stores"><StoreAnalytics /></ProtectedRoute>
            } />
            <Route path="/agent" element={
              <ProtectedRoute path="/agent"><AgentOrchestrator /></ProtectedRoute>
            } />
            <Route path="/predict" element={
              <ProtectedRoute path="/predict"><Prediction /></ProtectedRoute>
            } />
            <Route path="/explorer" element={
              <ProtectedRoute path="/explorer"><DataExplorer /></ProtectedRoute>
            } />
            <Route path="/tomorrow" element={
              <ProtectedRoute path="/tomorrow"><TomorrowForecast /></ProtectedRoute>
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/*" element={<AppShell />} />
      </Routes>
    </AuthProvider>
  )
}

/** Redirect already-logged-in users away from /login */
function LoginRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to="/" replace /> : <Login />
}
