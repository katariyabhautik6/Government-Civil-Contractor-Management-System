import { Building2, HardHat, Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { ROLES } from '../../app/permissions.js'
import { APP_ROUTES } from '../../app/routes.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import GlobalSearch from '../common/GlobalSearch.jsx'
import NotificationPanel from '../common/NotificationPanel.jsx'
import ThemeToggle from '../common/ThemeToggle.jsx'
import UserProfileMenu from '../common/UserProfileMenu.jsx'

function resolveRouteHeader(pathname, currentRole) {
  const exact = APP_ROUTES.find((r) => r.path === pathname)
  if (exact) {
    if (exact.path === '/tenders' && currentRole === ROLES.TENDER_PERSON) {
      return { label: 'My Tenders', shortLabel: 'My Tenders' }
    }
    return exact
  }
  if (pathname.startsWith('/tenders/')) {
    return { label: 'Tender Details', shortLabel: 'Tender Detail' }
  }
  if (pathname.startsWith('/sites/')) {
    return { label: 'Site Details', shortLabel: 'Site Detail' }
  }
  if (pathname.startsWith('/accounts/bills/')) {
    return { label: 'Bill Details', shortLabel: 'Bill Detail' }
  }
  return null
}

export default function Topbar({ onOpenMobileMenu }) {
  const { pathname } = useLocation()
  const { currentRole } = useAuth()
  const activeRoute = resolveRouteHeader(pathname, currentRole)

  return (
    <header className="sticky top-0 z-20 h-15 sm:h-16 flex items-center justify-between gap-2 sm:gap-3 border-b border-slate-200 bg-white/95 backdrop-blur-md px-2.5 sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
        {/* Mobile Drawer Trigger */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex md:hidden items-center justify-center rounded-xl border border-slate-200 bg-white h-9 w-9 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer shrink-0"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        {/* Mobile Brand */}
        <div className="flex items-center gap-2 md:hidden min-w-0">
          <div className="hidden min-[380px]:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <HardHat className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {activeRoute ? activeRoute.shortLabel : 'ContractorPro'}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              ContractorPro ERP
            </p>
          </div>
        </div>

        {/* Desktop Active Section Context */}
        <div className="hidden md:flex items-center gap-3 min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {activeRoute ? activeRoute.label : 'ContractorPro'}
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Building2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>Mumbai &amp; Gujarat</span>
          </span>
        </div>
      </div>

      {/* Right Action Bar */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <GlobalSearch />
        <ThemeToggle />
        <NotificationPanel />
        <UserProfileMenu />
      </div>
    </header>
  )
}
