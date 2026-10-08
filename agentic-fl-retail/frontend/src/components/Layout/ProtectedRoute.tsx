import { Navigate, useLocation } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

interface ProtectedRouteProps {
  children: React.ReactNode
  path: string
}

export default function ProtectedRoute({ children, path }: ProtectedRouteProps) {
  const { isAuthenticated, hasPage, user } = useAuth()
  const location = useLocation()

  // Not logged in → redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Logged in but no permission → show access denied card
  if (!hasPage(path)) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="glass-card p-10 text-center max-w-sm">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'rgba(244,63,94,0.15)', border: '1px solid rgba(244,63,94,0.3)' }}>
            <Lock className="w-8 h-8 text-rose-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-100 mb-2">Access Restricted</h3>
          <p className="text-sm text-slate-400 mb-4">
            Your role <span className="font-semibold" style={{ color: user?.badge_color }}>
              {user?.role?.toUpperCase()}
            </span> does not have permission to access this page.
          </p>
          <p className="text-xs text-slate-600">
            Contact your administrator to request access.
          </p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
