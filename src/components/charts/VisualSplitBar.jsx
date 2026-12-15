import { cn } from '../../utils/cn.js'

const COLOR_CLASSES = {
  blue: {
    bar: 'bg-blue-600 dark:bg-blue-500',
    dot: 'bg-blue-600 dark:bg-blue-400',
  },
  green: {
    bar: 'bg-emerald-600 dark:bg-emerald-500',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
  },
  orange: {
    bar: 'bg-amber-500 dark:bg-amber-400',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  red: {
    bar: 'bg-red-600 dark:bg-red-500',
    dot: 'bg-red-600 dark:bg-red-400',
  },
  slate: {
    bar: 'bg-slate-400 dark:bg-slate-600',
    dot: 'bg-slate-400 dark:bg-slate-500',
  },
}

/**
 * Compact visual ratio bar to explain status/money splits at a single glance
 * without text walls.
 */
export default function VisualSplitBar({
  title,
  badge,
  segments = [],
  className = '',
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, Number(s.value) || 0), 0)

  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
          {title}
        </span>
        {badge && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {badge}
          </span>
        )}
      </div>

      {/* Segmented Visual Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 flex gap-0.5">
        {total === 0 ? (
          <div className="h-full w-full bg-slate-200 dark:bg-slate-700" />
        ) : (
          segments.map((seg) => {
            const val = Math.max(0, Number(seg.value) || 0)
            if (val === 0) return null
            const pct = (val / total) * 100
            const style = COLOR_CLASSES[seg.tone] || COLOR_CLASSES.blue
            return (
              <div
                key={seg.label}
                style={{ width: `${pct}%` }}
                title={`${seg.label}: ${seg.displayValue ?? val}`}
                className={cn('h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full', style.bar)}
              />
            )
          })
        )}
      </div>

      {/* Compact Legend Chips */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
        {segments.map((seg) => {
          const style = COLOR_CLASSES[seg.tone] || COLOR_CLASSES.blue
          const val = Math.max(0, Number(seg.value) || 0)
          const pct = total > 0 ? Math.round((val / total) * 100) : 0
          return (
            <div key={seg.label} className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className={cn('h-2 w-2 rounded-full shrink-0', style.dot)} />
              <span className="font-medium">{seg.label}:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {seg.displayValue ?? val}
              </span>
              <span className="text-slate-400 dark:text-slate-500">({pct}%)</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
