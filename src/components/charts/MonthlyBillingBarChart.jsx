import { useState } from 'react'
import { cn } from '../../utils/cn.js'
import { formatCurrencyCompactINR } from '../../utils/formatters.js'

export default function MonthlyBillingBarChart({ data = [] }) {
  const [selectedKey, setSelectedKey] = useState(
    data.length ? data[data.length - 1].key : null
  )

  if (!data.length) {
    return (
      <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
        No monthly billing records available for this selection.
      </p>
    )
  }

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.billed || 0, d.collected || 0))
  )

  const activeItem =
    data.find((d) => d.key === selectedKey) || data[data.length - 1]
  const collectionPct =
    activeItem && activeItem.billed > 0
      ? Math.round((activeItem.collected / activeItem.billed) * 100)
      : 0

  return (
    <div className="space-y-4">
      {/* Interactive Selected Month Pill (works via hover on desktop & tap on mobile) */}
      {activeItem && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/60">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {activeItem.label}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium text-blue-600 dark:text-blue-400">
              Billed: {formatCurrencyCompactINR(activeItem.billed)}
            </span>
            <span className="font-medium text-emerald-600 dark:text-emerald-400">
              Collected: {formatCurrencyCompactINR(activeItem.collected)}
            </span>
            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
              {collectionPct}% ratio
            </span>
          </div>
        </div>
      )}

      {/* Animated Vertical Grouped Bars */}
      <div className="relative pt-2 overflow-x-auto">
        <div className="relative min-w-[260px]">
          {/* Subtle Y-axis reference lines */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-8 flex flex-col justify-between">
            {[1, 0.5, 0].map((ratio) => (
              <div
                key={ratio}
                className="flex items-center gap-2 border-b border-dashed border-slate-200/80 dark:border-slate-800"
              >
                <span className="pb-1 text-[10px] font-medium text-slate-400 dark:text-slate-500 w-11 sm:w-14 shrink-0">
                  {ratio === 0 ? '₹0' : formatCurrencyCompactINR(maxVal * ratio)}
                </span>
              </div>
            ))}
          </div>

          {/* Bars Grid */}
          <div className="relative z-10 flex items-end justify-around gap-1.5 sm:gap-3 pl-11 sm:pl-14 h-48 sm:h-52">
            {data.map((item, idx) => {
              const billedHeight = Math.max(
                6,
                Math.round(((item.billed || 0) / maxVal) * 100)
              )
              const collectedHeight = Math.max(
                6,
                Math.round(((item.collected || 0) / maxVal) * 100)
              )
              const isSelected = activeItem?.key === item.key

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedKey(item.key)}
                  onMouseEnter={() => setSelectedKey(item.key)}
                  className={cn(
                    'group flex-1 max-w-28 h-full flex flex-col justify-end items-center rounded-xl px-1 sm:px-1.5 pb-1 pt-2 transition-colors cursor-pointer focus:outline-none min-w-0',
                    isSelected
                      ? 'bg-blue-50/60 dark:bg-blue-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  )}
                >
                  <div className="w-full flex-1 flex items-end justify-center gap-1 sm:gap-2 pb-2">
                    <div
                      style={{
                        height: `${billedHeight}%`,
                        animationDelay: `${idx * 90}ms`,
                      }}
                      className="w-3.5 sm:w-6 rounded-t-lg bg-blue-600 dark:bg-blue-500 animate-bar-grow transition-opacity group-hover:opacity-90"
                      title={`Billed: ${formatCurrencyCompactINR(item.billed)}`}
                    />
                    <div
                      style={{
                        height: `${collectedHeight}%`,
                        animationDelay: `${idx * 90 + 80}ms`,
                      }}
                      className="w-3.5 sm:w-6 rounded-t-lg bg-emerald-500 dark:bg-emerald-400 animate-bar-grow transition-opacity group-hover:opacity-90"
                      title={`Collected: ${formatCurrencyCompactINR(item.collected)}`}
                    />
                  </div>
                  <span
                    className={cn(
                      'text-[10px] sm:text-[11px] font-medium truncate max-w-full',
                      isSelected
                        ? 'text-blue-700 dark:text-blue-300 font-semibold'
                        : 'text-slate-500 dark:text-slate-400'
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
            Bills Generated
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500 dark:bg-emerald-400" />
            Payments Collected
          </span>
        </div>
        <span>Tap or hover bar for details</span>
      </div>
    </div>
  )
}
