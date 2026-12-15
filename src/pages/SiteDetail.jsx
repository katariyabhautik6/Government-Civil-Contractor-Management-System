import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  History,
  MapPin,
  ShieldAlert,
  TrendingUp,
  User,
} from 'lucide-react'
import { getVisibleProjects, ROLES } from '../app/permissions.js'
import ProgressBar from '../components/charts/ProgressBar.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import SiteProgressModal from '../components/sites/SiteProgressModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import {
  evaluateProjectDelays,
  getMonthlyBillingTargetComparison,
  getMonthlyFinancialTarget,
  getMonthlyPhysicalHistory,
  getMonthlyPhysicalTargetStatus,
  getProjectBillingBreakdown,
} from '../services/calculations.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
} from '../utils/formatters.js'

export default function SiteDetail() {
  const { projectId } = useParams()
  const { currentUser, currentRole } = useAuth()
  const {
    projects,
    bills,
    payments,
    progressUpdates,
    getUserNameById,
    submitProgressUpdate,
  } = useData()

  const isAdmin = currentRole === ROLES.ADMIN
  const visibleProjects = useMemo(
    () => getVisibleProjects(projects, currentUser),
    [projects, currentUser]
  )

  const projectExists = projects.some((p) => p.id === projectId)
  const site = visibleProjects.find((p) => p.id === projectId) || null

  const [progressModalOpen, setProgressModalOpen] = useState(false)
  const [banner, setBanner] = useState('')

  if (!projectExists) {
    return (
      <EmptyState
        title="Site / Project Not Found"
        description={`No project matches ID "${projectId}".`}
        action={
          <Link
            to="/sites"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-10 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Sites</span>
          </Link>
        }
      />
    )
  }

  if (!site) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs dark:border-red-900/50 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
            Site Access Restricted
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            This project is assigned to another Site Manager. You can view and
            update only your own assigned sites.
          </p>
          <div className="mt-5">
            <Link
              to="/sites"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-11 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Return to My Sites</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const siteHistory = progressUpdates
    .filter((u) => u.projectId === site.id)
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))

  const breakdown = getProjectBillingBreakdown(site, bills, payments)
  const monthlyFin = getMonthlyFinancialTarget(
    site.contractValue,
    site.durationMonths
  )
  const monthlyBilling = getMonthlyBillingTargetComparison(site, bills)
  const monthlyPhysStatus = getMonthlyPhysicalTargetStatus(site, progressUpdates)
  const monthlyPhysHistory = getMonthlyPhysicalHistory(site, progressUpdates)
  const delayAlerts = evaluateProjectDelays([site], progressUpdates, bills)
  const delayAlert = delayAlerts[0] || null

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/sites"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to {isAdmin ? 'All Sites' : 'My Sites'}</span>
        </Link>
      </div>

      <PageHeader
        title={site.name}
        description={`${site.id} • WO: ${site.workOrderNo} • ${site.department}`}
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              label={site.status}
              tone={
                site.status === 'Completed' || site.status === 'Closed'
                  ? 'green'
                  : site.status === 'Delayed'
                    ? 'red'
                    : 'blue'
              }
              size="xs"
            />
            <StatusBadge label={site.category} tone="neutral" size="xs" />
          </div>
        }
        actions={
          <button
            type="button"
            onClick={() => setProgressModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-11 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            <TrendingUp className="h-4 w-4" />
            <span>Submit Progress Update</span>
          </button>
        }
      />

      {banner && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner('')}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {delayAlert && (
        <div className="rounded-2xl border border-red-200 bg-red-50/80 p-4 text-xs sm:text-sm text-red-800 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-200">
          <p className="font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Delayed / At-Risk Alert</span>
          </p>
          <ul className="mt-1.5 list-disc pl-5 space-y-0.5 text-xs">
            {delayAlert.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Baseline Info */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Contract Value</p>
          <p className="mt-1 text-lg font-bold">{formatCurrencyCompactINR(site.contractValue)}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">{formatCurrencyINR(site.contractValue)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Timeline &amp; Duration</p>
          <p className="mt-1 text-sm font-semibold flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
            <span>{site.durationMonths} Months</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatDateShort(site.startDate)} – {formatDateShort(site.endDate)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Site Location</p>
          <p className="mt-1 text-sm font-semibold flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-blue-600 shrink-0" />
            <span>{site.cityState}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">{site.address || site.office}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Assigned Site Manager</p>
          <p className="mt-1 text-sm font-semibold flex items-center gap-1.5">
            <User className="h-4 w-4 text-blue-600 shrink-0" />
            <span>{getUserNameById(site.siteManagerId)}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Last Update: {formatDateShort(site.lastUpdated)}
          </p>
        </div>
      </div>

      {/* Physical vs Financial vs Billing/Collection */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-sm sm:text-base font-semibold">
              Physical vs Financial Progress
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Physical % (construction work) and Financial % (contract billed) are tracked separately from payments collected.
            </p>
          </div>

          <div className="space-y-3">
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
          </div>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/50">
              <p className="text-slate-500 dark:text-slate-400">Billed</p>
              <p className="mt-0.5 font-bold text-blue-600 dark:text-blue-400">
                {formatCurrencyCompactINR(breakdown.billedAmount)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/50">
              <p className="text-slate-500 dark:text-slate-400">Collected</p>
              <p className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrencyCompactINR(breakdown.collectedAmount)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/50">
              <p className="text-slate-500 dark:text-slate-400">Outstanding</p>
              <p className="mt-0.5 font-bold text-amber-600 dark:text-amber-400">
                {formatCurrencyCompactINR(breakdown.outstandingAmount)}
              </p>
            </div>
          </div>
        </section>

        {/* Monthly Financial & Physical Targets */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm sm:text-base font-semibold">
            Monthly Financial &amp; Physical Targets
          </h2>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-1.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Monthly Financial / Billing Target
            </p>
            {monthlyFin.available ? (
              <>
                <p className="text-base font-bold text-blue-600 dark:text-blue-400">
                  {formatCurrencyINR(monthlyFin.value)} / month
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  Current Month Billed:{' '}
                  <strong>{formatCurrencyCompactINR(monthlyBilling.actualBilled)}</strong>{' '}
                  ({monthlyBilling.achievedPct}% of monthly target) • Variance:{' '}
                  <strong
                    className={
                      monthlyBilling.variance >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }
                  >
                    {monthlyBilling.variance >= 0 ? '+' : ''}
                    {formatCurrencyCompactINR(monthlyBilling.variance)}
                  </strong>
                </p>
              </>
            ) : (
              <p className="text-amber-600 dark:text-amber-400">
                Unavailable (Contract value or duration is missing)
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Monthly Physical Target ({monthlyPhysStatus.monthKey})
              </p>
              <StatusBadge
                label={monthlyPhysStatus.status}
                tone={
                  monthlyPhysStatus.status === 'Achieved'
                    ? 'green'
                    : monthlyPhysStatus.status === 'Behind Target'
                      ? 'red'
                      : 'neutral'
                }
                size="xs"
              />
            </div>

            {monthlyPhysStatus.targetPct !== null ? (
              <p className="text-slate-600 dark:text-slate-300">
                Target: <strong>{monthlyPhysStatus.targetPct}%</strong> • Actual:{' '}
                <strong>{monthlyPhysStatus.actualPct}%</strong> • Difference:{' '}
                <strong>
                  {monthlyPhysStatus.difference >= 0 ? '+' : ''}
                  {monthlyPhysStatus.difference}%
                </strong>
              </p>
            ) : (
              <p className="text-slate-500 dark:text-slate-400">
                Not Set by Admin (Actual this month: {monthlyPhysStatus.actualPct}%)
              </p>
            )}

            {monthlyPhysHistory.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Monthly History
                </p>
                {monthlyPhysHistory.map((m) => (
                  <div
                    key={m.monthKey}
                    className="flex flex-wrap items-center justify-between gap-1 text-[11px]"
                  >
                    <span>{m.label}</span>
                    <span>
                      Actual {m.actualPct}%
                      {m.targetPct !== null ? ` / Target ${m.targetPct}%` : ''} • Overall{' '}
                      {m.overallPhysicalPct}% ({m.status})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Progress History Timeline */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm sm:text-base font-semibold">
              Progress History Timeline ({siteHistory.length})
            </h2>
          </div>
        </div>

        {siteHistory.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No progress updates submitted for this site yet.
          </p>
        ) : (
          <div className="space-y-3">
            {siteHistory.map((upd) => (
              <div
                key={upd.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      label={`Physical: ${upd.physicalProgress}%`}
                      tone="blue"
                      size="xs"
                    />
                    <StatusBadge
                      label={`Financial: ${upd.financialProgress}%`}
                      tone="green"
                      size="xs"
                    />
                    {upd.monthlyPhysicalActual !== null &&
                      upd.monthlyPhysicalActual !== undefined && (
                        <StatusBadge
                          label={`Month Phys: +${upd.monthlyPhysicalActual}%`}
                          tone="neutral"
                          size="xs"
                        />
                      )}
                  </div>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatDateShort(upd.date)} • By{' '}
                    <strong>{upd.updatedByName}</strong>
                  </span>
                </div>

                {upd.workCompleted && (
                  <p className="text-slate-700 dark:text-slate-200">
                    <strong>Completed:</strong> {upd.workCompleted}
                  </p>
                )}
                {upd.workPending && (
                  <p className="text-slate-600 dark:text-slate-300">
                    <strong>Pending:</strong> {upd.workPending}
                  </p>
                )}
                {upd.issues && (
                  <p className="text-red-700 dark:text-red-300">
                    <strong>Issues / Delays:</strong> {upd.issues}
                  </p>
                )}
                {upd.nextTarget && (
                  <p className="text-blue-700 dark:text-blue-300">
                    <strong>Next Target:</strong> {upd.nextTarget}
                  </p>
                )}
                {upd.notes && (
                  <p className="text-slate-500 dark:text-slate-400">
                    <strong>Notes:</strong> {upd.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <SiteProgressModal
        open={progressModalOpen}
        project={site}
        selectableProjects={[site]}
        currentUser={currentUser}
        onSubmitUpdate={(payload) => {
          submitProgressUpdate(payload, currentUser)
          setBanner(
            `Saved progress update (${payload.physicalProgress}% Physical, ${payload.financialProgress}% Financial).`
          )
        }}
        onClose={() => setProgressModalOpen(false)}
      />
    </div>
  )
}
