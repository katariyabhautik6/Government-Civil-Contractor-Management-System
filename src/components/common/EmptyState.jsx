import { FolderOpen } from 'lucide-react'
import { cn } from '../../utils/cn.js'

export default function EmptyState({
  icon: Icon = FolderOpen,
  title,
  description,
  badge,
  action,
  className = '',
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 sm:px-8 sm:py-12 dark:border-slate-700 dark:bg-slate-900/70',
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
        <Icon className="h-6 w-6" />
      </div>

      {badge && <div className="mt-3">{badge}</div>}

      <h3 className="mt-3 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h3>

      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {description}
        </p>
      )}

      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
