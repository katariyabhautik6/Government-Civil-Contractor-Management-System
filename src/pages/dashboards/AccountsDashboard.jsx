import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FolderCheck,
  IndianRupee,
  Plus,
  Receipt,
  TrendingUp,
} from 'lucide-react'
import DashboardCard from '../../components/cards/DashboardCard.jsx'
import AssignedChecklistTasksCard from '../../components/checklists/AssignedChecklistTasksCard.jsx'
import ChartCard from '../../components/charts/ChartCard.jsx'
import MonthlyBillingBarChart from '../../components/charts/MonthlyBillingBarChart.jsx'
import RadialProgressGauge from '../../components/charts/RadialProgressGauge.jsx'
import AnimatedNumber from '../../components/common/AnimatedNumber.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import RevealOnScroll from '../../components/common/RevealOnScroll.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import AdminHeroBanner from '../../components/dashboard/AdminHeroBanner.jsx'
import ResponsiveTable from '../../components/tables/ResponsiveTable.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'
import {
  getBillingSummary,
  getMonthlyBillingSummary,
} from '../../services/calculations.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
} from '../../utils/formatters.js'

const ACCOUNTS_HERO_SLIDES = [
  {
    id: 'accounts-billing',
    src: '/images/accounts-hero-billing.jpg',
    label: 'RA Bill Verification & Entry',
    alt: 'Civil accounts officer reviewing measurement books and RA billing vouchers',
  },
  {
    id: 'accounts-collection',
    src: '/images/accounts-hero-collection.jpg',
    label: 'Payment Collection & Ledger',
    alt: 'Finance officer reconciling bank payment receipts and collections',
  },
  {
    id: 'accounts-audit',
    src: '/images/accounts-hero-audit.jpg',
    label: 'GST & Deduction Audit',
    alt: 'Accounts auditor verifying contractor bills and tax deductions',
  },
  {
    id: 'accounts-closure',
    src: '/images/accounts-hero-closure.jpg',
    label: 'Final Bill & Closure Finance',
    alt: 'Accounts manager reviewing final bill settlement and completion certificate',
  },
]

export default function AccountsDashboard() {
  const { currentUser } = useAuth()
  const { bills, payments, projects, closures, getUserNameById } = useData()
  const summary = getBillingSummary(bills, payments)
  const monthlySeries = getMonthlyBillingSummary(bills, payments)
  const activePayments = payments.filter((p) => !p.isReversed)

  const getProjectName = (projectId) =>
    projects.find((p) => p.id === projectId)?.name || projectId

  const pendingClosureCount = closures.filter(
    (c) => c.closureStatus !== 'Closed'
  ).length

  const billColumns = [
    {
      key: 'billNo',
      label: 'Bill No. / Project',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {row.billNo} {row.isFinalBill ? '(Final Bill)' : ''}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {getProjectName(row.projectId)}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Bill Amount',
      render: (row) => formatCurrencyINR(row.amount),
    },
    {
      key: 'receivedAmount',
      label: 'Received / Balance',
      render: (row) => {
        const balance = Math.max(0, Number(row.amount) - Number(row.receivedAmount))
        return (
          <div className="text-xs">
            <p className="font-semibold text-emerald-700 dark:text-emerald-400">
              Recv: {formatCurrencyINR(row.receivedAmount)}
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              Bal: {formatCurrencyINR(balance)}
            </p>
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
  ]

  const paymentColumns = [
    {
      key: 'referenceNo',
      label: 'Payment Ref / Project',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {row.referenceNo}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {getProjectName(row.projectId)}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount Collected',
      render: (row) => (
        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
          {formatCurrencyINR(row.amount)}
        </span>
      ),
    },
    {
      key: 'date',
      label: 'Received Date',
      render: (row) => formatDateShort(row.date),
    },
    {
      key: 'recordedBy',
      label: 'Recorded By',
      render: (row) => getUserNameById(row.recordedBy),
    },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      <RevealOnScroll>
        <AdminHeroBanner
          userName={currentUser?.name || 'Accounts'}
          officeScope={currentUser?.office || 'Mumbai & Gujarat'}
          totalSitesCount={summary.totalBillsCount}
          statLabel="Project Bills"
          slides={ACCOUNTS_HERO_SLIDES}
          ariaLabel="Accounts Person Welcome & Billing Showcase"
          subtitle={
            <>
              Track{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {summary.pendingCount + summary.partialCount} open bills
              </span>
              , partial collections &amp; final closures today.
            </>
          }
        />
      </RevealOnScroll>

      {/* Primary Financial KPIs */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        <RevealOnScroll delay={30}>
          <DashboardCard
            title="Total Bills"
            value={<AnimatedNumber value={summary.totalBillsCount} />}
            subtitle={`${summary.pendingCount} Pending • ${summary.partialCount} Partial • ${summary.receivedCount} Received`}
            icon={Receipt}
            tone="blue"
            footer={`Total Billed: ${formatCurrencyCompactINR(summary.totalBilled)}`}
          />
        </RevealOnScroll>
        <RevealOnScroll delay={80}>
          <DashboardCard
            title="Total Collection"
            value={
              <AnimatedNumber
                value={summary.totalCollected}
                formatter={(v) => formatCurrencyCompactINR(v)}
              />
            }
            subtitle={`${summary.receivedCount} fully received bills`}
            icon={CheckCircle2}
            tone="green"
            footer={`Exact: ${formatCurrencyINR(summary.totalCollected)}`}
          />
        </RevealOnScroll>
        <RevealOnScroll delay={130}>
          <DashboardCard
            title="Outstanding Payments"
            value={
              <AnimatedNumber
                value={summary.outstandingAmount}
                formatter={(v) => formatCurrencyCompactINR(v)}
              />
            }
            subtitle={`${summary.pendingCount + summary.partialCount} bills awaiting balance`}
            icon={AlertCircle}
            tone="red"
            footer={`Exact: ${formatCurrencyINR(summary.outstandingAmount)}`}
          />
        </RevealOnScroll>
        <RevealOnScroll delay={180}>
          <DashboardCard
            title="Final Bills Pending"
            value={<AnimatedNumber value={summary.finalBillsPendingCount} />}
            subtitle={`${pendingClosureCount} projects in closure`}
            icon={FolderCheck}
            tone="orange"
            footer="Track final bills & completion certs"
          />
        </RevealOnScroll>
      </div>

      {/* Collection Health Gauge + Monthly Billing Graph */}
      <div className="grid gap-4 lg:grid-cols-12">
        <RevealOnScroll delay={60} className="lg:col-span-8">
          <ChartCard
            title="Monthly Billing vs Collection"
            subtitle="Tap or hover any month to inspect billed vs received amounts"
            rightSlot={
              <Link
                to="/accounts?new=1"
                className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 min-h-8 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Bill</span>
              </Link>
            }
            className="h-full"
          >
            <MonthlyBillingBarChart data={monthlySeries} />
          </ChartCard>
        </RevealOnScroll>

        <RevealOnScroll delay={100} className="lg:col-span-4">
          <ChartCard
            title="Collection Efficiency"
            subtitle="Collected vs Total Billed"
            rightSlot={<TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
            className="h-full"
          >
            <RadialProgressGauge
              value={
                summary.totalBilled > 0
                  ? Math.round((summary.totalCollected / summary.totalBilled) * 100)
                  : 0
              }
              label="Recovery Ratio"
              sublabel={`${formatCurrencyCompactINR(summary.totalCollected)} of ${formatCurrencyCompactINR(summary.totalBilled)}`}
              tone={
                summary.totalBilled > 0 && summary.totalCollected / summary.totalBilled >= 0.7
                  ? 'green'
                  : 'orange'
              }
              size={104}
              strokeWidth={10}
              className="w-full"
            />
          </ChartCard>
        </RevealOnScroll>
      </div>

      {/* Bills Register Preview */}
      <RevealOnScroll delay={80}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
              Project Bills Overview
            </h2>
            <Link
              to="/accounts"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <span>Open Accounts &amp; Bills</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ResponsiveTable
            columns={billColumns}
            data={bills}
            emptyState={
              <EmptyState
                icon={Receipt}
                title="No Bills Recorded"
                description="Bills added in Accounts & Bills will appear here."
              />
            }
          />
        </div>
      </RevealOnScroll>

      {/* Recent Payment Entries */}
      <RevealOnScroll delay={100}>
        <div className="space-y-3">
          <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            Recent Payment Entries
          </h2>
          <ResponsiveTable
            columns={paymentColumns}
            data={activePayments}
            emptyState={
              <EmptyState
                icon={IndianRupee}
                title="No Payments Recorded"
                description="Recorded partial and full payments will appear here."
              />
            }
          />
        </div>
      </RevealOnScroll>
      {/* Assigned Post-Award Checklist Tasks */}
      <RevealOnScroll delay={110}>
        <AssignedChecklistTasksCard />
      </RevealOnScroll>
    </div>
  )
}
