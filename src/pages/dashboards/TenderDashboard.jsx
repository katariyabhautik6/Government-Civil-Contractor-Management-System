import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  IndianRupee,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { getVisibleEmd, getVisibleTenders } from '../../app/permissions.js'
import DashboardCard from '../../components/cards/DashboardCard.jsx'
import AssignedChecklistTasksCard from '../../components/checklists/AssignedChecklistTasksCard.jsx'
import ChartCard from '../../components/charts/ChartCard.jsx'
import RadialProgressGauge from '../../components/charts/RadialProgressGauge.jsx'
import AnimatedNumber from '../../components/common/AnimatedNumber.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import RevealOnScroll from '../../components/common/RevealOnScroll.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import AdminHeroBanner from '../../components/dashboard/AdminHeroBanner.jsx'
import ResponsiveTable from '../../components/tables/ResponsiveTable.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'
import { getTenderStats, getTotalEmdPending } from '../../services/calculations.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
} from '../../utils/formatters.js'

const TENDER_HERO_SLIDES = [
  {
    id: 'tender-portal',
    src: '/images/tender-hero-portal.jpg',
    label: 'Government E-Tendering & Bid Prep',
    alt: 'Civil tender specialist reviewing blueprints and government e-tendering portal',
  },
  {
    id: 'tender-estimation',
    src: '/images/tender-hero-estimation.jpg',
    label: 'BOQ & Cost Estimation',
    alt: 'Civil estimation engineer reviewing cost sheets and tender specifications',
  },
  {
    id: 'tender-emd',
    src: '/images/tender-hero-emd.jpg',
    label: 'EMD Deposit & Bank Guarantee',
    alt: 'Bid coordinator organizing sealed tender envelopes and EMD deposit records',
  },
  {
    id: 'tender-award',
    src: '/images/tender-hero-award.jpg',
    label: 'Won Tenders & Contract Award',
    alt: 'Tender manager holding signed government civil contract folder',
  },
]

export default function TenderDashboard() {
  const { currentUser } = useAuth()
  const { tenders, emd } = useData()
  const navigate = useNavigate()

  const myTenders = getVisibleTenders(tenders, currentUser)
  const myEmd = getVisibleEmd(emd, currentUser)

  const stats = getTenderStats(myTenders)
  const pendingEmd = getTotalEmdPending(myEmd)

  const decidedCount = stats.won + stats.lost
  const winRatePct = decidedCount > 0 ? Math.round((stats.won / decidedCount) * 100) : 0
  const stageCounts = [
    {
      label: 'Not Started',
      count: myTenders.filter((t) => t.bidStage === 'Not Started').length,
      tone: 'bg-slate-500',
    },
    {
      label: 'Submitted',
      count: myTenders.filter((t) => t.bidStage === 'Submitted').length,
      tone: 'bg-blue-600',
    },
    {
      label: 'Technical Open',
      count: myTenders.filter((t) => t.bidStage === 'Technical Bid Open').length,
      tone: 'bg-indigo-600',
    },
    {
      label: 'Financial Open',
      count: myTenders.filter((t) => t.bidStage === 'Financial Bid Open').length,
      tone: 'bg-emerald-600',
    },
  ]

  const recentAssigned = [...myTenders]
    .sort((a, b) =>
      String(b.assignedAt || b.createdAt || '').localeCompare(
        String(a.assignedAt || a.createdAt || '')
      )
    )
    .slice(0, 6)

  const emdColumns = [
    {
      key: 'tenderTitle',
      label: 'Tender / Reference',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {row.tenderTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {row.tenderRefNo} • EMD Ref: {row.emdRefNo}
          </p>
        </div>
      ),
    },
    {
      key: 'emdAmount',
      label: 'EMD Amount',
      render: (row) => (
        <span className="font-semibold">{formatCurrencyINR(row.emdAmount)}</span>
      ),
    },
    {
      key: 'followUpDate',
      label: 'Follow-Up Date',
      render: (row) => formatDateShort(row.followUpDate),
    },
    {
      key: 'status',
      label: 'Refund Status',
      render: (row) => (
        <StatusBadge
          label={row.status}
          tone={row.status === 'Received' || row.status === 'Refunded' ? 'green' : 'orange'}
          size="xs"
        />
      ),
    },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      <RevealOnScroll>
        <AdminHeroBanner
          userName={currentUser?.name || 'Tender Officer'}
          officeScope={currentUser?.office || 'Mumbai & Gujarat'}
          totalSitesCount={stats.total}
          statLabel="Assigned Tenders"
          slides={TENDER_HERO_SLIDES}
          ariaLabel="Tender Officer Welcome & Bidding Showcase"
          subtitle={
            <>
              Manage your{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {stats.inProcess} active bids
              </span>{' '}
              &amp; EMD recovery tasks today.
            </>
          }
        />
      </RevealOnScroll>

      {/* 6 Required Tender Person Summary Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-3">
        <RevealOnScroll delay={20}>
          <DashboardCard
            title="My Assigned Tenders"
            value={<AnimatedNumber value={stats.total} />}
            subtitle={`EMD: ${formatCurrencyCompactINR(stats.totalEmdAmount)}`}
            icon={FileSpreadsheet}
            tone="blue"
            footer={`${stats.inProcess} In Process`}
          />
        </RevealOnScroll>

        <RevealOnScroll delay={50}>
          <DashboardCard
            title="New Assigned Tenders"
            value={<AnimatedNumber value={stats.notStarted} />}
            subtitle="Not Started stage"
            icon={Sparkles}
            tone="orange"
            footer="Ready for initial submission"
          />
        </RevealOnScroll>

        <RevealOnScroll delay={80}>
          <DashboardCard
            title="Pending Submissions"
            value={<AnimatedNumber value={stats.pendingSubmissions} />}
            subtitle="Awaiting Submitted stage"
            icon={Clock}
            tone="orange"
            footer={`Submitted so far: ${stats.submitted}`}
          />
        </RevealOnScroll>

        <RevealOnScroll delay={110}>
          <DashboardCard
            title="Upcoming Deadlines"
            value={<AnimatedNumber value={stats.upcomingDeadlines} />}
            subtitle="Active tenders due in 14 days"
            icon={CalendarClock}
            tone={stats.upcomingDeadlines > 0 ? 'red' : 'slate'}
            footer={`Pending EMD: ${pendingEmd.count} tasks`}
          />
        </RevealOnScroll>

        <RevealOnScroll delay={140}>
          <DashboardCard
            title="Won Tenders"
            value={<AnimatedNumber value={stats.won} />}
            subtitle="Awarded bids"
            icon={CheckCircle2}
            tone="green"
            footer={`Expenses: ${formatCurrencyINR(stats.totalExpenses)}`}
          />
        </RevealOnScroll>

        <RevealOnScroll delay={170}>
          <DashboardCard
            title="Lost Tenders"
            value={<AnimatedNumber value={stats.lost} />}
            subtitle={`EMD Pending: ${formatCurrencyCompactINR(pendingEmd.totalAmount)}`}
            icon={XCircle}
            tone="red"
            footer="Linked to EMD Recovery"
          />
        </RevealOnScroll>
      </div>

      {/* Pipeline & Win Conversion Intelligence */}
      <div className="grid gap-4 lg:grid-cols-12">
        <RevealOnScroll delay={50} className="lg:col-span-8">
          <ChartCard
            title="My Bid Stage Pipeline"
            subtitle={`Total Assigned Value: ${formatCurrencyCompactINR(stats.totalValue)} • Total Expenses: ${formatCurrencyINR(stats.totalExpenses)}`}
            className="h-full"
          >
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              {stageCounts.map((s) => {
                const pct = myTenders.length ? Math.round((s.count / myTenders.length) * 100) : 0
                return (
                  <div
                    key={s.label}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                      {s.label}
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                      {s.count}
                    </p>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${s.tone}`}
                        style={{ width: `${Math.max(s.count > 0 ? 12 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </ChartCard>
        </RevealOnScroll>

        <RevealOnScroll delay={90} className="lg:col-span-4">
          <ChartCard
            title="Bid Win Rate"
            subtitle={`${stats.won} Won vs ${stats.lost} Lost`}
            className="h-full flex flex-col justify-center"
          >
            <RadialProgressGauge
              value={winRatePct}
              label="Award Conversion"
              sublabel={decidedCount > 0 ? `${decidedCount} decided bids` : 'No closed bids yet'}
              tone={winRatePct >= 50 ? 'green' : 'orange'}
              size={96}
              strokeWidth={9}
              className="w-full"
            />
          </ChartCard>
        </RevealOnScroll>
      </div>

      {/* Recent Assigned Tenders Section */}
      <RevealOnScroll delay={80}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Assigned Tenders
            </h2>
            <Link
              to="/tenders"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <span>Open My Tenders</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentAssigned.length === 0 ? (
            <EmptyState
              icon={FileSpreadsheet}
              title="No Tenders Assigned"
              description="Tenders assigned to you by Admin will appear here."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {recentAssigned.map((t) => (
                <div
                  key={t.id}
                  onClick={() => navigate(`/tenders/${t.id}`)}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {t.id}
                      </span>
                      <StatusBadge
                        label={t.outcome}
                        tone={
                          t.outcome === 'Won'
                            ? 'green'
                            : t.outcome === 'Lost'
                              ? 'red'
                              : 'orange'
                        }
                        size="xs"
                      />
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
                      {t.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {t.department || 'No Department'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px] dark:bg-slate-800/50">
                    <div>
                      <p className="text-slate-500">EMD Amount</p>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrencyINR(t.emdAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Deadline</p>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatDateShort(t.deadlineDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Bid Status</p>
                      <p className="font-semibold text-blue-600 dark:text-blue-400 truncate">
                        {t.bidStage}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Assigned</p>
                      <p className="font-medium text-slate-700 dark:text-slate-300">
                        {formatDateShort(t.assignedAt || t.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                    <span>View Details &amp; Update</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </RevealOnScroll>

      {/* Assigned EMD Follow-Ups */}
      <RevealOnScroll delay={100}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-amber-500" />
              <span>EMD Recovery Tasks &amp; Follow-Ups</span>
            </h2>
            <Link
              to="/emd"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <span>Open EMD Recovery</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ResponsiveTable
            columns={emdColumns}
            data={myEmd}
            emptyState={
              <EmptyState
                icon={IndianRupee}
                title="No EMD Recovery Tasks"
                description="Pending EMD refunds from lost tenders assigned to you will appear here."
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
