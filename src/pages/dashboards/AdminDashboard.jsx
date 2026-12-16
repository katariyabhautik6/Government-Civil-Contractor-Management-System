import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BellRing,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FolderCheck,
  IndianRupee,
  Plus,
  Receipt,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import DashboardCard from '../../components/cards/DashboardCard.jsx'
import CategoryDonutChart from '../../components/charts/CategoryDonutChart.jsx'
import ChartCard from '../../components/charts/ChartCard.jsx'
import MonthlyBillingBarChart from '../../components/charts/MonthlyBillingBarChart.jsx'
import ProgressBar from '../../components/charts/ProgressBar.jsx'
import RadialProgressGauge from '../../components/charts/RadialProgressGauge.jsx'
import AnimatedNumber from '../../components/common/AnimatedNumber.jsx'
import RevealOnScroll from '../../components/common/RevealOnScroll.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import AdminHeroBanner from '../../components/dashboard/AdminHeroBanner.jsx'
import ResponsiveTable from '../../components/tables/ResponsiveTable.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'
import {
  calculateMonthlyTarget,
  getActiveProjectCount,
  getAverageFinancialProgress,
  getAveragePhysicalProgress,
  getBillingSummary,
  getDelayedProjects,
  getMonthlyBillingSummary,
  getPendingChecklistSummary,
  getTenderStats,
  getTotalContractValue,
  getTotalEmdPending,
} from '../../services/calculations.js'
import { evaluateProjectClosure } from '../../services/operationsWorkflow.js'
import { cn } from '../../utils/cn.js'
import {
  formatCurrencyCompactINR,
  formatDateShort,
  formatDateTimeIN,
} from '../../utils/formatters.js'

const OFFICE_TABS = [
  { id: 'ALL', label: 'All Offices' },
  { id: 'Mumbai', label: 'Mumbai' },
  { id: 'Gujarat', label: 'Gujarat' },
]

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const {
    projects,
    tenders,
    emd,
    checklists,
    bills,
    payments,
    closures,
    attendance,
    employees,
    notifications,
    activityLogs,
    getUserNameById,
  } = useData()

  const [officeFilter, setOfficeFilter] = useState('ALL')
  const [mobileSection, setMobileSection] = useState('overview') // 'overview' | 'sites' | 'ops'

  const filteredProjects = useMemo(() => {
    if (officeFilter === 'ALL') return projects
    return projects.filter((p) => p.office === officeFilter)
  }, [projects, officeFilter])

  const filteredProjectIds = useMemo(
    () => new Set(filteredProjects.map((p) => p.id)),
    [filteredProjects]
  )

  const filteredTenders = useMemo(() => {
    if (officeFilter === 'ALL') return tenders
    return tenders.filter((t) => t.office === officeFilter)
  }, [tenders, officeFilter])

  const filteredTenderIds = useMemo(
    () => new Set(filteredTenders.map((t) => t.id)),
    [filteredTenders]
  )

  const filteredEmd = useMemo(() => {
    if (officeFilter === 'ALL') return emd
    return emd.filter((e) => filteredTenderIds.has(e.tenderId))
  }, [emd, officeFilter, filteredTenderIds])

  const filteredBills = useMemo(() => {
    if (officeFilter === 'ALL') return bills
    return bills.filter((b) => filteredProjectIds.has(b.projectId))
  }, [bills, officeFilter, filteredProjectIds])

  const filteredPayments = useMemo(() => {
    if (officeFilter === 'ALL') return payments
    return payments.filter((p) => filteredProjectIds.has(p.projectId))
  }, [payments, officeFilter, filteredProjectIds])

  const activeSitesCount = getActiveProjectCount(filteredProjects)
  const totalContractValue = getTotalContractValue(filteredProjects)
  const tenderStats = getTenderStats(filteredTenders)
  const emdPending = getTotalEmdPending(filteredEmd)
  const checklistSummary = getPendingChecklistSummary(checklists)
  const billingSummary = getBillingSummary(filteredBills, filteredPayments)
  const avgPhysical = getAveragePhysicalProgress(filteredProjects)
  const avgFinancial = getAverageFinancialProgress(filteredProjects)
  const delayed = getDelayedProjects(filteredProjects)
  const monthlySeries = getMonthlyBillingSummary(filteredBills, filteredPayments)

  const topSites = useMemo(
    () =>
      [...filteredProjects]
        .filter((p) => p.status !== 'Closed')
        .sort((a, b) => Number(b.contractValue || 0) - Number(a.contractValue || 0))
        .slice(0, 4),
    [filteredProjects]
  )

  const closureSummary = useMemo(() => {
    let pending = 0
    let ready = 0
    let closed = 0
    for (const p of filteredProjects) {
      const c = closures.find((item) => item.projectId === p.id) || null
      const ev = evaluateProjectClosure(p, c, bills)
      if (ev.isClosed) closed += 1
      else if (ev.isEligibleToClose) ready += 1
      else pending += 1
    }
    return { pending, ready, closed }
  }, [filteredProjects, closures, bills])

  const attendanceSnapshot = useMemo(() => {
    const activeEmployees = employees.filter(
      (e) => e.active !== false && (officeFilter === 'ALL' || e.office === officeFilter)
    )
    const activeIds = new Set(activeEmployees.map((e) => e.id))
    const scopedAttendance = attendance.filter(
      (a) =>
        activeIds.has(a.employeeId) ||
        (officeFilter === 'ALL' || a.officeOrSite?.includes(officeFilter))
    )
    const todayISO = new Date().toISOString().slice(0, 10)
    const todayRows = scopedAttendance.filter((a) => a.date === todayISO)
    const latestDate =
      todayRows.length > 0
        ? todayISO
        : [...scopedAttendance].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0]
            ?.date || todayISO
    const rows =
      todayRows.length > 0
        ? todayRows
        : scopedAttendance.filter((a) => a.date === latestDate)

    return {
      dateLabel: latestDate === todayISO ? 'Today' : formatDateShort(latestDate),
      totalStaff: activeEmployees.length,
      present: rows.filter((r) => r.status === 'Present').length,
      halfDay: rows.filter((r) => r.status === 'Half Day').length,
      absent: rows.filter((r) => r.status === 'Absent').length,
    }
  }, [attendance, employees, officeFilter])

  const categoryBreakdown = useMemo(() => {
    const cats = ['Road', 'Drainage', 'Building']
    return cats.map((cat) => {
      const list = filteredProjects.filter((p) => p.category === cat)
      return {
        category: cat,
        count: list.length,
        value: getTotalContractValue(list),
      }
    })
  }, [filteredProjects])

  const portfolioHealth = useMemo(() => {
    const onTrackPct = filteredProjects.length
      ? Math.round(((filteredProjects.length - delayed.count) / filteredProjects.length) * 100)
      : 100
    const collectionPct =
      billingSummary.totalBilled > 0
        ? Math.min(100, Math.round((billingSummary.totalCollected / billingSummary.totalBilled) * 100))
        : 100
    const checklistReadyPct =
      checklistSummary.totalItemsCount > 0
        ? Math.round(
            ((checklistSummary.totalItemsCount - checklistSummary.pendingItemsCount) /
              checklistSummary.totalItemsCount) *
              100
          )
        : 100
    const decided = tenderStats.won + tenderStats.lost
    const winRatePct = decided > 0 ? Math.round((tenderStats.won / decided) * 100) : 0
    const score = Math.min(
      100,
      Math.max(
        0,
        Math.round(
          onTrackPct * 0.35 +
            collectionPct * 0.35 +
            checklistReadyPct * 0.2 +
            (decided > 0 ? winRatePct : 75) * 0.1
        )
      )
    )
    return {
      score,
      onTrackPct,
      collectionPct,
      checklistReadyPct,
      winRatePct,
      decided,
    }
  }, [filteredProjects.length, delayed.count, billingSummary, checklistSummary, tenderStats])

  const tenderPipeline = useMemo(() => {
    const maxCount = Math.max(
      1,
      tenderStats.notStarted,
      tenderStats.submitted,
      filteredTenders.filter((t) => t.bidStage === 'Technical Bid Open').length,
      filteredTenders.filter((t) => t.bidStage === 'Financial Bid Open').length,
      tenderStats.won,
      tenderStats.lost
    )
    return [
      {
        id: 'not_started',
        label: 'Not Started',
        count: tenderStats.notStarted,
        tone: 'bg-slate-500',
        pct: Math.round((tenderStats.notStarted / maxCount) * 100),
      },
      {
        id: 'submitted',
        label: 'Submitted',
        count: filteredTenders.filter((t) => t.bidStage === 'Submitted' && t.outcome === 'In Process').length,
        tone: 'bg-blue-500',
        pct: Math.round(
          (filteredTenders.filter((t) => t.bidStage === 'Submitted' && t.outcome === 'In Process').length / maxCount) *
            100
        ),
      },
      {
        id: 'tech',
        label: 'Technical Open',
        count: filteredTenders.filter((t) => t.bidStage === 'Technical Bid Open' && t.outcome === 'In Process').length,
        tone: 'bg-indigo-500',
        pct: Math.round(
          (filteredTenders.filter((t) => t.bidStage === 'Technical Bid Open' && t.outcome === 'In Process').length /
            maxCount) *
            100
        ),
      },
      {
        id: 'fin',
        label: 'Financial Open',
        count: filteredTenders.filter((t) => t.bidStage === 'Financial Bid Open' && t.outcome === 'In Process').length,
        tone: 'bg-amber-500',
        pct: Math.round(
          (filteredTenders.filter((t) => t.bidStage === 'Financial Bid Open' && t.outcome === 'In Process').length /
            maxCount) *
            100
        ),
      },
      {
        id: 'won',
        label: 'Won',
        count: tenderStats.won,
        tone: 'bg-emerald-500',
        pct: Math.round((tenderStats.won / maxCount) * 100),
      },
      {
        id: 'lost',
        label: 'Lost',
        count: tenderStats.lost,
        tone: 'bg-red-500',
        pct: Math.round((tenderStats.lost / maxCount) * 100),
      },
    ]
  }, [filteredTenders, tenderStats])

  const topPriorityAlerts = useMemo(() => {
    const scoreSeverity = (sev) => (sev === 'red' ? 0 : sev === 'orange' ? 1 : 2)
    return [...(notifications || [])]
      .sort((a, b) => scoreSeverity(a.severity) - scoreSeverity(b.severity))
      .slice(0, 5)
  }, [notifications])

  const recentActivity = useMemo(
    () => (activityLogs || []).slice(0, 5),
    [activityLogs]
  )

  const delayedColumns = [
    {
      key: 'name',
      label: 'Site / Project',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {row.name}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {row.cityState} • {row.category}
          </p>
        </div>
      ),
    },
    {
      key: 'siteManagerId',
      label: 'Site Manager',
      render: (row) => getUserNameById(row.siteManagerId),
    },
    {
      key: 'progress',
      label: 'Progress',
      render: (row) => (
        <span className="text-xs font-semibold">
          {row.physicalProgress}% Phys • {row.financialProgress}% Fin
        </span>
      ),
    },
    {
      key: 'lastUpdated',
      label: 'Last Update',
      render: (row) => formatDateShort(row.lastUpdated),
    },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Good Morning Auto-Scrolling Hero Banner (Rotates background image every 8s) */}
      <RevealOnScroll>
        <AdminHeroBanner
          userName={currentUser?.name || 'Admin'}
          officeScope={
            officeFilter === 'ALL'
              ? currentUser?.office || 'Mumbai & Gujarat'
              : `${officeFilter} Region`
          }
          totalSitesCount={filteredProjects.length}
        />
      </RevealOnScroll>

      {/* 1. Office Filter Strip + 1-Tap Quick Actions Command Bar */}
      <RevealOnScroll>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter dashboard by office"
            className="grid grid-cols-3 sm:inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
          >
            {OFFICE_TABS.map((tab) => {
              const active = officeFilter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setOfficeFilter(tab.id)}
                  className={cn(
                    'rounded-lg px-3 sm:px-4 min-h-9 text-xs font-semibold transition-all cursor-pointer text-center',
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* 1-Tap Command Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/tenders?new=1"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 min-h-9 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Tender</span>
            </Link>
            <Link
              to="/projects?new=1"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 min-h-9 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition-colors"
            >
              <Plus className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>Work Order</span>
            </Link>
            <Link
              to="/accounts?new=1"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 min-h-9 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition-colors"
            >
              <Plus className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Add Bill</span>
            </Link>
            <Link
              to="/emd"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 min-h-9 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-300 transition-colors"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              <span>Pending EMD</span>
            </Link>
          </div>
        </div>
      </RevealOnScroll>

      {/* 2. Primary Interactive KPI Flow (Tap any card to open module) */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        <RevealOnScroll delay={30}>
          <Link to="/projects" className="group block h-full">
            <DashboardCard
              title="Active Sites"
              value={<AnimatedNumber value={activeSitesCount} />}
              subtitle={`${filteredProjects.length} work orders`}
              icon={Building2}
              tone="blue"
              footer={`Value: ${formatCurrencyCompactINR(totalContractValue)}`}
            />
          </Link>
        </RevealOnScroll>

        <RevealOnScroll delay={70}>
          <Link to="/tenders" className="group block h-full">
            <DashboardCard
              title="Tenders"
              value={<AnimatedNumber value={tenderStats.total} />}
              subtitle={`${tenderStats.won} Won • ${tenderStats.lost} Lost`}
              icon={FileSpreadsheet}
              tone="green"
              footer={`${tenderStats.inProcess} In Process`}
            />
          </Link>
        </RevealOnScroll>

        <RevealOnScroll delay={110}>
          <Link to="/emd" className="group block h-full">
            <DashboardCard
              title="Pending EMD"
              value={
                <AnimatedNumber
                  value={emdPending.totalAmount}
                  formatter={(v) => formatCurrencyCompactINR(v)}
                />
              }
              subtitle={`${emdPending.count} refund tasks`}
              icon={IndianRupee}
              tone="orange"
              footer="Tap to follow up"
            />
          </Link>
        </RevealOnScroll>

        <RevealOnScroll delay={150}>
          <Link to="/accounts" className="group block h-full">
            <DashboardCard
              title="Outstanding"
              value={
                <AnimatedNumber
                  value={billingSummary.outstandingAmount}
                  formatter={(v) => formatCurrencyCompactINR(v)}
                />
              }
              subtitle={`Recv: ${formatCurrencyCompactINR(billingSummary.totalCollected)}`}
              icon={Receipt}
              tone="red"
              footer={`${billingSummary.totalBillsCount} bills generated`}
            />
          </Link>
        </RevealOnScroll>
      </div>

      {/* Mobile Section Tabs (prevents long vertical scroll on phone screens) */}
      <div
        role="tablist"
        aria-label="Dashboard mobile sections"
        className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1 md:hidden dark:border-slate-800 dark:bg-slate-900"
      >
        {[
          { id: 'overview', label: 'Charts & Health' },
          { id: 'sites', label: `Sites (${topSites.length})` },
          { id: 'ops', label: `Alerts (${topPriorityAlerts.length})` },
        ].map((sec) => {
          const active = mobileSection === sec.id
          return (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileSection(sec.id)}
              className={cn(
                'rounded-lg px-2 min-h-9 text-xs font-semibold transition-all cursor-pointer text-center',
                active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              )}
            >
              {sec.label}
            </button>
          )
        })}
      </div>

      {/* 3. Billing Graph + Overall Site Progress */}
      <div className={cn('gap-4 lg:grid-cols-12', mobileSection === 'overview' ? 'grid' : 'hidden md:grid')}>
        <RevealOnScroll delay={50} className="lg:col-span-7">
          <ChartCard
            title="Monthly Billing & Collection"
            subtitle="Billed amount vs payments collected"
            rightSlot={
              <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            }
            className="h-full"
          >
            <MonthlyBillingBarChart data={monthlySeries} />
          </ChartCard>
        </RevealOnScroll>

        <RevealOnScroll
          delay={100}
          className={cn('lg:col-span-5', mobileSection === 'overview' ? 'block' : 'hidden md:block')}
        >
          <ChartCard
            title="Portfolio Health Index"
            subtitle="Live composite score across schedule, collection & award readiness"
            rightSlot={
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            }
            className="h-full"
          >
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <RadialProgressGauge
                value={portfolioHealth.score}
                label="Health Score"
                sublabel={
                  portfolioHealth.score >= 75
                    ? 'Healthy Portfolio'
                    : portfolioHealth.score >= 50
                      ? 'Needs Attention'
                      : 'Critical Review'
                }
                tone={
                  portfolioHealth.score >= 75
                    ? 'green'
                    : portfolioHealth.score >= 50
                      ? 'orange'
                      : 'red'
                }
                size={104}
                strokeWidth={10}
                className="shrink-0 w-full sm:w-auto"
              />

              <div className="w-full flex-1 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">On Track</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                      {portfolioHealth.onTrackPct}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Collected</p>
                    <p className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {portfolioHealth.collectionPct}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Checklist</p>
                    <p className="mt-0.5 text-sm font-bold text-amber-600 dark:text-amber-400">
                      {portfolioHealth.checklistReadyPct}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Win Rate</p>
                    <p className="mt-0.5 text-sm font-bold text-blue-600 dark:text-blue-400">
                      {portfolioHealth.decided > 0 ? `${portfolioHealth.winRatePct}%` : '—'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <ProgressBar
                label="Average Physical Progress"
                value={avgPhysical}
                tone="blue"
              />
              <ProgressBar
                label="Average Financial Progress"
                value={avgFinancial}
                tone="green"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <Link
                to="/checklists"
                className="group rounded-xl bg-slate-50 p-2.5 transition-colors hover:bg-amber-50/70 dark:bg-slate-800/60 dark:hover:bg-slate-800"
              >
                <div className="flex items-center justify-between gap-1 text-slate-500 dark:text-slate-400">
                  <span>Award Checklist</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="mt-0.5 text-sm font-bold text-amber-600 dark:text-amber-400">
                  {checklistSummary.pendingItemsCount} pending
                </p>
              </Link>

              <Link
                to="/reports"
                className="group rounded-xl bg-slate-50 p-2.5 transition-colors hover:bg-blue-50/70 dark:bg-slate-800/60 dark:hover:bg-slate-800"
              >
                <div className="flex items-center justify-between gap-1 text-slate-500 dark:text-slate-400">
                  <span>Full Analytics</span>
                  <BarChart3 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="mt-0.5 text-sm font-bold text-blue-600 dark:text-blue-400">
                  Open Reports
                </p>
              </Link>
            </div>
          </ChartCard>
        </RevealOnScroll>
      </div>

      {/* 4. Tender Pipeline Funnel & Deadline Radar */}
      <RevealOnScroll
        delay={50}
        className={cn(mobileSection === 'overview' ? 'block' : 'hidden md:block')}
      >
        <ChartCard
          title="Tender Pipeline Funnel"
          subtitle={`Total bid value: ${formatCurrencyCompactINR(tenderStats.totalValue)} • ${tenderStats.upcomingDeadlines} deadlines within 14 days`}
          rightSlot={
            <Link
              to="/tenders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <span>Manage Tenders</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            {tenderPipeline.map((stage) => (
              <Link
                key={stage.id}
                to="/tenders"
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition-all hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
                    {stage.label}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {stage.count}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all duration-500', stage.tone)}
                    style={{ width: `${Math.max(stage.count > 0 ? 12 : 0, stage.pct)}%` }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </ChartCard>
      </RevealOnScroll>

      {/* 5. Priority Action Alerts + Recent Activity Feed */}
      <div
        className={cn(
          'gap-4 lg:grid-cols-12',
          mobileSection === 'ops' ? 'grid' : 'hidden md:grid'
        )}
      >
        <RevealOnScroll delay={40} className="lg:col-span-7">
          <ChartCard
            title="Critical Action Alerts"
            subtitle="Live operational blockers with responsible owners"
            rightSlot={
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:bg-red-500/15 dark:text-red-300">
                <BellRing className="h-3 w-3" />
                {notifications.length} Total
              </span>
            }
            className="h-full"
          >
            {topPriorityAlerts.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>All clear — no critical blockers across projects, tenders, or bills.</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {topPriorityAlerts.map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => navigate(alert.relatedRoute || '/')}
                    className="w-full text-left rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition-all hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-700 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            'h-2 w-2 rounded-full shrink-0',
                            alert.severity === 'red'
                              ? 'bg-red-500'
                              : alert.severity === 'orange'
                                ? 'bg-amber-500'
                                : 'bg-blue-500'
                          )}
                        />
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {alert.title}
                        </p>
                      </div>
                      <StatusBadge
                        label={alert.assignedUserName || 'Team'}
                        tone={alert.severity === 'red' ? 'red' : 'orange'}
                        size="xs"
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {alert.description}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </ChartCard>
        </RevealOnScroll>

        <RevealOnScroll delay={80} className="lg:col-span-5">
          <ChartCard
            title="Live Activity Stream"
            subtitle="Recent updates across tenders, sites & accounts"
            rightSlot={<Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
            className="h-full"
          >
            {recentActivity.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No recent activity logs recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentActivity.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {act.action}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <Clock className="h-3 w-3" />
                        {formatDateTimeIN(act.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-300 line-clamp-1">
                      {act.description}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      By {act.userName} • {act.relatedRecord}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </ChartCard>
        </RevealOnScroll>
      </div>

      {/* 6. Delayed & At-Risk Sites */}
      {delayed.count > 0 && (
        <RevealOnScroll delay={60} className={cn(mobileSection === 'sites' ? 'block' : 'hidden md:block')}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>Delayed &amp; At-Risk Sites ({delayed.count})</span>
              </h2>
              <Link
                to="/sites"
                className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400 shrink-0"
              >
                All sites
              </Link>
            </div>
            <ResponsiveTable
              columns={delayedColumns}
              data={delayed.items}
              onRowClick={(row) => navigate(`/sites/${row.id}`)}
            />
          </div>
        </RevealOnScroll>
      )}

      {/* 5. Helpful Admin Overview: Site Targets & Daily Operations */}
      <div className="grid gap-4 lg:grid-cols-12">
        <RevealOnScroll
          delay={50}
          className={cn('lg:col-span-7', mobileSection === 'sites' ? 'block' : 'hidden md:block')}
        >
          <ChartCard
            title="Key Sites & Monthly Targets"
            subtitle="Tap any site to inspect progress & monthly target"
            rightSlot={
              <Link
                to="/projects"
                className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                All projects
              </Link>
            }
            className="h-full"
          >
            <div className="space-y-3">
              {topSites.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  No active sites found for this office filter.
                </p>
              ) : (
                topSites.map((site) => {
                const monthlyTarget = calculateMonthlyTarget(
                  site.contractValue,
                  site.durationMonths
                )
                return (
                  <Link
                    key={site.id}
                    to={`/sites/${site.id}`}
                    className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-700"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {site.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {getUserNameById(site.siteManagerId)} • Target:{' '}
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {monthlyTarget !== null
                              ? `${formatCurrencyCompactINR(monthlyTarget)}/mo`
                              : 'N/A'}
                          </span>
                        </p>
                      </div>
                      <StatusBadge
                        label={site.category}
                        tone="blue"
                        size="xs"
                      />
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-[11px]">
                      <div>
                        <div className="flex justify-between font-medium text-slate-600 dark:text-slate-300 mb-1">
                          <span>Physical</span>
                          <span>{site.physicalProgress}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                            style={{ width: `${site.physicalProgress}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between font-medium text-slate-600 dark:text-slate-300 mb-1">
                          <span>Financial</span>
                          <span>{site.financialProgress}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                            style={{ width: `${site.financialProgress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })
              )}
            </div>
          </ChartCard>
        </RevealOnScroll>

        <RevealOnScroll
          delay={100}
          className={cn('lg:col-span-5', mobileSection === 'ops' ? 'block' : 'hidden md:block')}
        >
          <div className="space-y-4 h-full flex flex-col">
            {/* Staff Attendance Summary */}
            <ChartCard
              title="Staff Attendance"
              subtitle={`Latest log (${attendanceSnapshot.dateLabel}) • ${attendanceSnapshot.totalStaff} active staff`}
              rightSlot={
                <Link
                  to="/attendance"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <CalendarCheck2 className="h-3.5 w-3.5" />
                  <span>Open</span>
                </Link>
              }
            >
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-emerald-50 p-2.5 dark:bg-emerald-500/10">
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    {attendanceSnapshot.present}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-700/80 dark:text-emerald-300/80">
                    Present
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 p-2.5 dark:bg-amber-500/10">
                  <p className="text-lg font-bold text-amber-700 dark:text-amber-300">
                    {attendanceSnapshot.halfDay}
                  </p>
                  <p className="text-[11px] font-medium text-amber-700/80 dark:text-amber-300/80">
                    Half Day
                  </p>
                </div>
                <div className="rounded-xl bg-red-50 p-2.5 dark:bg-red-500/10">
                  <p className="text-lg font-bold text-red-700 dark:text-red-300">
                    {attendanceSnapshot.absent}
                  </p>
                  <p className="text-[11px] font-medium text-red-700/80 dark:text-red-300/80">
                    Absent
                  </p>
                </div>
              </div>
            </ChartCard>

            {/* Closure & Category Mix */}
            <ChartCard
              title="Closure & Work Categories"
              subtitle="Final bills, completion certificates & sector split"
              rightSlot={
                <Link
                  to="/closure"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <FolderCheck className="h-3.5 w-3.5" />
                  <span>Closure</span>
                </Link>
              }
              className="flex-1"
            >
              <div className="grid grid-cols-3 gap-2 text-center mb-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-800/50">
                  <p className="text-base font-bold text-amber-600 dark:text-amber-400">
                    {closureSummary.pending}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Pending
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-800/50">
                  <p className="text-base font-bold text-blue-600 dark:text-blue-400">
                    {closureSummary.ready}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Ready
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-800/50">
                  <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                    {closureSummary.closed}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Closed
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <CategoryDonutChart
                  segments={categoryBreakdown.map((item, idx) => ({
                    id: item.category,
                    label: `${item.category} (${item.count})`,
                    value: item.value,
                    tone: idx === 0 ? 'blue' : idx === 1 ? 'orange' : 'green',
                  }))}
                  centerLabel="Contract"
                  centerValue={formatCurrencyCompactINR(totalContractValue)}
                  formatSegmentValue={(seg) => formatCurrencyCompactINR(seg.value)}
                />
              </div>
            </ChartCard>
          </div>
        </RevealOnScroll>
      </div>
    </div>
  )
}
