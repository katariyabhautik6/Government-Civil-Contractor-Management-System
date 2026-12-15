import { NavLink } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  HardHat,
  ShieldCheck,
} from 'lucide-react'
import { canAccessRoute, ROLES } from '../../app/permissions.js'
import { APP_ROUTES } from '../../app/routes.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { cn } from '../../utils/cn.js'

export default function Sidebar({ collapsed, onToggleCollapse }) {
  const { currentRole, roleMeta, currentUser } = useAuth()

  return (
    <aside
      className={cn(
        'hidden md:flex md:flex-col md:sticky md:top-0 md:h-dvh shrink-0 border-r border-slate-200 bg-white text-slate-900 transition-all duration-200 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100',
        collapsed ? 'md:w-20' : 'md:w-68'
      )}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between gap-2 px-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
            <HardHat className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
                ContractorPro
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Civil Contractor ERP
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Role-Filtered Navigation */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
        aria-label="Desktop Navigation"
      >
        {APP_ROUTES.filter((r) => canAccessRoute(currentRole, r.path)).map((item) => {
          const Icon = item.icon
          const displayLabel =
            item.path === '/tenders' && currentRole === ROLES.TENDER_PERSON
              ? 'My Tenders'
              : item.label
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              title={collapsed ? displayLabel : undefined}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  collapsed && 'justify-center px-2',
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{displayLabel}</span>}
            </NavLink>
          )
        })}
      </nav>

      {/* Active Role Info */}
      <div className="border-t border-slate-200 dark:border-slate-800 p-3">
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-xl bg-slate-100 px-3 py-2.5 text-xs text-slate-700 dark:bg-slate-800/70 dark:text-slate-300',
            collapsed && 'justify-center px-2'
          )}
        >
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-medium text-slate-900 dark:text-white truncate">
                {roleMeta?.label || 'Guest'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {currentUser?.office || 'Demo Session'}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
