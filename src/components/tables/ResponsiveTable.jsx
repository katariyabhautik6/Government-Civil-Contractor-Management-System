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

      {/* Desktop / Tablet Table */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/50">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      'px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300',
                      col.headerClassName
                    )}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.map((row, idx) => {
                const key = row[rowKey] ?? idx
                return (
                  <tr
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-4 py-3.5 text-slate-800 dark:text-slate-200',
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
    </div>
  )
}
