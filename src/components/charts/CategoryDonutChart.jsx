import { useState } from 'react'
import { cn } from '../../utils/cn.js'

const COLOR_STROKE = {
  blue: 'stroke-blue-600 dark:stroke-blue-500',
  green: 'stroke-emerald-500 dark:stroke-emerald-400',
  orange: 'stroke-amber-500 dark:stroke-amber-400',
  red: 'stroke-red-500 dark:stroke-red-400',
  slate: 'stroke-slate-400 dark:stroke-slate-500',
}

const COLOR_DOT = {
  blue: 'bg-blue-600 dark:bg-blue-500',
  green: 'bg-emerald-500 dark:bg-emerald-400',
  orange: 'bg-amber-500 dark:bg-amber-400',
  red: 'bg-red-500 dark:bg-red-400',
  slate: 'bg-slate-400 dark:bg-slate-500',
}

export default function CategoryDonutChart({
  segments = [],
  centerLabel = 'Total',
  centerValue = '0',
  formatSegmentValue = (seg) => `${seg.value}`,
}) {
  const [activeId, setActiveId] = useState(null)

  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
  const size = 156
  const strokeWidth = 22
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius

  let cumulativeFraction = 0
  const activeSegment = segments.find((s) => s.id === activeId) || null

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      {/* SVG Donut Ring */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-slate-100 dark:stroke-slate-800"
          />

          {total > 0 &&
            segments.map((seg) => {
              const val = Number(seg.value) || 0
              if (val <= 0) return null
              const fraction = val / total
              const segLen = fraction * circumference
              const gap = segments.filter((s) => s.value > 0).length > 1 ? 3 : 0
              const dashArray = `${Math.max(0, segLen - gap)} ${circumference}`
              const dashOffset = -(cumulativeFraction * circumference)
              cumulativeFraction += fraction
              const isSelected = activeId === seg.id

              return (
                <circle
                  key={seg.id}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  strokeWidth={isSelected ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  onMouseEnter={() => setActiveId(seg.id)}
                  onClick={() =>
                    setActiveId((prev) => (prev === seg.id ? null : seg.id))
                  }
                  className={cn(
                    'transition-all duration-300 cursor-pointer',
                    COLOR_STROKE[seg.tone] || COLOR_STROKE.blue
                  )}
                />
              )
            })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-full">
            {activeSegment ? activeSegment.label : centerLabel}
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {activeSegment ? formatSegmentValue(activeSegment) : centerValue}
          </span>
        </div>
      </div>

      {/* Interactive Legend */}
      <div className="w-full flex-1 space-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round(((seg.value || 0) / total) * 100) : 0
          const isSelected = activeId === seg.id

          return (
            <button
              key={seg.id}
              type="button"
              onMouseEnter={() => setActiveId(seg.id)}
              onMouseLeave={() => setActiveId(null)}
              onClick={() =>
                setActiveId((prev) => (prev === seg.id ? null : seg.id))
              }
              className={cn(
                'w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                isSelected
                  ? 'border-blue-300 bg-blue-50/70 dark:border-blue-700 dark:bg-blue-500/10'
                  : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800'
              )}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className={cn(
                    'h-2.5 w-2.5 rounded-full shrink-0',
                    COLOR_DOT[seg.tone] || COLOR_DOT.blue
                  )}
                />
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {seg.label}
                </span>
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                {formatSegmentValue(seg)} ({pct}%)
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
