import { cn } from '../../utils/cn.js'

/**
 * Renders a semantic table on md+ screens and structured non-overlapping cards on mobile,
 * ensuring primary titles, progress widgets, and action buttons never collide or overflow.
 */
export default function ResponsiveTable({
  columns = [],
  data = [],
  rowKey = 'id',
  emptyState = null,
  onRowClick,
  className = '',
}) {
  if (!data.length) {
    return emptyState
  }

  const primaryCol = columns[0] || null
  const actionCol = columns.find((c) => c.key === 'actions') || null
  const detailCols = columns.slice(1).filter((c) => c.key !== 'actions')

  return (
    <div className={cn('w-full', className)}>
      {/* Mobile Stacked Cards (Non-overlapping header, wrapped values, dedicated action footer) */}
      <div className="space-y-3 md:hidden">
        {data.map((row, idx) => {
          const key = row[rowKey] ?? idx
          return (
            <div
              key={key}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn(
                'overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-all hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700',
                onRowClick &&
                  'cursor-pointer hover:shadow-md active:scale-[0.985]'
              )}
            >
              {/* Primary Record Header */}
              {primaryCol && (
                <div className="mobile-card-value pb-3 mb-3 border-b border-slate-100 dark:border-slate-800 text-sm text-left break-words">
                  {primaryCol.render
                    ? primaryCol.render(row)
                    : row[primaryCol.key] ?? '—'}
                </div>
              )}

              {/* Detail Rows */}
              <dl className="space-y-2.5">
                {detailCols.map((col) => (
                  <div
                    key={col.key}
                    className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-xs sm:text-sm"
                  >
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 shrink-0 pt-0.5">
                      {col.label}
                    </dt>
                    <dd className="mobile-card-value min-w-0 max-w-full flex-1 text-right font-medium text-slate-900 dark:text-slate-100 break-words flex justify-end [&>*]:text-right">
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* Dedicated Action Footer */}
              {actionCol && (
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 shrink-0">
                    {actionCol.label}
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0 max-w-full">
                    {actionCol.render
                      ? actionCol.render(row)
                      : row[actionCol.key] ?? null}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Desktop / Tablet Elevated Card-Row Table */}
      <div className="hidden md:block overflow-x-auto pb-1">
        <table className="w-full border-separate border-spacing-y-2.5 text-left text-sm">
          <thead>
            <tr>
              {columns.map((col, colIdx) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap',
                    colIdx === 0 && 'pl-5',
                    colIdx === columns.length - 1 && 'pr-5',
                    col.headerClassName
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => {
              const key = row[rowKey] ?? idx
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'group transition-all duration-150',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {columns.map((col, colIdx) => (
                    <td
                      key={col.key}
                      className={cn(
                        'bg-white px-4 py-3.5 text-slate-800 align-middle border-y border-slate-200/90 transition-colors group-hover:bg-blue-50/35 group-hover:border-blue-300/80 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800 dark:group-hover:bg-slate-800/75 dark:group-hover:border-blue-700/60',
                        colIdx === 0 && 'rounded-l-2xl border-l pl-5',
                        colIdx === columns.length - 1 && 'rounded-r-2xl border-r pr-5 whitespace-nowrap',
                        col.cellClassName
                      )}
                    >
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
