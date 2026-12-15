import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import MobileNavigation from '../navigation/MobileNavigation.jsx'
import Sidebar from '../navigation/Sidebar.jsx'
import Topbar from './Topbar.jsx'

export default function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  return (
    <div className="min-h-dvh flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-x-clip">
        <Topbar onOpenMobileMenu={() => setMobileDrawerOpen(true)} />

        <main className="flex-1 px-3 py-4 pb-24 sm:p-6 md:pb-8">
          <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
            <Outlet />
          </div>
        </main>
      </div>

      <MobileNavigation
        drawerOpen={mobileDrawerOpen}
        onOpenDrawer={() => setMobileDrawerOpen(true)}
        onCloseDrawer={() => setMobileDrawerOpen(false)}
      />
    </div>
  )
}
