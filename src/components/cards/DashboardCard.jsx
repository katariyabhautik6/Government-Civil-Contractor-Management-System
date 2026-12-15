import { cn } from '../../utils/cn.js'

const TONE_MAP = {
  blue: {
    topBar: 'bg-gradient-to-r from-blue-600 to-indigo-500 dark:from-blue-500 dark:to-indigo-400',
    iconBg: 'bg-blue-50 text-blue-600 ring-1 ring-blue-500/15 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-400/20',
    glow: 'bg-blue-500/10',
    accent: 'text-blue-600 dark:text-blue-400',
  },
  green: {
    topBar: 'bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-500 dark:to-teal-400',
    iconBg:
      'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/15 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-400/20',
    glow: 'bg-emerald-500/10',
    accent: 'text-emerald-600 dark:text-emerald-400',
  },
  orange: {
    topBar: 'bg-gradient-to-r from-amber-500 to-orange-500 dark:from-amber-400 dark:to-orange-400',
    iconBg:
      'bg-amber-50 text-amber-600 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-400/20',
    glow: 'bg-amber-500/10',
    accent: 'text-amber-600 dark:text-amber-400',
  },
  red: {
    topBar: 'bg-gradient-to-r from-red-600 to-rose-500 dark:from-red-500 dark:to-rose-400',
    iconBg: 'bg-red-50 text-red-600 ring-1 ring-red-500/15 dark:bg-red-500/15 dark:text-red-400 dark:ring-red-400/20',
    glow: 'bg-red-500/10',
    accent: 'text-red-600 dark:text-red-400',
  },
  slate: {
    topBar: 'bg-gradient-to-r from-slate-500 to-slate-400 dark:from-slate-600 dark:to-slate-500',
    iconBg: 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/10 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    glow: 'bg-slate-500/10',
    accent: 'text-slate-600 dark:text-slate-400',
  },
}

export default function DashboardCard({
  title,
  value = '—',
  subtitle,
  icon: Icon,
  tone = 'blue',
  footer,
  className = '',
}) {
  const styles = TONE_MAP[tone] || TONE_MAP.blue

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60 hover:border-slate-300 active:scale-[0.985] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:shadow-black/30 h-full flex flex-col justify-between',
        className
      )}
    >
      <div className={cn('absolute inset-x-0 top-0 h-1', styles.topBar)} />
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full blur-xl opacity-0 transition-opacity duration-300 group-hover:opacity-100',
          styles.glow
        )}
      />

      <div className="relative flex items-start justify-between gap-2 sm:gap-3 pt-0.5">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 truncate">
            {title}
          </p>
          <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
            {value}
          </p>
        </div>

        {Icon && (
          <div
            className={cn(
              'flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105',
              styles.iconBg
            )}
          >
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
        )}
      </div>

      {subtitle && (
        <p className={cn('mt-2 text-[11px] sm:text-xs font-medium leading-snug', styles.accent)}>
          {subtitle}
        </p>
      )}

      {footer && (
        <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-slate-100 text-[11px] sm:text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 truncate">
          {footer}
        </div>
      )}
    </div>
  )
}
