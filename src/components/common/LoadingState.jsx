import { Loader2 } from 'lucide-react'
import { cn } from '../../utils/cn.js'

export default function LoadingState({
  label = 'Loading workspace...',
  rows = 3,
  className = '',
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900',
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600 dark:text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
        <span>{label}</span>
      </div>
      <div className="mt-4 space-y-3">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="h-4 rounded-lg bg-slate-100 animate-pulse dark:bg-slate-800"
            style={{ width: `${Math.max(45, 100 - index * 15)}%` }}
          />
        ))}
      </div>
    </div>
  )
}
