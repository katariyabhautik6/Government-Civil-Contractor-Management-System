import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileSpreadsheet,
  IndianRupee,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { getVisibleEmd, getVisibleTenders, ROLES } from '../app/permissions.js'
import DashboardCard from '../components/cards/DashboardCard.jsx'
import VisualSplitBar from '../components/charts/VisualSplitBar.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StaffChip from '../components/common/StaffChip.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import FilterBar from '../components/forms/FilterBar.jsx'
import SearchBar from '../components/forms/SearchBar.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import ConfirmationModal from '../components/modals/ConfirmationModal.jsx'
import ResponsiveTable from '../components/tables/ResponsiveTable.jsx'
import BidStageStepper from '../components/tenders/BidStageStepper.jsx'
import TenderDetailModal from '../components/tenders/TenderDetailModal.jsx'
import TenderFormModal from '../components/tenders/TenderFormModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import { getTenderStats, getTotalEmdPending } from '../services/calculations.js'
import { BID_STAGES, TENDER_OUTCOMES } from '../services/tenderWorkflow.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
} from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

export default function Tenders() {
  const { currentUser, currentRole, hasCapability } = useAuth()
  const {
    users,
    tenders,
    emd,
    checklists,
    getUserNameById,
    createTender,
    updateTender,
    deleteTender,
    startChecklistForTender,
  } = useData()
  const navigate = useNavigate()

  const isAdmin = currentRole === ROLES.ADMIN
  const canCreate = hasCapability('createTenders')
  const canDelete = hasCapability('deleteTenders')

  const visibleTenders = useMemo(
    () => getVisibleTenders(tenders, currentUser),
    [tenders, currentUser]
  )
  const visibleEmd = useMemo(
    () => getVisibleEmd(emd, currentUser),
    [emd, currentUser]
  )

  const [search, setSearch] = useState('')
  const [quickFilter, setQuickFilter] = useState('ALL') // 'ALL' | 'New' | 'In Process' | 'Submitted' | 'Won' | 'Lost'
  const [outcomeFilter, setOutcomeFilter] = useState('ALL')
  const [stageFilter, setStageFilter] = useState('ALL')
  const [ownerFilter, setOwnerFilter] = useState('ALL')
  const [departmentFilter, setDepartmentFilter] = useState('ALL')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [officeFilter, setOfficeFilter] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingTender, setEditingTender] = useState(null)
  const [detailTenderId, setDetailTenderId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [banner, setBanner] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()

  useEffect(() => {
    if (searchParams.get('new') === '1' && canCreate) {
      setEditingTender(null)
      setFormOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('new')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, canCreate, setSearchParams])

  const tenderPersons = useMemo(
    () => users.filter((u) => u.role === ROLES.TENDER_PERSON && u.active !== false),
    [users]
  )

  const departments = useMemo(() => {
    const set = new Set()
    for (const t of visibleTenders) {
      if (t.department) set.add(t.department)
    }
    return Array.from(set).sort()
  }, [visibleTenders])

  const filteredTenders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return visibleTenders.filter((t) => {
      if (q) {
        const hay = `${t.id} ${t.title} ${t.referenceNo} ${t.department}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (quickFilter === 'New' && t.bidStage !== 'Not Started') return false
      if (quickFilter === 'Submitted' && t.bidStage !== 'Submitted') return false
      if (
        (quickFilter === 'In Process' || quickFilter === 'Won' || quickFilter === 'Lost') &&
        t.outcome !== quickFilter
      ) {
        return false
      }
      if (outcomeFilter !== 'ALL' && t.outcome !== outcomeFilter) return false
      if (stageFilter !== 'ALL' && t.bidStage !== stageFilter) return false
      if (ownerFilter !== 'ALL' && t.assignedTo !== ownerFilter) return false
      if (departmentFilter !== 'ALL' && t.department !== departmentFilter) return false
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false
      if (officeFilter !== 'ALL' && t.office !== officeFilter) return false
      if (dateFrom && t.submissionDate && t.submissionDate < dateFrom) return false
      if (dateTo && t.submissionDate && t.submissionDate > dateTo) return false
      return true
    })
  }, [
    visibleTenders,
    search,
    quickFilter,
    outcomeFilter,
    stageFilter,
    ownerFilter,
    departmentFilter,
    categoryFilter,
    officeFilter,
    dateFrom,
    dateTo,
  ])

  const stats = useMemo(() => getTenderStats(visibleTenders), [visibleTenders])
  const emdPending = useMemo(() => getTotalEmdPending(visibleEmd), [visibleEmd])

  const hasActiveFilters =
    search ||
    quickFilter !== 'ALL' ||
    outcomeFilter !== 'ALL' ||
    stageFilter !== 'ALL' ||
    ownerFilter !== 'ALL' ||
    departmentFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    officeFilter !== 'ALL' ||
    dateFrom ||
    dateTo

  const clearFilters = () => {
    setSearch('')
    setQuickFilter('ALL')
    setOutcomeFilter('ALL')
    setStageFilter('ALL')
    setOwnerFilter('ALL')
    setDepartmentFilter('ALL')
    setCategoryFilter('ALL')
    setOfficeFilter('ALL')
    setDateFrom('')
    setDateTo('')
  }

  const handleSaveTender = (payload) => {
    if (editingTender) {
      const res = updateTender(editingTender.id, payload, currentUser)
      setFormOpen(false)
      setEditingTender(null)
      if (res.emdCreated) {
        setBanner({
          tone: 'orange',
          text: `Tender updated to Lost. An EMD Recovery record was automatically created for ${formatCurrencyINR(payload.emdAmount)}.`,
        })
      } else if (payload.outcome === 'Won') {
        setBanner({
          tone: 'green',
          text: `Tender "${payload.title}" marked Won. You can now start its Post-Award Checklist.`,
        })
      } else {
        setBanner({
          tone: 'green',
          text: `Tender "${payload.title}" saved to localStorage.`,
        })
      }
    } else {
      const created = createTender(payload, currentUser)
      setFormOpen(false)
      setBanner({
        tone: 'green',
        text: `Created tender ${created?.referenceNo || payload.referenceNo} and assigned to ${getUserNameById(payload.assignedTo)}.`,
      })
    }
  }

  const handleStartChecklist = (tenderId) => {
    const res = startChecklistForTender(tenderId, currentUser)
    setDetailTenderId(null)
    if (res.created) {
      setBanner({
        tone: 'green',
        text: 'Post-Award Checklist created with 10 default items. Redirecting to Checklists.',
      })
    }
    navigate('/checklists')
  }

  const detailTender = useMemo(
    () => visibleTenders.find((t) => t.id === detailTenderId) || null,
    [visibleTenders, detailTenderId]
  )

  const getLinkedEmd = (tenderId) =>
    emd.find((e) => e.tenderId === tenderId) || null

  const getLinkedChecklist = (tenderId) =>
    checklists.find((c) => c.tenderId === tenderId) || null

  const columns = [
    {
      key: 'title',
      label: 'Tender / Reference',
      render: (row) => (
        <div className="min-w-48 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.id}
            </span>
            <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              {row.referenceNo}
            </span>
          </div>
          <p className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
            {row.title}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {row.department && (
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                {row.department}
              </span>
            )}
            <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              {row.category}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.office}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'bidStage',
      label: 'Bid Progress',
      render: (row) => (
        <div className="w-full max-w-[175px] md:w-40">
          <BidStageStepper stage={row.bidStage} outcome={row.outcome} compact />
        </div>
      ),
    },
    {
      key: 'outcome',
      label: 'Outcome',
      render: (row) => {
        const checklist = getLinkedChecklist(row.id)
        const emdRec = getLinkedEmd(row.id)
        return (
          <div className="space-y-1.5">
            <StatusBadge
              label={row.outcome}
              tone={
                row.outcome === 'Won'
                  ? 'green'
                  : row.outcome === 'Lost'
                    ? 'red'
                    : 'orange'
              }
              size="xs"
            />
            {row.outcome === 'Won' && isAdmin && !checklist && (
              <div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleStartChecklist(row.id)
                  }}
                  className="inline-flex items-center rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 cursor-pointer"
                >
                  + Start Checklist
                </button>
              </div>
            )}
            {row.outcome === 'Won' && checklist && isAdmin && (
              <div>
                <Link
                  to="/checklists"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center rounded-lg bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300"
                >
                  Checklist Active
                </Link>
              </div>
            )}
            {row.outcome === 'Lost' && emdRec && (
              <div>
                <Link
                  to="/emd"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300"
                >
                  EMD: {emdRec.status}
                </Link>
              </div>
            )}
          </div>
        )
      },
    },
    {
      key: 'emdAmount',
      label: 'Value / EMD',
      render: (row) => (
        <div className="space-y-1.5 text-xs whitespace-nowrap">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {formatCurrencyCompactINR(row.estimatedValue)}
          </p>
          <div className="flex flex-wrap items-center gap-1 text-[11px]">
            <span
              title={`EMD: ${formatCurrencyINR(row.emdAmount)}`}
              className="rounded-md bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
            >
              EMD {formatCurrencyCompactINR(row.emdAmount)}
            </span>
            <span
              title={`Expenses: ${formatCurrencyINR(row.expenses)}`}
              className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              Exp {formatCurrencyCompactINR(row.expenses)}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'assignedTo',
      label: 'Owner & Dates',
      render: (row) => {
        const ownerName = row.assignedTo
          ? getUserNameById(row.assignedTo)
          : 'Unassigned'
        return (
          <div className="space-y-1.5 text-xs whitespace-nowrap">
            <StaffChip
              name={ownerName}
              subtitle={`Upd: ${formatDateShort(row.updatedAt || row.createdAt)}`}
            />
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">
                Sub {formatDateShort(row.submissionDate)}
              </span>
              <span className="rounded-md bg-blue-50 px-1.5 py-0.5 font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                Due {formatDateShort(row.deadlineDate)}
              </span>
            </div>
          </div>
        )
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center justify-end md:justify-start gap-1.5 whitespace-nowrap">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/tenders/${row.id}`)
            }}
            aria-label={`View ${row.title}`}
            title="View Tender Details"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>View Details</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setEditingTender(row)
              setFormOpen(true)
            }}
            aria-label={`Edit ${row.title}`}
            title="Edit / Reassign tender"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          {isAdmin && row.assignedTo && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                updateTender(row.id, { assignedTo: '' }, currentUser)
                setBanner({
                  tone: 'orange',
                  text: `Unassigned tender "${row.title}".`,
                })
              }}
              aria-label={`Unassign ${row.title}`}
              title="Unassign Tender Person"
              className="inline-flex h-9 items-center rounded-lg border border-amber-200 bg-amber-50 px-2 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-300 cursor-pointer"
            >
              Unassign
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setDeleteTarget(row)
              }}
              aria-label={`Delete ${row.title}`}
              title="Delete tender"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-red-600 hover:bg-red-50 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ]

  const selectClass =
    'min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAdmin ? 'Tender Management' : 'My Tenders'}
        description={
          isAdmin
            ? 'Create, assign, and track all government tenders, bid stages, Won checklists, and Lost EMD recovery.'
            : 'View tenders assigned to you, update bid stages, EMD, expenses, and tender results.'
        }
        badge={
          <StatusBadge
            label={isAdmin ? 'All Tenders' : 'Assigned Only'}
            tone="blue"
            size="xs"
          />
        }
        actions={
          canCreate && (
            <button
              type="button"
              onClick={() => {
                setEditingTender(null)
                setFormOpen(true)
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-11 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add New Tender</span>
            </button>
          )
        }
      />

      {banner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
            banner.tone === 'orange'
              ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-200'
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
            className="text-xs underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Cards: Total, Won, Lost, In Process */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Total Tenders"
          value={stats.total}
          subtitle={`EMD Total: ${formatCurrencyCompactINR(stats.totalEmdAmount)}`}
          icon={FileSpreadsheet}
          tone="blue"
          footer={`Total Value: ${formatCurrencyCompactINR(stats.totalValue)}`}
        />
        <DashboardCard
          title="Won Tenders"
          value={stats.won}
          subtitle="Post-Award & Projects unlocked"
          icon={ClipboardCheck}
          tone="green"
          footer={`Expenses: ${formatCurrencyINR(stats.totalExpenses)}`}
        />
        <DashboardCard
          title="Lost Tenders"
          value={stats.lost}
          subtitle={`Pending EMD: ${formatCurrencyCompactINR(emdPending.totalAmount)}`}
          icon={IndianRupee}
          tone="red"
          footer={`${emdPending.count} pending recovery tasks`}
        />
        <DashboardCard
          title="In Process"
          value={stats.inProcess}
          subtitle={`${stats.upcomingDeadlines} due in next 14 days`}
          icon={CalendarClock}
          tone="orange"
          footer={`Showing: ${filteredTenders.length} tenders`}
        />
      </div>

      {/* Quick Status Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {['ALL', 'New', 'In Process', 'Submitted', 'Won', 'Lost'].map((tab) => {
          const active = quickFilter === tab
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setQuickFilter(tab)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {tab === 'ALL' ? 'All' : tab}
            </button>
          )
        })}
      </div>

      {/* Visual Tender Pipeline Split */}
      {stats.total > 0 && (
        <VisualSplitBar
          title="Tender Outcome Split"
          badge={`${Math.round((stats.won / stats.total) * 100)}% Win Rate`}
          segments={[
            { label: 'Won', value: stats.won, tone: 'green' },
            { label: 'In Process', value: stats.inProcess, tone: 'blue' },
            { label: 'Lost', value: stats.lost, tone: 'red' },
          ]}
        />
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by tender name, reference no., department, or ID..."
        />

        <FilterBar
          label="Filters"
          rightSlot={
            hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 min-h-9 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )
          }
        >
          <SelectBox
            aria-label="Filter by outcome"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Outcomes</option>
            {TENDER_OUTCOMES.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </SelectBox>

          <SelectBox
            aria-label="Filter by bid stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Bid Stages</option>
            {BID_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </SelectBox>

          {isAdmin && (
            <SelectBox
              aria-label="Filter by Tender Person"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className={selectClass}
            >
              <option value="ALL">All Owners</option>
              {tenderPersons.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </SelectBox>
          )}

          <SelectBox
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </SelectBox>

          <SelectBox
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Categories</option>
            <option value="Road">Road</option>
            <option value="Drainage">Drainage</option>
            <option value="Building">Building</option>
            <option value="Other">Other</option>
          </SelectBox>

          <SelectBox
            aria-label="Filter by region"
            value={officeFilter}
            onChange={(e) => setOfficeFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Regions</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Gujarat">Gujarat</option>
            <option value="Other">Other</option>
          </SelectBox>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>From</span>
            <input
              type="date"
              aria-label="Submission date from"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={selectClass}
            />
            <span>To</span>
            <input
              type="date"
              aria-label="Submission date to"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={selectClass}
            />
          </div>
        </FilterBar>
      </div>

      {/* Tender Register (Table on Desktop, Cards on Mobile) */}
      <ResponsiveTable
        columns={columns}
        data={filteredTenders}
        onRowClick={(row) => navigate(`/tenders/${row.id}`)}
        emptyState={
          <EmptyState
            icon={FileSpreadsheet}
            title="No Matching Tenders Found"
            description={
              hasActiveFilters
                ? 'Try clearing your search or filter criteria.'
                : 'No tenders are assigned or recorded yet.'
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-xl bg-blue-600 px-4 min-h-10 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  Clear Filters
                </button>
              ) : null
            }
          />
        }
      />

      {/* Create / Edit Modal */}
      <TenderFormModal
        open={formOpen}
        initialTender={editingTender}
        tenderPersons={users}
        isAdmin={isAdmin}
        onSave={handleSaveTender}
        onClose={() => {
          setFormOpen(false)
          setEditingTender(null)
        }}
      />

      {/* Detail Modal */}
      <TenderDetailModal
        open={Boolean(detailTender)}
        tender={detailTender}
        linkedEmd={detailTender ? getLinkedEmd(detailTender.id) : null}
        linkedChecklist={detailTender ? getLinkedChecklist(detailTender.id) : null}
        ownerName={detailTender ? getUserNameById(detailTender.assignedTo) : ''}
        isAdmin={isAdmin}
        onEdit={(t) => {
          setEditingTender(t)
          setFormOpen(true)
        }}
        onStartChecklist={handleStartChecklist}
        onClose={() => setDetailTenderId(null)}
      />

      {/* Delete Confirmation */}
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        tone="red"
        title="Delete Tender?"
        description={`Are you sure you want to delete "${deleteTarget?.title}" (${deleteTarget?.referenceNo})? This action will be logged and removed from localStorage.`}
        confirmLabel="Delete Tender"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (deleteTarget) {
            deleteTender(deleteTarget.id, currentUser)
            setBanner({
              tone: 'orange',
              text: `Deleted tender ${deleteTarget.referenceNo}.`,
            })
          }
          setDeleteTarget(null)
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
