import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  FileCheck2,
  FolderCheck,
  IndianRupee,
  Lock,
} from 'lucide-react'
import { ROLES } from '../app/permissions.js'
import DashboardCard from '../components/cards/DashboardCard.jsx'
import VisualSplitBar from '../components/charts/VisualSplitBar.jsx'
import {
  CompletionCertModal,
  FinalBillModal,
} from '../components/closure/ClosureModals.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import FilterBar from '../components/forms/FilterBar.jsx'
import SearchBar from '../components/forms/SearchBar.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import ConfirmationModal from '../components/modals/ConfirmationModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import { evaluateProjectClosure } from '../services/operationsWorkflow.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
} from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

export default function Closure() {
  const { currentUser, currentRole } = useAuth()
  const {
    projects,
    closures,
    bills,
    users,
    getUserNameById,
    upsertClosure,
    closeProject,
  } = useData()

  const isAdmin = currentRole === ROLES.ADMIN

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [finalBillTarget, setFinalBillTarget] = useState(null)
  const [certTarget, setCertTarget] = useState(null)
  const [closeTarget, setCloseTarget] = useState(null)
  const [banner, setBanner] = useState(null)

  const closureRows = useMemo(() => {
    return projects.map((project) => {
      const closure = closures.find((c) => c.projectId === project.id) || null
      const evaluation = evaluateProjectClosure(project, closure, bills)
      return { project, closure, evaluation }
    })
  }, [projects, closures, bills])

  const summary = useMemo(() => {
    let closedCount = 0
    let readyCount = 0
    let pendingCount = 0
    let totalOutstanding = 0

    for (const row of closureRows) {
      totalOutstanding += row.evaluation.totalOutstanding
      if (row.evaluation.isClosed) closedCount += 1
      else if (row.evaluation.isEligibleToClose) readyCount += 1
      else pendingCount += 1
    }

    return {
      total: closureRows.length,
      closedCount,
      readyCount,
      pendingCount,
      totalOutstanding,
    }
  }, [closureRows])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return closureRows.filter(({ project, evaluation }) => {
      if (q) {
        const hay = `${project.id} ${project.name} ${project.workOrderNo}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (statusFilter !== 'ALL' && evaluation.statusLabel !== statusFilter) {
        return false
      }
      return true
    })
  }, [closureRows, search, statusFilter])

  const handleCloseProject = () => {
    if (!closeTarget) return
    const res = closeProject(closeTarget.id, currentUser)
    if (res.ok) {
      setBanner({
        tone: 'green',
        text: `Project "${closeTarget.name}" approved and marked Closed.`,
      })
    } else {
      setBanner({ tone: 'red', text: res.error })
    }
    setCloseTarget(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Project Closure"
        description="Track Final Bills, Completion Certificates, and outstanding payments. Projects remain pending until every closure condition is met."
        badge={
          <StatusBadge
            label={`${summary.pendingCount} Closure Pending`}
            tone={summary.pendingCount > 0 ? 'orange' : 'green'}
            size="xs"
          />
        }
      />

      {banner && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
            banner.tone === 'red'
              ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-200'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Closed Projects"
          value={summary.closedCount}
          subtitle={`Out of ${summary.total} projects`}
          icon={Lock}
          tone="green"
        />
        <DashboardCard
          title="Ready for Closure"
          value={summary.readyCount}
          subtitle="All conditions met — await Admin approval"
          icon={FolderCheck}
          tone="blue"
        />
        <DashboardCard
          title="Closure Pending"
          value={summary.pendingCount}
          subtitle="Final bill, cert, or balance incomplete"
          icon={Clock}
          tone="orange"
        />
        <DashboardCard
          title="Total Outstanding"
          value={formatCurrencyCompactINR(summary.totalOutstanding)}
          subtitle="Must be ₹0 before closing"
          icon={IndianRupee}
          tone={summary.totalOutstanding > 0 ? 'red' : 'green'}
        />
      </div>

      {/* Visual Closure Progress Split */}
      {summary.total > 0 && (
        <VisualSplitBar
          title="Project Handover & Closure Progress"
          badge={`${summary.closedCount}/${summary.total} Closed`}
          segments={[
            { label: 'Closed', value: summary.closedCount, tone: 'green' },
            { label: 'Ready', value: summary.readyCount, tone: 'blue' },
            { label: 'Pending', value: summary.pendingCount, tone: 'orange' },
          ]}
        />
      )}

      {/* Search & Filter */}
      <div className="space-y-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search project by name, ID, or work order..."
        />
        <FilterBar label="Closure Status">
          <SelectBox
            aria-label="Filter by closure status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="ALL">All Projects</option>
            <option value="Closure Pending">Closure Pending</option>
            <option value="Ready for Closure">Ready for Closure</option>
            <option value="Closed">Closed</option>
          </SelectBox>
        </FilterBar>
      </div>

      {filteredRows.length === 0 ? (
        <EmptyState
          icon={FolderCheck}
          title="No Projects Match"
          description="Adjust your search or closure filter."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredRows.map(({ project, closure, evaluation }) => {
            const respUser = closure?.responsibleUserId || project.siteManagerId
            return (
              <div
                key={project.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {project.id} • {project.workOrderNo}
                    </p>
                    <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {project.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Responsible: <strong>{getUserNameById(respUser)}</strong> •
                      Project Status: {project.status}
                    </p>
                  </div>

                  <StatusBadge
                    label={evaluation.statusLabel}
                    tone={
                      evaluation.isClosed
                        ? 'green'
                        : evaluation.isEligibleToClose
                          ? 'blue'
                          : 'orange'
                    }
                    size="xs"
                  />
                </div>

                {/* Visual 3-Step Closure Progress Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-semibold">
                  <div
                    className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 border ${
                      closure?.finalBillStatus === 'Received'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-300'
                        : 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-300'
                    }`}
                  >
                    {closure?.finalBillStatus === 'Received' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">1. {closure?.finalBillStatus || 'Not Submitted'}</span>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 border ${
                      closure?.completionCertStatus === 'Received'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-300'
                        : 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-300'
                    }`}
                  >
                    {closure?.completionCertStatus === 'Received' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">2. Cert: {closure?.completionCertStatus || 'Pending'}</span>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 border ${
                      evaluation.totalOutstanding === 0
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-300'
                        : 'border-red-200 bg-red-50/70 text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300'
                    }`}
                  >
                    {evaluation.totalOutstanding === 0 ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      3. {evaluation.totalOutstanding === 0 ? '₹0 Due' : formatCurrencyCompactINR(evaluation.totalOutstanding)}
                    </span>
                  </div>
                </div>

                {/* Compact Details Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50/80 px-3 py-2 text-[11px] text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                  <span>
                    Final Bill: <strong>{closure?.finalBillAmount ? formatCurrencyINR(closure.finalBillAmount) : 'N/A'}</strong>
                  </span>
                  <span>
                    Cert Ref: <strong>{closure?.completionCertRef || 'Pending'}</strong>
                  </span>
                </div>

                {/* Compact Pending Chips instead of long bullets */}
                {!evaluation.isClosed && evaluation.missingReasons.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {evaluation.missingReasons.map((r, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-300"
                      >
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span>{r}</span>
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                {!evaluation.isClosed && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setFinalBillTarget({ project, closure })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 min-h-10 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <FileCheck2 className="h-3.5 w-3.5 text-blue-600" />
                      <span>Final Bill</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setCertTarget({ project, closure })}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 min-h-10 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <Award className="h-3.5 w-3.5 text-amber-500" />
                        <span>Certificate</span>
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        disabled={!evaluation.isEligibleToClose}
                        onClick={() => setCloseTarget(project)}
                        title={
                          evaluation.isEligibleToClose
                            ? 'Approve and mark Closed'
                            : 'Complete all required closure conditions first'
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 min-h-10 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Mark Closed</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <FinalBillModal
        open={Boolean(finalBillTarget)}
        project={finalBillTarget?.project}
        closure={finalBillTarget?.closure}
        users={users}
        onSave={(projectId, patch) => {
          upsertClosure(projectId, patch, currentUser)
          setBanner({ tone: 'green', text: 'Updated Final Bill closure tracking.' })
        }}
        onClose={() => setFinalBillTarget(null)}
      />

      <CompletionCertModal
        open={Boolean(certTarget)}
        project={certTarget?.project}
        closure={certTarget?.closure}
        onSave={(projectId, patch) => {
          upsertClosure(projectId, patch, currentUser)
          setBanner({ tone: 'green', text: 'Updated Completion Certificate status.' })
        }}
        onClose={() => setCertTarget(null)}
      />

      <ConfirmationModal
        open={Boolean(closeTarget)}
        tone="blue"
        title="Approve & Close Project?"
        description={`All final bill, completion certificate, and payment conditions are satisfied for "${closeTarget?.name}". Approving will mark this project Closed while preserving all history.`}
        confirmLabel="Approve & Close"
        cancelLabel="Cancel"
        onConfirm={handleCloseProject}
        onClose={() => setCloseTarget(null)}
      />
    </div>
  )
}
