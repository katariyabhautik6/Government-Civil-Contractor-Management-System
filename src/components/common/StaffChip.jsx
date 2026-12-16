import { cn } from '../../utils/cn.js'

function getInitials(name) {
  const clean = String(name || '').trim()
  if (!clean || clean.toLowerCase().includes('unassigned')) return '?'
  const parts = clean.split(/\s+/)
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

export default function StaffChip({
  name = 'Unassigned',
  subtitle = '',
  tone = 'blue',
  className = '',
}) {
  const unassigned =
    !name || String(name).toLowerCase().includes('unassigned')

  const toneClasses = unassigned
    ? 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
    : tone === 'green'
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
      : tone === 'orange'
        ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
        : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'

  return (
    <div className={cn('inline-flex items-center gap-2 min-w-0 max-w-full', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
          toneClasses
        )}
      >
        {getInitials(name)}
      </span>
      <div className="min-w-0">
        <p
          className={cn(
            'text-xs font-semibold truncate',
            unassigned
              ? 'text-slate-400 dark:text-slate-500 italic'
              : 'text-slate-900 dark:text-slate-100'
          )}
        >
          {name || 'Unassigned'}
        </p>
        {subtitle && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  )
}
