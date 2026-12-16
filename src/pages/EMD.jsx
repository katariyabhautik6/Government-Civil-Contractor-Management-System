import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Eye,
  IndianRupee,
  MessageSquarePlus,
  PlusCircle,
  RotateCcw,
} from 'lucide-react'
import { getVisibleEmd, ROLES } from '../app/permissions.js'
import DashboardCard from '../components/cards/DashboardCard.jsx'
import VisualSplitBar from '../components/charts/VisualSplitBar.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StaffChip from '../components/common/StaffChip.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import {
  EmdDetailModal,
  EmdFollowUpModal,
  EmdRefundModal,
} from '../components/emd/EmdModals.jsx'
import FilterBar from '../components/forms/FilterBar.jsx'
import SearchBar from '../components/forms/SearchBar.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import ResponsiveTable from '../components/tables/ResponsiveTable.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import {
  getEmdDashboardSummary,
  getEmdRemainingBalance,
  isEmdSettled,
} from '../services/calculations.js'
import { EMD_STATUSES } from '../services/tenderWorkflow.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
} from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

export default function EMD() {
  const { currentUser, currentRole } = useAuth()
  const {
    emd,
    users,
    getUserNameById,
    updateEmdRecord,
    recordEmdRefund,
  } = useData()

  const isAdmin = currentRole === ROLES.ADMIN
  const visibleEmd = useMemo(
    () => getVisibleEmd(emd, currentUser),
    [emd, currentUser]
  )

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [ownerFilter, setOwnerFilter] = useState('ALL')

  const [followUpTarget, setFollowUpTarget] = useState(null)
  const [refundTarget, setRefundTarget] = useState(null)
  const [detailTargetId, setDetailTargetId] = useState(null)
  const [banner, setBanner] = useState('')

  const summary = useMemo(() => getEmdDashboardSummary(visibleEmd), [visibleEmd])

  const tenderPersons = useMemo(
    () => users.filter((u) => u.role === ROLES.TENDER_PERSON || u.role === ROLES.ADMIN),
    [users]
  )

  const filteredEmd = useMemo(() => {
    const q = search.trim().toLowerCase()
    return visibleEmd.filter((rec) => {
      if (q) {
        const hay = `${rec.id} ${rec.tenderTitle} ${rec.tenderRefNo} ${rec.emdRefNo}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (statusFilter !== 'ALL' && rec.status !== statusFilter) return false
      if (ownerFilter !== 'ALL' && rec.assignedTo !== ownerFilter) return false
      return true
    })
  }, [visibleEmd, search, statusFilter, ownerFilter])

  const detailRecord = useMemo(
    () => visibleEmd.find((e) => e.id === detailTargetId) || null,
    [visibleEmd, detailTargetId]
  )

  const todayISO = new Date().toISOString().slice(0, 10)

  const columns = [
    {
      key: 'tenderTitle',
      label: 'Lost Tender & Refs',
      render: (row) => (
        <div className="min-w-48 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.id}
            </span>
            <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              {row.tenderRefNo}
            </span>
          </div>
          <p className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
            {row.tenderTitle}
          </p>
          <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
            EMD Ref: {row.emdRefNo}
          </span>
        </div>
      ),
    },
    {
      key: 'emdAmount',
      label: 'EMD / Balance',
      render: (row) => {
        const balance = getEmdRemainingBalance(row)
        const total = Number(row.emdAmount) || 0
        const pct = total > 0 ? Math.min(100, Math.round(((Number(row.refundedAmount) || 0) / total) * 100)) : 0
        return (
          <div className="space-y-1.5 text-xs whitespace-nowrap min-w-36">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {formatCurrencyCompactINR(row.emdAmount)}
              </span>
              <span className="text-[10px] font-semibold text-slate-500">{pct}% recd</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                Recv {formatCurrencyCompactINR(row.refundedAmount || 0)}
              </span>
              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                Bal {formatCurrencyCompactINR(balance)}
              </span>
            </div>
          </div>
        )
      },
    },
    {
      key: 'assignedTo',
      label: 'Responsible & Follow-Up',
      render: (row) => {
        const isOverdue =
          !isEmdSettled(row) && row.followUpDate && row.followUpDate < todayISO
        return (
          <div className="space-y-1.5 text-xs whitespace-nowrap">
            <StaffChip name={getUserNameById(row.assignedTo)} tone="orange" />
            <div>
              <span
                className={
                  isEmdSettled(row)
                    ? 'inline-flex rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : isOverdue
                      ? 'inline-flex rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700 dark:bg-red-500/15 dark:text-red-300'
                      : 'inline-flex rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }
              >
                {isEmdSettled(row)
                  ? `Recd: ${formatDateShort(row.refundReceivedDate)}`
                  : `Due: ${formatDateShort(row.followUpDate)}${isOverdue ? ' • Overdue' : ''}`}
              </span>
            </div>
          </div>
        )
      },
    },
    {
      key: 'status',
      label: 'Refund Status',
      render: (row) => (
        <StatusBadge
          label={row.status}
          tone={
            row.status === 'Received'
              ? 'green'
              : row.status === 'Partially Received'
                ? 'blue'
                : row.status === 'Follow-up Required'
                  ? 'red'
                  : 'orange'
          }
          size="xs"
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => {
        const settled = isEmdSettled(row)
        return (
          <div className="flex items-center justify-end md:justify-start gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setDetailTargetId(row.id)
              }}
              title="View refund history"
              aria-label={`View ${row.tenderTitle}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Eye className="h-4 w-4" />
            </button>
            {!settled && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setFollowUpTarget(row)
                  }}
                  title="Update follow-up"
                  aria-label={`Update follow-up for ${row.tenderTitle}`}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 cursor-pointer"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span>Follow-Up</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setRefundTarget(row)
                  }}
                  title="Record partial or full refund"
                  aria-label={`Record refund for ${row.tenderTitle}`}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Refund</span>
                </button>
              </>
            )}
          </div>
        )
      },
    },
  ]

  const selectClass =
    'min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

  return (
    <div className="space-y-6">
      <PageHeader
        title="EMD Recovery"
        description="Track Earnest Money Deposit refunds from Lost tenders with partial/full refund entries until full settlement."
        badge={
          <StatusBadge
            label={`${summary.pendingCount} Pending`}
            tone={summary.pendingCount > 0 ? 'orange' : 'green'}
            size="xs"
          />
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

      {/* EMD Dashboard Cards */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Pending EMD"
          value={formatCurrencyCompactINR(summary.pendingAmount)}
          subtitle={`${summary.pendingCount} recovery records pending`}
          icon={IndianRupee}
          tone="orange"
          footer={`Partial refunds active: ${summary.partialCount}`}
        />
        <DashboardCard
          title="Refund Received"
          value={formatCurrencyCompactINR(summary.receivedAmount)}
          subtitle={`${summary.receivedCount} fully settled`}
          icon={CheckCircle2}
          tone="green"
          footer={`Exact: ${formatCurrencyINR(summary.receivedAmount)}`}
        />
        <DashboardCard
          title="Follow-Ups Due"
          value={summary.followUpsDue}
          subtitle="Marked Follow-up Required / due today"
          icon={CalendarClock}
          tone="blue"
          footer={`Total records: ${summary.totalRecords}`}
        />
        <DashboardCard
          title="Overdue Refunds"
          value={summary.overdueCount}
          subtitle="Past scheduled follow-up date"
          icon={AlertTriangle}
          tone={summary.overdueCount > 0 ? 'red' : 'slate'}
          footer="Requires immediate department follow-up"
        />
      </div>

      {/* Visual EMD Recovery Progress */}
      {(summary.receivedAmount > 0 || summary.pendingAmount > 0) && (
        <VisualSplitBar
          title="EMD Refund Settlement Progress"
          badge={`${summary.totalRecords} Records`}
          segments={[
            {
              label: 'Recovered',
              value: summary.receivedAmount,
              displayValue: formatCurrencyCompactINR(summary.receivedAmount),
              tone: 'green',
            },
            {
              label: 'Pending Recovery',
              value: summary.pendingAmount,
              displayValue: formatCurrencyCompactINR(summary.pendingAmount),
              tone: 'orange',
            },
          ]}
        />
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by tender title, tender reference, EMD ref, or recovery ID..."
        />

        <FilterBar
          label="Filters"
          rightSlot={
            (search || statusFilter !== 'ALL' || ownerFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setStatusFilter('ALL')
                  setOwnerFilter('ALL')
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 min-h-9 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )
          }
        >
          <SelectBox
            aria-label="Filter by refund status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Statuses</option>
            {EMD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </SelectBox>

          {isAdmin && (
            <SelectBox
              aria-label="Filter by responsible person"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className={selectClass}
            >
              <option value="ALL">All Staff</option>
              {tenderPersons.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </SelectBox>
          )}
        </FilterBar>
      </div>

      <ResponsiveTable
        columns={columns}
        data={filteredEmd}
        onRowClick={(row) => setDetailTargetId(row.id)}
        emptyState={
          <EmptyState
            icon={IndianRupee}
            title="No EMD Recovery Records"
            description="Lost tenders with an EMD amount automatically create recovery tasks here."
          />
        }
      />

      <EmdFollowUpModal
        open={Boolean(followUpTarget)}
        record={followUpTarget}
        users={users}
        isAdmin={isAdmin}
        onSave={(emdId, patch) => {
          updateEmdRecord(emdId, patch, currentUser)
          setFollowUpTarget(null)
          setBanner('EMD follow-up status and notes saved.')
        }}
        onClose={() => setFollowUpTarget(null)}
      />

      <EmdRefundModal
        open={Boolean(refundTarget)}
        record={refundTarget}
        onRecordRefund={(emdId, entry) => {
          const res = recordEmdRefund(emdId, entry, currentUser)
          if (res.ok) {
            setBanner(
              `Recorded refund entry of ${formatCurrencyINR(entry.amount)} in localStorage.`
            )
          }
          return res
        }}
        onClose={() => setRefundTarget(null)}
      />

      <EmdDetailModal
        open={Boolean(detailRecord)}
        record={detailRecord}
        ownerName={detailRecord ? getUserNameById(detailRecord.assignedTo) : ''}
        onClose={() => setDetailTargetId(null)}
      />
    </div>
  )
}
