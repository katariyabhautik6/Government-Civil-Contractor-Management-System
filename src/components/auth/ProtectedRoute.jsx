import { Link, Navigate, useLocation } from 'react-router-dom'
import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { canAccessRoute, ROLE_META } from '../../app/permissions.js'
import StatusBadge from '../common/StatusBadge.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function ProtectedRoute({ children, requiredPath }) {
  const { isAuthenticated, currentRole } = useAuth()
  const location = useLocation()
  const pathToCheck = requiredPath || location.pathname

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (!canAccessRoute(currentRole, pathToCheck)) {
    const roleLabel = ROLE_META[currentRole]?.label || currentRole

    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs dark:border-red-900/50 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="mt-3 flex justify-center">
            <StatusBadge label="Access Restricted" tone="red" size="xs" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
            Module Not Permitted for {roleLabel}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your current role does not have permission to view{' '}
            <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
              {pathToCheck}
            </code>
            . Role access is enforced at both navigation and route level.
          </p>
          <div className="mt-5 flex justify-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-11 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Return to My Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return children
}
