import { useState } from 'react'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { cn } from '../../utils/cn.js'

export default function FilterBar({
  label = 'Filters',
  children,
  rightSlot,
  defaultOpen,
  className = '',
}) {
  const [open, setOpen] = useState(() => {
    if (typeof defaultOpen === 'boolean') return defaultOpen
    if (typeof window !== 'undefined') return window.innerWidth >= 768
    return true
  })
  const hasActiveFilters = Boolean(rightSlot)

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xs transition-all dark:border-slate-800 dark:bg-slate-900/95',
        className
      )}
    >
      {/* Sleek Filter Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/70 dark:bg-slate-950/40">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className={cn(
            'inline-flex items-center gap-2 rounded-xl px-2.5 min-h-9 text-xs font-semibold transition-colors cursor-pointer',
            open
              ? 'text-slate-800 hover:bg-slate-200/60 dark:text-slate-100 dark:hover:bg-slate-800'
              : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-400 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200'
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="uppercase tracking-wider text-[11px]">{label}</span>
          {hasActiveFilters && (
            <span
              className="inline-flex h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400"
              title="Filters active"
            />
          )}
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 text-slate-400 transition-transform duration-200',
              open && 'rotate-180 text-blue-600 dark:text-blue-400'
            )}
          />
        </button>

        {rightSlot && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {rightSlot}
          </div>
        )}
      </div>

      {/* Uniform Responsive Filter Controls Grid */}
      {open && (
        <div className="border-t border-slate-100 p-3.5 dark:border-slate-800/80 animate-dropdown-in">
          <div className="filter-controls-grid">{children}</div>
        </div>
      )}
    </div>
  )
}
