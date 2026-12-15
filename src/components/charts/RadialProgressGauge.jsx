import { useEffect, useRef, useState } from 'react'
import { cn } from '../../utils/cn.js'

const RING_TONES = {
  blue: {
    stroke: 'stroke-blue-600 dark:stroke-blue-500',
    text: 'text-blue-600 dark:text-blue-400',
  },
  green: {
    stroke: 'stroke-emerald-600 dark:stroke-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
  orange: {
    stroke: 'stroke-amber-500 dark:stroke-amber-400',
    text: 'text-amber-600 dark:text-amber-400',
  },
  red: {
    stroke: 'stroke-red-600 dark:stroke-red-500',
    text: 'text-red-600 dark:text-red-400',
  },
}

export default function RadialProgressGauge({
  value = 0,
  label,
  sublabel,
  tone = 'blue',
  size = 112,
  strokeWidth = 10,
  className = '',
}) {
  const safeValue = Math.min(100, Math.max(0, Number(value) || 0))
  const [animatedValue, setAnimatedValue] = useState(0)
  const containerRef = useRef(null)

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setAnimatedValue(safeValue)
      return
    }

    let triggered = false
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !triggered) {
          triggered = true
          window.requestAnimationFrame(() => setAnimatedValue(safeValue))
          observer.disconnect()
        }
      },
      { threshold: 0.1 }
    )
    observer.observe(node)
    const fallback = window.setTimeout(() => setAnimatedValue(safeValue), 450)

    return () => {
      observer.disconnect()
      window.clearTimeout(fallback)
    }
  }, [safeValue])

  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (animatedValue / 100) * circumference
  const colors = RING_TONES[tone] || RING_TONES.blue

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex flex-col items-center text-center rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40',
        className
      )}
    >
      <div className="relative" style={{ width: size, height: size }}>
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
            className="stroke-slate-200 dark:stroke-slate-700/70"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={cn(
              'transition-[stroke-dashoffset] duration-900 ease-out',
              colors.stroke
            )}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn('text-xl font-bold tracking-tight', colors.text)}>
            {Math.round(safeValue)}%
          </span>
        </div>
      </div>

      {label && (
        <p className="mt-2.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
          {label}
        </p>
      )}
      {sublabel && (
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {sublabel}
        </p>
      )}
    </div>
  )
}
