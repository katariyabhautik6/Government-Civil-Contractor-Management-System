import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import DashboardCard from '../components/cards/DashboardCard.jsx'
import ProgressBar from '../components/charts/ProgressBar.jsx'
import RadialProgressGauge from '../components/charts/RadialProgressGauge.jsx'
import VisualSplitBar from '../components/charts/VisualSplitBar.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import FormModal from '../components/modals/FormModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import {
  getChecklistEvaluation,
  getPendingChecklistSummary,
} from '../services/calculations.js'
import { CHECKLIST_STATUSES } from '../services/tenderWorkflow.js'
import { cn } from '../utils/cn.js'
import { formatDateShort } from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

function ChecklistItemModal({
  open,
  initialItem,
  users = [],
  onSave,
  onClose,
}) {
  const [title, setTitle] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState('Pending')
  const [required, setRequired] = useState(true)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    if (initialItem) {
      setTitle(initialItem.title || '')
      setAssignedTo(initialItem.assignedTo || '')
      setDueDate(initialItem.dueDate || '')
      setStatus(initialItem.status || 'Pending')
      setRequired(initialItem.required !== false)
      setNotes(initialItem.notes || '')
    } else {
      setTitle('')
      setAssignedTo(users[0]?.id || '')
      setDueDate(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10))
      setStatus('Pending')
      setRequired(true)
      setNotes('')
    }
    setError('')
  }, [open, initialItem, users])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Checklist item name is required.')
      return
    }
    onSave({
      title: title.trim(),
      assignedTo,
      dueDate,
      status,
      required,
      notes,
    })
  }

  return (
    <FormModal
      open={open}
      title={initialItem ? 'Edit Checklist Item' : 'Add Checklist Item'}
      subtitle="Assign owner, due date, and whether this document is required for readiness"
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="checklist-item-form"
            className="min-h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            {initialItem ? 'Save Item' : 'Add Item'}
          </button>
        </div>
      }
    >
      <form id="checklist-item-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </p>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Document / Item Name *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Performance Bank Guarantee"
            className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Responsible Employee
            </label>
            <SelectBox
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.designation})
                </option>
              ))}
            </SelectBox>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Due Date (Optional)
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 items-center">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Status
            </label>
            <SelectBox
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {CHECKLIST_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectBox>
          </div>

          <label className="flex items-center gap-2.5 pt-5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <span>Required for GREEN / READY status</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Document reference, stamp duty, or follow-up notes"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}

export default function Checklists() {
  const { currentUser } = useAuth()
  const {
    tenders,
    checklists,
    users,
    getUserNameById,
    startChecklistForTender,
    addChecklistItem,
    updateChecklistItem,
    removeChecklistItem,
  } = useData()

  const [viewMode, setViewMode] = useState('checklists') // 'checklists' | 'byEmployee'
  const [itemStatusFilter, setItemStatusFilter] = useState('ALL')
  const [selectedChecklistId, setSelectedChecklistId] = useState(
    checklists[0]?.id || null
  )
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [banner, setBanner] = useState('')

  const activeChecklist = useMemo(
    () =>
      checklists.find((c) => c.id === selectedChecklistId) ||
      checklists[0] ||
      null,
    [checklists, selectedChecklistId]
  )

  const wonTendersWithoutChecklist = useMemo(() => {
    const existingIds = new Set(checklists.map((c) => c.tenderId))
    return tenders.filter(
      (t) => t.outcome === 'Won' && !existingIds.has(t.id)
    )
  }, [tenders, checklists])

  const overallSummary = useMemo(
    () => getPendingChecklistSummary(checklists),
    [checklists]
  )

  const activeEval = useMemo(
    () => (activeChecklist ? getChecklistEvaluation(activeChecklist) : null),
    [activeChecklist]
  )

  // Group all pending items by responsible employee
  const pendingByEmployee = useMemo(() => {
    const groups = new Map()
    const todayISO = new Date().toISOString().slice(0, 10)

    for (const chk of checklists) {
      for (const item of chk.items || []) {
        if (item.status === 'Completed') continue
        const empId = item.assignedTo || 'unassigned'
        const existing = groups.get(empId) || {
          employeeId: empId,
          employeeName: getUserNameById(item.assignedTo),
          items: [],
        }
        existing.items.push({
          ...item,
          checklistId: chk.id,
          projectTitle: chk.title,
          isOverdue: Boolean(item.dueDate && item.dueDate < todayISO),
        })
        groups.set(empId, existing)
      }
    }
    return Array.from(groups.values())
  }, [checklists, getUserNameById])

  const todayISO = new Date().toISOString().slice(0, 10)

  const handleStartChecklist = (tenderId) => {
    const res = startChecklistForTender(tenderId, currentUser)
    if (res.checklist) {
      setSelectedChecklistId(res.checklist.id)
      setViewMode('checklists')
      setBanner(
        `Started Post-Award Checklist for "${res.checklist.title}" with 10 default items.`
      )
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Post-Award Checklist"
        description="Configure ~10 post-award documents per Won tender, assign owners, and track GREEN / READY status."
        badge={
          <StatusBadge
            label={`${overallSummary.pendingItemsCount} Pending Items`}
            tone={overallSummary.pendingItemsCount > 0 ? 'orange' : 'green'}
            size="xs"
          />
        }
        actions={
          <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode('checklists')}
              className={cn(
                'rounded-lg px-3 min-h-9 text-xs font-semibold cursor-pointer',
                viewMode === 'checklists'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              )}
            >
              By Tender
            </button>
            <button
              type="button"
              onClick={() => setViewMode('byEmployee')}
              className={cn(
                'rounded-lg px-3 min-h-9 text-xs font-semibold cursor-pointer',
                viewMode === 'byEmployee'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              )}
            >
              Pending by Employee ({pendingByEmployee.length})
            </button>
          </div>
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

      {/* Summary Cards */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Total Checklist Items"
          value={overallSummary.totalItemsCount}
          subtitle={`Across ${checklists.length} Won tenders`}
          icon={ClipboardCheck}
          tone="blue"
        />
        <DashboardCard
          title="Completed Items"
          value={overallSummary.totalItemsCount - overallSummary.pendingItemsCount}
          subtitle="Verified & closed"
          icon={CheckCircle2}
          tone="green"
        />
        <DashboardCard
          title="Pending Items"
          value={overallSummary.pendingItemsCount}
          subtitle={`${overallSummary.incompleteChecklistsCount} checklists pending`}
          icon={Clock}
          tone="orange"
        />
        <DashboardCard
          title="Overdue Items"
          value={overallSummary.overdueItemsCount}
          subtitle="Past due date"
          icon={AlertTriangle}
          tone={overallSummary.overdueItemsCount > 0 ? 'red' : 'slate'}
        />
      </div>

      {/* Visual Completion Meter */}
      {overallSummary.totalItemsCount > 0 && (
        <VisualSplitBar
          title="Post-Award Readiness Breakdown"
          badge={`${Math.round(((overallSummary.totalItemsCount - overallSummary.pendingItemsCount) / overallSummary.totalItemsCount) * 100)}% Done`}
          segments={[
            {
              label: 'Completed',
              value: overallSummary.totalItemsCount - overallSummary.pendingItemsCount,
              tone: 'green',
            },
            {
              label: 'Pending / Active',
              value: Math.max(0, overallSummary.pendingItemsCount - overallSummary.overdueItemsCount),
              tone: 'orange',
            },
            {
              label: 'Overdue',
              value: overallSummary.overdueItemsCount,
              tone: 'red',
            },
          ]}
        />
      )}

      {/* Won Tenders Ready to Start Checklist */}
      {wonTendersWithoutChecklist.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-500/10">
          <p className="text-xs sm:text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            Won Tenders Awaiting Post-Award Checklist
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {wonTendersWithoutChecklist.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleStartChecklist(t.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 min-h-10 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Start Checklist: {t.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'byEmployee' ? (
        <div className="space-y-4">
          {pendingByEmployee.length === 0 ? (
            <EmptyState
              icon={Users}
              title="All Checklist Items Completed"
              description="No pending post-award checklist tasks remain for any employee."
            />
          ) : (
            pendingByEmployee.map((group) => (
              <div
                key={group.employeeId}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                    {group.employeeName}
                  </h3>
                  <StatusBadge
                    label={`${group.items.length} Pending`}
                    tone="orange"
                    size="xs"
                  />
                </div>

                <div className="mt-3 space-y-2">
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {item.title}
                          </span>
                          <StatusBadge
                            label={item.required !== false ? 'Required' : 'Optional'}
                            tone={item.required !== false ? 'blue' : 'neutral'}
                            size="xs"
                          />
                          {item.isOverdue && (
                            <StatusBadge label="Overdue" tone="red" size="xs" />
                          )}
                        </div>
                        <p className="mt-1 text-slate-500 dark:text-slate-400">
                          {item.projectTitle} • Due: {formatDateShort(item.dueDate)}
                        </p>
                      </div>

                      <SelectBox
                        value={item.status}
                        onChange={(e) =>
                          updateChecklistItem(
                            item.checklistId,
                            item.id,
                            { status: e.target.value },
                            currentUser
                          )
                        }
                        className="min-h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                      >
                        {CHECKLIST_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </SelectBox>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      ) : checklists.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No Post-Award Checklists Started"
          description="Mark a tender as Won in Tender Management to start its configurable post-award checklist."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          {/* Checklist Selector (Horizontal scroll on mobile, sidebar on desktop) */}
          <div className="lg:col-span-4 flex gap-2.5 overflow-x-auto pb-1.5 snap-x snap-mandatory lg:block lg:space-y-2.5 lg:overflow-visible lg:pb-0">
            {checklists.map((chk) => {
              const evalInfo = getChecklistEvaluation(chk)
              const selected = activeChecklist?.id === chk.id
              return (
                <button
                  key={chk.id}
                  type="button"
                  onClick={() => setSelectedChecklistId(chk.id)}
                  className={cn(
                    'w-[245px] max-w-[78vw] lg:w-full lg:max-w-none snap-start text-left rounded-2xl border p-3.5 transition-all cursor-pointer shrink-0',
                    selected
                      ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500 dark:bg-blue-500/10'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
                      {chk.title}
                    </p>
                    <StatusBadge
                      label={evalInfo.isReady ? 'READY' : 'PENDING'}
                      tone={evalInfo.isReady ? 'green' : 'red'}
                      size="xs"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {evalInfo.completed}/{evalInfo.total} done • {evalInfo.requiredCompleted}/{evalInfo.requiredTotal} req
                  </p>
                  <div className="mt-2">
                    <ProgressBar
                      value={
                        evalInfo.total > 0
                          ? (evalInfo.completed / evalInfo.total) * 100
                          : 0
                      }
                      showValue={false}
                      tone={evalInfo.isReady ? 'green' : 'orange'}
                    />
                  </div>
                </button>
              )
            })}
          </div>

          {/* Active Checklist Detail */}
          {activeChecklist && activeEval && (
            <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-4 min-w-0">
                  <RadialProgressGauge
                    value={
                      activeEval.total > 0
                        ? (activeEval.completed / activeEval.total) * 100
                        : 0
                    }
                    tone={activeEval.isReady ? 'green' : 'orange'}
                    size={76}
                    strokeWidth={8}
                    className="!p-0 !border-0 !bg-transparent shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        label={activeEval.overallStatus}
                        tone={activeEval.isReady ? 'green' : 'red'}
                        size="xs"
                      />
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {activeEval.requiredCompleted}/{activeEval.requiredTotal} Required Ready
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                      {activeChecklist.title}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null)
                    setModalOpen(true)
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 min-h-10 text-xs sm:text-sm font-semibold text-white hover:bg-blue-700 shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Item</span>
                </button>
              </div>

              {/* Quick Visual Filter Pills inside Active Checklist */}
              <div className="flex flex-wrap items-center gap-1.5">
                {['ALL', ...CHECKLIST_STATUSES].map((st) => {
                  const active = itemStatusFilter === st
                  const count =
                    st === 'ALL'
                      ? (activeChecklist.items || []).length
                      : (activeChecklist.items || []).filter((i) => i.status === st).length
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setItemStatusFilter(st)}
                      className={cn(
                        'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                        active
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      )}
                    >
                      {st === 'ALL' ? 'All' : st} ({count})
                    </button>
                  )
                })}
              </div>

              <div className="space-y-2">
                {(activeChecklist.items || [])
                  .filter((item) => itemStatusFilter === 'ALL' || item.status === itemStatusFilter)
                  .map((item, index) => {
                  const isRequired = item.required !== false
                  const isOverdue =
                    item.status !== 'Completed' &&
                    item.dueDate &&
                    item.dueDate < todayISO

                  const borderTone =
                    item.status === 'Completed'
                      ? 'border-l-emerald-500'
                      : isOverdue
                        ? 'border-l-red-500'
                        : item.status === 'In Progress'
                          ? 'border-l-blue-500'
                          : 'border-l-amber-500'

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'rounded-xl border border-l-4 border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40',
                        borderTone
                      )}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-mono text-slate-400">
                              #{index + 1}
                            </span>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {item.title}
                            </p>
                            {!isRequired && (
                              <StatusBadge label="Optional" tone="neutral" size="xs" />
                            )}
                            {isOverdue && (
                              <StatusBadge label="Overdue" tone="red" size="xs" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {getUserNameById(item.assignedTo)} • Due {formatDateShort(item.dueDate)}
                            {item.notes ? ` • ${item.notes}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0 pt-1 sm:pt-0">
                          <SelectBox
                            aria-label={`Status for ${item.title}`}
                            value={item.status}
                            onChange={(e) =>
                              updateChecklistItem(
                                activeChecklist.id,
                                item.id,
                                { status: e.target.value },
                                currentUser
                              )
                            }
                            className={cn(
                              'min-h-9 rounded-xl border px-2.5 text-xs font-semibold cursor-pointer',
                              item.status === 'Completed'
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : item.status === 'In Progress'
                                  ? 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-500/15 dark:text-blue-300'
                                  : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                            )}
                          >
                            {CHECKLIST_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </SelectBox>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(item)
                              setModalOpen(true)
                            }}
                            aria-label={`Edit ${item.title}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>

                          {!isRequired && (
                            <button
                              type="button"
                              onClick={() =>
                                removeChecklistItem(
                                  activeChecklist.id,
                                  item.id,
                                  currentUser
                                )
                              }
                              aria-label={`Remove optional item ${item.title}`}
                              title="Remove optional item"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-red-600 hover:bg-red-50 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <ChecklistItemModal
        open={modalOpen}
        initialItem={editingItem}
        users={users}
        onSave={(payload) => {
          if (!activeChecklist) return
          if (editingItem) {
            updateChecklistItem(
              activeChecklist.id,
              editingItem.id,
              payload,
              currentUser
            )
            setBanner(`Updated checklist item "${payload.title}".`)
          } else {
            addChecklistItem(activeChecklist.id, payload, currentUser)
            setBanner(`Added checklist item "${payload.title}".`)
          }
          setModalOpen(false)
          setEditingItem(null)
        }}
        onClose={() => {
          setModalOpen(false)
          setEditingItem(null)
        }}
      />
    </div>
  )
}
