import { Check } from 'lucide-react'
import { BID_STAGES } from '../../services/tenderWorkflow.js'
import { cn } from '../../utils/cn.js'

export default function BidStageStepper({ stage = 'Not Started', outcome = 'In Process', compact = false }) {
  const activeIdx = Math.max(0, BID_STAGES.indexOf(stage))

  return (
    <div className={cn('w-full', compact ? 'space-y-1' : 'space-y-2')}>
      <div className="flex items-center gap-1">
        {BID_STAGES.map((step, idx) => {
          const isCompleted = idx < activeIdx || (idx === activeIdx && outcome === 'Won')
          const isCurrent = idx === activeIdx && outcome !== 'Won'
          const isLostAtCurrent = isCurrent && outcome === 'Lost'

          return (
            <div key={step} className="flex items-center flex-1 min-w-0">
              <div
                title={step}
                className={cn(
                  'flex items-center justify-center rounded-full text-[10px] font-bold shrink-0 transition-colors',
                  compact ? 'h-5 w-5' : 'h-6 w-6',
                  isCompleted
                    ? 'bg-emerald-600 text-white'
                    : isLostAtCurrent
                      ? 'bg-red-600 text-white'
                      : isCurrent
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                )}
              >
                {isCompleted ? <Check className="h-3 w-3" /> : idx + 1}
              </div>

              {idx < BID_STAGES.length - 1 && (
                <div
                  className={cn(
                    'h-1 flex-1 mx-1 rounded-full',
                    idx < activeIdx
                      ? 'bg-emerald-500 dark:bg-emerald-400'
                      : 'bg-slate-200 dark:bg-slate-700'
                  )}
                />
              )}
            </div>
          )
        })}
      </div>

      {!compact ? (
        <div className="grid grid-cols-4 gap-1 text-[10px] text-slate-500 dark:text-slate-400">
          {BID_STAGES.map((step, idx) => (
            <span
              key={step}
              className={cn(
                'truncate',
                idx === activeIdx && 'font-semibold text-slate-900 dark:text-slate-100',
                idx > 0 && idx < BID_STAGES.length - 1 && 'text-center',
                idx === BID_STAGES.length - 1 && 'text-right'
              )}
            >
              {step}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
          {stage}
        </p>
      )}
    </div>
  )
}
