import { cn } from '../../utils/cn.js'

export default function ChartCard({
  title,
  subtitle,
  rightSlot,
  children,
  className = '',
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs transition-all duration-200 hover:border-slate-300/90 hover:shadow-md hover:shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:shadow-black/25',
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {rightSlot}
      </div>

      <div className="mt-4">{children}</div>
    </div>
  )
}
