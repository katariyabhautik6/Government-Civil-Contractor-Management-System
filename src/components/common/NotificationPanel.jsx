import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Bell, CheckCheck, Info, X } from 'lucide-react'
import { canAccessRoute, getVisibleNotifications } from '../../app/permissions.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'
import { cn } from '../../utils/cn.js'
import { formatDateTimeIN } from '../../utils/formatters.js'

export default function NotificationPanel() {
  const { currentUser } = useAuth()
  const { notifications, markNotificationRead, markAllNotificationsRead } =
    useData()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const visibleNotifications = useMemo(
    () => getVisibleNotifications(notifications, currentUser),
    [notifications, currentUser]
  )

  const unreadCount = useMemo(
    () => visibleNotifications.filter((n) => !n.read).length,
    [visibleNotifications]
  )

  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const handleSelect = (item) => {
    markNotificationRead(item.id)
    setOpen(false)
    if (item.relatedRoute && canAccessRoute(currentUser?.role, item.relatedRoute)) {
      navigate(item.relatedRoute)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Open notifications panel (${unreadCount} unread)`}
        className={cn(
          'relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white h-10 w-10 text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer'
        )}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="animate-dropdown-in fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96 z-40 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Alerts &amp; Reminders
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {unreadCount} unread for your role
              </p>
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    markAllNotificationsRead(visibleNotifications.map((n) => n.id))
                  }
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10 cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 max-h-80 overflow-y-auto space-y-2">
            {visibleNotifications.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>No alerts assigned to your role right now.</span>
              </div>
            ) : (
              visibleNotifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={cn(
                    'w-full text-left flex items-start gap-2.5 rounded-xl border p-3 transition-colors cursor-pointer',
                    item.read
                      ? 'border-slate-100 bg-slate-50/50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/30 dark:text-slate-400'
                      : 'border-amber-200/80 bg-amber-50/40 text-slate-800 hover:bg-amber-50 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-slate-100'
                  )}
                >
                  <AlertTriangle
                    className={cn(
                      'h-4 w-4 shrink-0 mt-0.5',
                      item.severity === 'red'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-amber-600 dark:text-amber-400'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold truncate">
                        {item.title}
                      </p>
                      {!item.read && (
                        <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed">
                      {item.message}
                    </p>
                    <p className="mt-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                      Owner: <strong>{item.responsibleName}</strong>
                      {item.relatedRecord ? ` • ${item.relatedRecord}` : ''}
                      {item.dueDate ? ` • Due ${item.dueDate}` : ''}
                      {` • ${formatDateTimeIN(item.createdAt)}`}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
