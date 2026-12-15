import { useEffect, useRef, useState } from 'react'
import { cn } from '../../utils/cn.js'

const BAR_COLORS = {
  blue: 'bg-gradient-to-r from-blue-600 to-indigo-500 dark:from-blue-500 dark:to-indigo-400',
  green: 'bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-500 dark:to-teal-400',
  orange: 'bg-gradient-to-r from-amber-500 to-orange-500 dark:from-amber-400 dark:to-orange-400',
  red: 'bg-gradient-to-r from-red-600 to-rose-500 dark:from-red-500 dark:to-rose-400',
}

export default function ProgressBar({
  value = 0,
  label,
  tone = 'blue',
  showValue = true,
  className = '',
}) {
  const safe = Math.min(100, Math.max(0, Number(value) || 0))
  const [fillWidth, setFillWidth] = useState(0)
  const barRef = useRef(null)

  useEffect(() => {
    const node = barRef.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setFillWidth(safe)
      return
    }

    let triggered = false
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !triggered) {
          triggered = true
          window.requestAnimationFrame(() => setFillWidth(safe))
          observer.disconnect()
        }
      },
      { threshold: 0.1 }
    )
    observer.observe(node)
    const fallback = window.setTimeout(() => setFillWidth(safe), 400)

    return () => {
      observer.disconnect()
      window.clearTimeout(fallback)
    }
  }, [safe])

  return (
    <div ref={barRef} className={cn('space-y-1.5', className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {label}
          </span>
          {showValue && (
            <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {Math.round(safe)}%
            </span>
          )}
        </div>
      )}

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/70 dark:bg-slate-800 dark:ring-slate-700/50">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
            BAR_COLORS[tone] || BAR_COLORS.blue
          )}
          style={{ width: `${fillWidth}%` }}
        />
      </div>
    </div>
  )
}
