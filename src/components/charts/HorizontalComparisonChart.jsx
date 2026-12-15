import { cn } from '../../utils/cn.js'

export default function HorizontalComparisonChart({
  items = [],
  primaryLabel = 'Physical %',
  secondaryLabel = 'Financial %',
  formatPrimary = (v) => `${Math.round(v)}%`,
  formatSecondary = (v) => `${Math.round(v)}%`,
  emptyText = 'No matching data for chart.',
}) {
  if (!items.length) {
    return (
      <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
        {emptyText}
      </p>
    )
  }

  const maxValue = Math.max(
    1,
    ...items.map((item) => Math.max(item.maxScale || 100, item.primary || 0, item.secondary || 0))
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
          {primaryLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500 dark:bg-emerald-400" />
          {secondaryLabel}
        </span>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const pPct = Math.min(100, Math.max(0, Math.round(((item.primary || 0) / maxValue) * 100)))
          const sPct = Math.min(100, Math.max(0, Math.round(((item.secondary || 0) / maxValue) * 100)))
          return (
            <div key={item.id} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200 min-w-0 break-words">
                  {item.label}
                </span>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {formatPrimary(item.primary)} vs {formatSecondary(item.secondary)}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-500'
                    )}
                    style={{ width: `${pPct}%` }}
                  />
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 dark:bg-emerald-400 transition-all duration-500"
                    style={{ width: `${sPct}%` }}
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
