import { useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { HardHat, LayoutGrid, LogOut, X } from 'lucide-react'
import { canAccessRoute, ROLES } from '../../app/permissions.js'
import { APP_ROUTES } from '../../app/routes.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import ThemeToggle from '../common/ThemeToggle.jsx'
import { cn } from '../../utils/cn.js'

export default function MobileNavigation({ drawerOpen, onOpenDrawer, onCloseDrawer }) {
  const { currentRole, currentUser, roleMeta, logout } = useAuth()
  const navigate = useNavigate()

  const allowedRoutes = APP_ROUTES.filter((route) =>
    canAccessRoute(currentRole, route.path)
  )
  const flaggedPrimary = allowedRoutes.filter((r) => r.mobilePrimary)
  const primaryTabs = [
    ...flaggedPrimary,
    ...allowedRoutes.filter((r) => !r.mobilePrimary),
  ].slice(0, 4)

  useEffect(() => {
    if (!drawerOpen) return
    const handleEsc = (e) => {
      if (e.key === 'Escape') onCloseDrawer?.()
    }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [drawerOpen, onCloseDrawer])

  const handleLogout = () => {
    onCloseDrawer?.()
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      {/* APK-Style Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-md safe-bottom dark:border-slate-800 dark:bg-slate-900/95"
      >
        <div
          className="grid items-center px-1 pt-1.5"
          style={{
            gridTemplateColumns: `repeat(${primaryTabs.length + 1}, minmax(0, 1fr))`,
          }}
        >
          {primaryTabs.map((item) => {
            const Icon = item.icon
            const shortText =
              item.path === '/tenders' && currentRole === ROLES.TENDER_PERSON
                ? 'My Tenders'
                : item.shortLabel
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 px-1 text-[11px] font-medium transition-all min-h-12',
                    isActive
                      ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-500/15 dark:text-blue-400'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="truncate max-w-full">{shortText}</span>
              </NavLink>
            )
          })}

          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open all modules menu"
            aria-expanded={drawerOpen}
            className={cn(
              'flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 px-1 text-[11px] font-medium transition-colors min-h-12 cursor-pointer',
              drawerOpen
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            )}
          >
            <LayoutGrid className="h-5 w-5 shrink-0" />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {/* Mobile Full Module Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-slate-950/60 backdrop-blur-xs flex"
          role="dialog"
          aria-modal="true"
          aria-label="All Modules Navigation"
          onClick={onCloseDrawer}
        >
          <div
            className="animate-drawer-in w-[86%] max-w-sm h-full flex flex-col bg-white dark:bg-slate-900 shadow-2xl border-r border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <HardHat className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {currentUser?.name || 'ContractorPro'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {roleMeta?.label} • {currentUser?.office}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Close navigation menu"
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Role-Filtered Scrollable Route List */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {allowedRoutes.map((item) => {
                const Icon = item.icon
                const label =
                  item.path === '/tenders' && currentRole === ROLES.TENDER_PERSON
                    ? 'My Tenders'
                    : item.label
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={onCloseDrawer}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3.5 min-h-11 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </NavLink>
                )
              })}
            </div>

            {/* Drawer Footer */}
            <div className="border-t border-slate-200 p-3 space-y-2 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ThemeToggle showLabel className="flex-1 justify-center" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 min-h-10 text-sm font-medium text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
