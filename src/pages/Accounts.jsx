import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FolderCheck,
  IndianRupee,
  Pencil,
  Plus,
  PlusCircle,
  Receipt,
  RotateCcw,
} from 'lucide-react'
import {
  BillFormModal,
  PaymentEntryModal,
} from '../components/accounts/AccountModals.jsx'
import DashboardCard from '../components/cards/DashboardCard.jsx'
import VisualSplitBar from '../components/charts/VisualSplitBar.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import FilterBar from '../components/forms/FilterBar.jsx'
import SearchBar from '../components/forms/SearchBar.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import ResponsiveTable from '../components/tables/ResponsiveTable.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import {
  getBillingSummary,
  getProjectWiseFinancialSummary,
  sanitizeMoney,
} from '../services/calculations.js'
import { cn } from '../utils/cn.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
} from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

export default function Accounts() {
  const { currentUser } = useAuth()
  const {
    bills,
    payments,
    projects,
    closures,
    createBill,
    updateBill,
    recordBillPayment,
  } = useData()

  const [activeTab, setActiveTab] = useState('bills') // 'bills' | 'projects'
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [billModalOpen, setBillModalOpen] = useState(false)
  const [editingBill, setEditingBill] = useState(null)
  const [paymentBill, setPaymentBill] = useState(null)
  const [banner, setBanner] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingBill(null)
      setBillModalOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('new')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const summary = useMemo(
    () => getBillingSummary(bills, payments),
    [bills, payments]
  )

  const projectSummaries = useMemo(
    () => getProjectWiseFinancialSummary(projects, bills, payments, closures),
    [projects, bills, payments, closures]
  )

  const getProjectName = (projectId) =>
    projects.find((p) => p.id === projectId)?.name || projectId

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bills.filter((b) => {
      if (q) {
        const pName = getProjectName(b.projectId)
        const hay = `${b.id} ${b.billNo} ${b.description || ''} ${pName}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (projectFilter !== 'ALL' && b.projectId !== projectFilter) return false
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false
      if (dateFrom && b.billDate && b.billDate < dateFrom) return false
      if (dateTo && b.billDate && b.billDate > dateTo) return false
      return true
    })
  }, [bills, search, projectFilter, statusFilter, dateFrom, dateTo, projects])

  const hasFilters =
    search || projectFilter !== 'ALL' || statusFilter !== 'ALL' || dateFrom || dateTo

  const clearFilters = () => {
    setSearch('')
    setProjectFilter('ALL')
    setStatusFilter('ALL')
    setDateFrom('')
    setDateTo('')
  }

  const billColumns = [
    {
      key: 'billNo',
      label: 'Bill No. & Project',
      render: (row) => (
        <div className="min-w-48 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.id}
            </span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {formatDateShort(row.billDate)}
            </span>
            {row.isFinalBill && (
              <StatusBadge label="Final Bill" tone="orange" size="xs" />
            )}
          </div>
          <Link
            to={`/accounts/bills/${row.id}`}
            className="block text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
          >
            {row.billNo}
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {getProjectName(row.projectId)}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Bill Amount',
      render: (row) => (
        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
          {formatCurrencyINR(row.amount)}
        </span>
      ),
    },
    {
      key: 'balance',
      label: 'Received / Balance',
      render: (row) => {
        const amt = sanitizeMoney(row.amount)
        const recd = sanitizeMoney(row.receivedAmount)
        const balance = Math.max(0, amt - recd)
        const pct = amt > 0 ? Math.min(100, Math.round((recd / amt) * 100)) : 0
        return (
          <div className="space-y-1.5 text-xs whitespace-nowrap min-w-36">
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                Recv {formatCurrencyCompactINR(recd)}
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
      key: 'status',
      label: 'Status',
      render: (row) => (
        <StatusBadge
          label={row.status}
          tone={
            row.status === 'Received'
              ? 'green'
              : row.status === 'Partial'
                ? 'orange'
                : 'red'
          }
          size="xs"
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => {
        const balance = Math.max(
          0,
          sanitizeMoney(row.amount) - sanitizeMoney(row.receivedAmount)
        )
        return (
          <div className="flex items-center justify-end md:justify-start gap-1.5">
            <Link
              to={`/accounts/bills/${row.id}`}
              onClick={(e) => e.stopPropagation()}
              title="View bill & payment history"
              aria-label={`View ${row.billNo}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Eye className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setEditingBill(row)
                setBillModalOpen(true)
              }}
              title="Edit bill"
              aria-label={`Edit ${row.billNo}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 cursor-pointer"
            >
              <Pencil className="h-4 w-4" />
            </button>
            {balance > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setPaymentBill(row)
                }}
                title="Record payment"
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Pay</span>
              </button>
            )}
          </div>
        )
      },
    },
  ]

  const projectSummaryColumns = [
    {
      key: 'project',
      label: 'Project & Progress',
      render: (row) => (
        <div className="min-w-48 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.project.id}
            </span>
            <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              {row.project.workOrderNo}
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {row.project.name}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              Fin {row.financialProgressPct}%
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Phys {row.physicalProgressPct}%
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'contractValue',
      label: 'Contract / Unbilled',
      render: (row) => (
        <div className="space-y-1 text-xs whitespace-nowrap">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {formatCurrencyCompactINR(row.contractValue)}
          </p>
          <span className="inline-flex rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Unbilled {formatCurrencyCompactINR(row.remainingContractValue)}
          </span>
        </div>
      ),
    },
    {
      key: 'billedAmount',
      label: 'Billed / Collected',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] whitespace-nowrap">
          <span className="rounded-md bg-blue-50 px-2 py-1 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
            Billed ({row.billCount}): {formatCurrencyCompactINR(row.billedAmount)}
          </span>
          <span className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            Recv: {formatCurrencyCompactINR(row.collectedAmount)}
          </span>
        </div>
      ),
    },
    {
      key: 'outstandingAmount',
      label: 'Outstanding',
      render: (row) => (
        <span
          className={
            row.outstandingAmount > 0
              ? 'font-bold text-red-600 dark:text-red-400'
              : 'font-semibold text-emerald-600 dark:text-emerald-400'
          }
        >
          {formatCurrencyCompactINR(row.outstandingAmount)}
        </span>
      ),
    },
    {
      key: 'finalBillStatus',
      label: 'Final Bill',
      render: (row) => (
        <StatusBadge
          label={row.finalBillStatus}
          tone={
            row.finalBillStatus === 'Received'
              ? 'green'
              : row.finalBillStatus === 'Not Submitted'
                ? 'neutral'
                : 'orange'
          }
          size="xs"
        />
      ),
    },
  ]

  const selectClass =
    'min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts & Bills"
        description="Create project bills, record partial or full payments, and track project-wise collections and outstanding balances."
        badge={
          <StatusBadge
            label={`${summary.totalBillsCount} Bills`}
            tone="blue"
            size="xs"
          />
        }
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingBill(null)
              setBillModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-11 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Bill</span>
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

      {/* 8 Summary Metrics */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Bills Generated"
          value={summary.totalBillsCount}
          subtitle={`Total: ${formatCurrencyCompactINR(summary.totalBilled)}`}
          icon={Receipt}
          tone="blue"
          footer={`Pending: ${summary.pendingCount} • Partial: ${summary.partialCount} • Received: ${summary.receivedCount}`}
        />
        <DashboardCard
          title="Payments Received"
          value={formatCurrencyCompactINR(summary.totalCollected)}
          subtitle={`${summary.receivedCount} fully received bills`}
          icon={CheckCircle2}
          tone="green"
          footer={`Exact: ${formatCurrencyINR(summary.totalCollected)}`}
        />
        <DashboardCard
          title="Outstanding Amount"
          value={formatCurrencyCompactINR(summary.outstandingAmount)}
          subtitle={`${summary.pendingCount + summary.partialCount} bills with balance`}
          icon={AlertCircle}
          tone={summary.outstandingAmount > 0 ? 'red' : 'green'}
          footer={`Exact: ${formatCurrencyINR(summary.outstandingAmount)}`}
        />
        <DashboardCard
          title="Final Bills Pending"
          value={summary.finalBillsPendingCount}
          subtitle="Awaiting full settlement"
          icon={FolderCheck}
          tone="orange"
          footer="Linked with Project Closure"
        />
      </div>

      {/* Visual Billing & Collection Ratio */}
      {summary.totalBilled > 0 && (
        <VisualSplitBar
          title="Billing Collection Ratio"
          badge={`${Math.round((summary.totalCollected / summary.totalBilled) * 100)}% Collected`}
          segments={[
            {
              label: 'Collected',
              value: summary.totalCollected,
              displayValue: formatCurrencyCompactINR(summary.totalCollected),
              tone: 'green',
            },
            {
              label: 'Outstanding',
              value: summary.outstandingAmount,
              displayValue: formatCurrencyCompactINR(summary.outstandingAmount),
              tone: 'red',
            },
          ]}
        />
      )}

      {/* View Switcher */}
      <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setActiveTab('bills')}
          className={cn(
            'rounded-lg px-4 min-h-9 text-xs font-semibold cursor-pointer',
            activeTab === 'bills'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300'
          )}
        >
          Bills Register ({filteredBills.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('projects')}
          className={cn(
            'rounded-lg px-4 min-h-9 text-xs font-semibold cursor-pointer',
            activeTab === 'projects'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300'
          )}
        >
          Project-Wise Summary ({projectSummaries.length})
        </button>
      </div>

      {activeTab === 'bills' ? (
        <div className="space-y-4">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by bill number, bill ID, description, or project..."
          />

          <FilterBar
            label="Filters"
            rightSlot={
              hasFilters && (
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
              aria-label="Filter by project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className={selectClass}
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectBox>

            <SelectBox
              aria-label="Filter by bill status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={selectClass}
            >
              <option value="ALL">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Partial">Partial</option>
              <option value="Received">Received</option>
            </SelectBox>

            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span>From</span>
              <input
                type="date"
                aria-label="Bill date from"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className={selectClass}
              />
              <span>To</span>
              <input
                type="date"
                aria-label="Bill date to"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className={selectClass}
              />
            </div>
          </FilterBar>

          <ResponsiveTable
            columns={billColumns}
            data={filteredBills}
            emptyState={
              <EmptyState
                icon={Receipt}
                title="No Bills Found"
                description="Create a new project bill or clear your active filters."
              />
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Note: Financial Progress %, Bills Generated, Payments Collected, and
            Outstanding Balances are tracked as separate metrics.
          </p>
          <ResponsiveTable
            columns={projectSummaryColumns}
            data={projectSummaries}
            rowKey="project.id"
            emptyState={
              <EmptyState
                icon={IndianRupee}
                title="No Projects Available"
                description="Projects will appear here once created."
              />
            }
          />
        </div>
      )}

      <BillFormModal
        open={billModalOpen}
        initialBill={editingBill}
        projects={projects}
        onSave={(payload) => {
          if (editingBill) {
            updateBill(editingBill.id, payload, currentUser)
            setBanner(`Updated bill ${payload.billNo}.`)
          } else {
            createBill(payload, currentUser)
            setBanner(`Created bill ${payload.billNo} in localStorage.`)
          }
          setBillModalOpen(false)
          setEditingBill(null)
        }}
        onClose={() => {
          setBillModalOpen(false)
          setEditingBill(null)
        }}
      />

      <PaymentEntryModal
        open={Boolean(paymentBill)}
        bill={paymentBill}
        onRecordPayment={(payload) => {
          const res = recordBillPayment(payload, currentUser)
          if (res.ok) {
            setBanner(
              `Recorded payment of ${formatCurrencyINR(payload.amount)} against ${paymentBill.billNo}.`
            )
          }
          return res
        }}
        onClose={() => setPaymentBill(null)}
      />
    </div>
  )
}
