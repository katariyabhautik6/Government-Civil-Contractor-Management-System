import { Link } from 'react-router-dom'
import {
  Calendar,
  ClipboardCheck,
  History,
  IndianRupee,
  MapPin,
  Pencil,
  User,
} from 'lucide-react'
import {
  formatCurrencyINR,
  formatDateShort,
  formatDateTimeIN,
} from '../../utils/formatters.js'
import StatusBadge from '../common/StatusBadge.jsx'
import FormModal from '../modals/FormModal.jsx'
import BidStageStepper from './BidStageStepper.jsx'

export default function TenderDetailModal({
  open,
  tender,
  linkedEmd,
  linkedChecklist,
  ownerName,
  isAdmin,
  onEdit,
  onStartChecklist,
  onClose,
}) {
  if (!tender) return null

  const outcomeTone =
    tender.outcome === 'Won'
      ? 'green'
      : tender.outcome === 'Lost'
        ? 'red'
        : 'orange'

  return (
    <FormModal
      open={open}
      title={tender.title}
      subtitle={`${tender.id} • ${tender.referenceNo}`}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {tender.outcome === 'Won' && isAdmin && !linkedChecklist && (
              <button
                type="button"
                onClick={() => onStartChecklist(tender.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 min-h-10 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>Start Post-Award Checklist</span>
              </button>
            )}

            {tender.outcome === 'Won' && isAdmin && linkedChecklist && (
              <Link
                to="/checklists"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 min-h-10 text-xs sm:text-sm font-semibold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-800"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>View Post-Award Checklist</span>
              </Link>
            )}

            {tender.outcome === 'Lost' && linkedEmd && (
              <Link
                to="/emd"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3.5 min-h-10 text-xs sm:text-sm font-semibold text-amber-800 border border-amber-200 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-800"
              >
                <IndianRupee className="h-4 w-4" />
                <span>Open EMD Recovery ({linkedEmd.status})</span>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                onClose()
                onEdit(tender)
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 min-h-10 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-blue-600 px-4 min-h-10 text-xs sm:text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge label={tender.outcome} tone={outcomeTone} />
          <StatusBadge label={tender.category} tone="blue" />
          <StatusBadge label={tender.office} tone="neutral" />
        </div>

        {/* Bid Stage Visual Progress */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
            Bid Stage Progress
          </p>
          <BidStageStepper stage={tender.bidStage} outcome={tender.outcome} />
        </div>

        {/* Key Financials & Metadata */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">Estimated Value</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              {formatCurrencyINR(tender.estimatedValue)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">EMD Amount</p>
            <p className="mt-1 text-sm font-bold text-amber-600 dark:text-amber-400">
              {formatCurrencyINR(tender.emdAmount)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Ref: {tender.emdRefNo || '—'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">Tender Expenses</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              {formatCurrencyINR(tender.expenses)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">Assigned Owner</p>
            <p className="mt-1 text-sm font-semibold flex items-center gap-1.5 text-slate-900 dark:text-slate-100">
              <User className="h-3.5 w-3.5 text-blue-600 shrink-0" />
              <span className="truncate">{ownerName}</span>
            </p>
          </div>
        </div>

        <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/40">
          <p>
            <strong>Department:</strong> {tender.department || '—'}
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>{tender.location || tender.office || '—'}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>
              Submitted: {formatDateShort(tender.submissionDate)} • Deadline:{' '}
              {formatDateShort(tender.deadlineDate)}
            </span>
          </p>
          <p>
            <strong>Created:</strong> {formatDateTimeIN(tender.createdAt)}
          </p>
          {tender.notes && (
            <p className="pt-1 border-t border-slate-200 dark:border-slate-700">
              <strong>Notes:</strong> {tender.notes}
            </p>
          )}
        </div>

        {/* History Timeline */}
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
            <History className="h-3.5 w-3.5" />
            <span>Tender History</span>
          </p>
          {(!tender.history || tender.history.length === 0) ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No stage changes logged yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {tender.history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {h.action}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatDateTimeIN(h.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                    {h.details}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    By {h.userName}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </FormModal>
  )
}
