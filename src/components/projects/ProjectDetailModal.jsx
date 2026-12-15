import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  Calendar,
  MapPin,
  Pencil,
  User,
} from 'lucide-react'
import {
  getMonthlyBillingTargetComparison,
  getMonthlyFinancialTarget,
  getMonthlyPhysicalHistory,
  getMonthlyPhysicalTargetStatus,
  getProjectBillingBreakdown,
} from '../../services/calculations.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
} from '../../utils/formatters.js'
import ProgressBar from '../charts/ProgressBar.jsx'
import StatusBadge from '../common/StatusBadge.jsx'
import FormModal from '../modals/FormModal.jsx'

export default function ProjectDetailModal({
  open,
  project,
  bills = [],
  payments = [],
  progressUpdates = [],
  delayAlert = null,
  managerName,
  canEdit = false,
  canOpenSite = false,
  onEdit,
  onClose,
}) {
  if (!project) return null

  const breakdown = getProjectBillingBreakdown(project, bills, payments)
  const monthlyFin = getMonthlyFinancialTarget(
    project.contractValue,
    project.durationMonths
  )
  const monthlyBilling = getMonthlyBillingTargetComparison(project, bills)
  const monthlyPhys = getMonthlyPhysicalTargetStatus(project, progressUpdates)
  const physHistory = getMonthlyPhysicalHistory(project, progressUpdates)

  const statusTone =
    project.status === 'Completed' || project.status === 'Closed'
      ? 'green'
      : project.status === 'Delayed'
        ? 'red'
        : project.status === 'On Hold' || project.status === 'Planning'
          ? 'orange'
          : 'blue'

  return (
    <FormModal
      open={open}
      title={project.name}
      subtitle={`${project.id} • WO: ${project.workOrderNo}`}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          {canOpenSite ? (
            <Link
              to={`/sites/${project.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 min-h-10 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Building2 className="h-4 w-4" />
              <span>Open Site Detail</span>
            </Link>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onEdit(project)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 min-h-10 text-xs sm:text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
            )}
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
          <StatusBadge label={project.status} tone={statusTone} />
          <StatusBadge label={project.category} tone="blue" />
          <StatusBadge label={project.office} tone="neutral" />
          {project.tenderRefNo && (
            <StatusBadge
              label={`Tender: ${project.tenderRefNo}`}
              tone="green"
              size="xs"
            />
          )}
        </div>

        {delayAlert && (
          <div className="rounded-xl border border-red-200 bg-red-50/80 p-3 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-200">
            <p className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Delayed / At-Risk Warning</span>
            </p>
            <ul className="mt-1 list-disc pl-5 space-y-0.5">
              {delayAlert.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Contract Baseline */}
        <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1.5 dark:bg-slate-800/50">
          <p>
            <strong>Department / Client:</strong> {project.department}
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>
              {project.address ? `${project.address}, ` : ''}
              {project.cityState}
            </span>
          </p>
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>
              {formatDateShort(project.startDate)} – {formatDateShort(project.endDate)} ({project.durationMonths} months)
            </span>
          </p>
          <p className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-blue-600 shrink-0" />
            <span>
              Site Manager: <strong>{managerName}</strong> • Last Update:{' '}
              {formatDateShort(project.lastUpdated)}
            </span>
          </p>
        </div>

        {/* Physical vs Financial vs Billing/Collection */}
        <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Physical vs Financial Progress &amp; Billing
          </p>
          <ProgressBar
            label="Physical Progress (Site Construction)"
            value={breakdown.physicalProgressPct}
            tone="blue"
          />
          <ProgressBar
            label="Financial Progress (Contract Value Billed %)"
            value={breakdown.financialProgressPct}
            tone="green"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Contract Value</p>
              <p className="font-bold">{formatCurrencyCompactINR(project.contractValue)}</p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Billed</p>
              <p className="font-bold text-blue-600 dark:text-blue-400">
                {formatCurrencyCompactINR(breakdown.billedAmount)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Collected</p>
              <p className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrencyCompactINR(breakdown.collectedAmount)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Outstanding</p>
              <p className="font-bold text-amber-600 dark:text-amber-400">
                {formatCurrencyCompactINR(breakdown.outstandingAmount)}
              </p>
            </div>
          </div>
        </div>

        {/* Monthly Targets */}
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Monthly Financial Target
            </p>
            {monthlyFin.available ? (
              <>
                <p className="text-base font-bold text-blue-600 dark:text-blue-400">
                  {formatCurrencyINR(monthlyFin.value)} / mo
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  This Month Billed: {formatCurrencyCompactINR(monthlyBilling.actualBilled)} ({monthlyBilling.achievedPct}%)
                </p>
                <p className="text-[11px] text-slate-400">
                  Formula: Contract Value ÷ Duration ({project.durationMonths} mo)
                </p>
              </>
            ) : (
              <p className="text-amber-600 dark:text-amber-400">
                Unavailable (Contract value or duration missing)
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Monthly Physical Target
              </p>
              <StatusBadge
                label={monthlyPhys.status}
                tone={
                  monthlyPhys.status === 'Achieved'
                    ? 'green'
                    : monthlyPhys.status === 'Behind Target'
                      ? 'red'
                      : 'neutral'
                }
                size="xs"
              />
            </div>
            {monthlyPhys.targetPct !== null ? (
              <>
                <p className="text-base font-bold">
                  {monthlyPhys.actualPct}% / {monthlyPhys.targetPct}%
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Variance: {monthlyPhys.difference >= 0 ? '+' : ''}
                  {monthlyPhys.difference}% ({physHistory.length} mo logged)
                </p>
              </>
            ) : (
              <p className="text-slate-500 dark:text-slate-400">
                Not Set by Admin
              </p>
            )}
          </div>
        </div>
      </div>
    </FormModal>
  )
}
