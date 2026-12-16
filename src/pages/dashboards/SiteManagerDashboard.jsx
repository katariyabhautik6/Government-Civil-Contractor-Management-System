import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  History,
  MapPin,
  TrendingUp,
} from 'lucide-react'
import { getVisibleProjects } from '../../app/permissions.js'
import DashboardCard from '../../components/cards/DashboardCard.jsx'
import AssignedChecklistTasksCard from '../../components/checklists/AssignedChecklistTasksCard.jsx'
import ProgressBar from '../../components/charts/ProgressBar.jsx'
import AnimatedNumber from '../../components/common/AnimatedNumber.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import RevealOnScroll from '../../components/common/RevealOnScroll.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import AdminHeroBanner from '../../components/dashboard/AdminHeroBanner.jsx'
import SiteProgressModal from '../../components/sites/SiteProgressModal.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'
import {
  calculateMonthlyTarget,
  evaluateProjectDelays,
  getAverageFinancialProgress,
  getAveragePhysicalProgress,
  getMonthlyPhysicalTargetStatus,
  getTotalContractValue,
} from '../../services/calculations.js'
import { formatCurrencyCompactINR, formatDateShort } from '../../utils/formatters.js'

const SITE_HERO_SLIDES = [
  {
    id: 'site-road',
    src: '/images/site-hero-road.jpg',
    label: 'Highway & Concrete Paving',
    alt: 'Civil site manager supervising concrete road widening and compaction',
  },
  {
    id: 'site-drainage',
    src: '/images/site-hero-drainage.jpg',
    label: 'Stormwater Drainage & Culverts',
    alt: 'Site engineer inspecting stormwater box drain and culvert alignment',
  },
  {
    id: 'site-building',
    src: '/images/site-hero-building.jpg',
    label: 'Civic Building Execution',
    alt: 'Site supervisor inspecting multi-story concrete reinforcement and scaffolding',
  },
  {
    id: 'site-crew',
    src: '/images/site-hero-crew.jpg',
    label: 'Daily Crew Briefing & Progress',
    alt: 'Site manager briefing civil site technicians with rolled blueprints',
  },
]

export default function SiteManagerDashboard() {
  const { currentUser } = useAuth()
  const { projects, progressUpdates, bills, submitProgressUpdate } = useData()
  const [modalSite, setModalSite] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [banner, setBanner] = useState('')

  const mySites = getVisibleProjects(projects, currentUser)
  const mySiteIds = new Set(mySites.map((s) => s.id))
  const myUpdates = progressUpdates.filter((u) => mySiteIds.has(u.projectId))

  const totalValue = getTotalContractValue(mySites)
  const avgPhysical = getAveragePhysicalProgress(mySites)
  const avgFinancial = getAverageFinancialProgress(mySites)
  const delayAlerts = evaluateProjectDelays(mySites, progressUpdates, bills)

  const getSiteName = (projectId) =>
    mySites.find((s) => s.id === projectId)?.name || projectId

  return (
    <div className="space-y-4 sm:space-y-6">
      <RevealOnScroll>
        <AdminHeroBanner
          userName={currentUser?.name || 'Site Manager'}
          officeScope={currentUser?.office || 'Assigned Sites'}
          totalSitesCount={mySites.length}
          statLabel="Assigned Sites"
          slides={SITE_HERO_SLIDES}
          ariaLabel="Site Manager Welcome & Field Execution Showcase"
          subtitle={
            <>
              Monitor physical execution &amp; targets across your{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {mySites.length} assigned sites
              </span>{' '}
              today.
            </>
          }
        />
      </RevealOnScroll>

      {/* Site Manager Summary Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        <RevealOnScroll delay={30}>
          <DashboardCard
            title="My Assigned Sites"
            value={<AnimatedNumber value={mySites.length} />}
            subtitle={`Managed by ${currentUser?.name}`}
            icon={Building2}
            tone="blue"
            footer={`Total Value: ${formatCurrencyCompactINR(totalValue)}`}
          />
        </RevealOnScroll>
        <RevealOnScroll delay={80}>
          <DashboardCard
            title="Avg Physical Progress"
            value={<AnimatedNumber value={avgPhysical} formatter={(v) => `${Math.round(v)}%`} />}
            subtitle="Field execution completion"
            icon={TrendingUp}
            tone="blue"
            footer="Tracked separately from financial %"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={130}>
          <DashboardCard
            title="Avg Financial Progress"
            value={<AnimatedNumber value={avgFinancial} formatter={(v) => `${Math.round(v)}%`} />}
            subtitle="Contract billing progress"
            icon={TrendingUp}
            tone="green"
            footer="Based on assigned site baselines"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={180}>
          <DashboardCard
            title="Delayed / At-Risk"
            value={<AnimatedNumber value={delayAlerts.length} />}
            subtitle={
              delayAlerts.length > 0
                ? 'Requires immediate site attention'
                : 'All assigned sites on track'
            }
            icon={AlertTriangle}
            tone={delayAlerts.length > 0 ? 'red' : 'green'}
            footer="Isolated strictly to your sites"
          />
        </RevealOnScroll>
      </div>

      {/* Delayed Alert Banner */}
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

      {delayAlerts.length > 0 && (
        <RevealOnScroll delay={70}>
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 dark:border-red-900/50 dark:bg-red-500/10">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold text-red-800 dark:text-red-200">
                  Delayed / At-Risk Assigned Site Alerts ({delayAlerts.length})
                </p>
                {delayAlerts.map((a) => (
                  <p key={a.project.id} className="text-xs text-red-700 dark:text-red-300">
                    <strong>{a.project.name}:</strong> {a.reasons.join(' • ')}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </RevealOnScroll>
      )}

      {/* Assigned Site Cards (Mobile-First) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            My Assigned Construction Sites
          </h2>
          <Link
            to="/sites"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 min-h-10 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <span>Update Site Progress</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {mySites.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No Sites Assigned"
            description="No construction sites are currently assigned to your Site Manager account."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {mySites.map((site, idx) => {
              const monthlyTarget = calculateMonthlyTarget(
                site.contractValue,
                site.durationMonths
              )
              const physMonthly = getMonthlyPhysicalTargetStatus(site, progressUpdates)
              return (
                <RevealOnScroll key={site.id} delay={idx * 60}>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {site.workOrderNo}
                          </span>
                          <StatusBadge
                            label={site.category}
                            tone="blue"
                            size="xs"
                          />
                        </div>
                        <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                          {site.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {site.address} ({site.cityState})
                          </span>
                        </p>
                      </div>

                      <StatusBadge
                        label={site.isDelayed ? 'At Risk' : site.status}
                        tone={
                          site.isDelayed
                            ? 'red'
                            : site.status === 'Closure Pending'
                              ? 'orange'
                              : 'green'
                        }
                        size="xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">
                          Contract Value
                        </p>
                        <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                          {formatCurrencyCompactINR(site.contractValue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">
                          Monthly Target
                        </p>
                        <p className="mt-0.5 font-semibold text-blue-600 dark:text-blue-400">
                          {formatCurrencyCompactINR(monthlyTarget)}/mo
                        </p>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <p className="text-slate-500 dark:text-slate-400">
                          Timeline ({site.durationMonths} mo)
                        </p>
                        <p className="mt-0.5 font-medium flex items-center gap-1 text-slate-800 dark:text-slate-200">
                          <Calendar className="h-3 w-3 shrink-0" />
                          <span>
                            {formatDateShort(site.startDate)} –{' '}
                            {formatDateShort(site.endDate)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <ProgressBar
                        label="Physical Progress"
                        value={site.physicalProgress}
                        tone="blue"
                      />
                      <ProgressBar
                        label="Financial Progress"
                        value={site.financialProgress}
                        tone="green"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>Last updated: {formatDateShort(site.lastUpdated)}</span>
                        <StatusBadge
                          label={`Month Phys: ${physMonthly.status}`}
                          tone={
                            physMonthly.status === 'Achieved'
                              ? 'green'
                              : physMonthly.status === 'Behind Target'
                                ? 'red'
                                : 'neutral'
                          }
                          size="xs"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setModalSite(site)
                            setModalOpen(true)
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 min-h-8 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                          <TrendingUp className="h-3.5 w-3.5" />
                          <span>Update</span>
                        </button>
                        <Link
                          to={`/sites/${site.id}`}
                          className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                        >
                          Details →
                        </Link>
                      </div>
                    </div>
                  </div>
                </RevealOnScroll>
              )
            })}
          </div>
        )}
      </div>

      {/* Recent Site Updates for Assigned Sites */}
      <RevealOnScroll delay={90}>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <History className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Site Updates
            </h2>
          </div>

          {myUpdates.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              No recent progress logs recorded for your assigned sites yet.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {myUpdates.map((upd) => (
                <div
                  key={upd.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {getSiteName(upd.projectId)}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {formatDateShort(upd.date)}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {upd.notes}
                  </p>
                  <p className="mt-1.5 font-medium text-blue-600 dark:text-blue-400">
                    Physical: {upd.physicalProgress}% • Financial:{' '}
                    {upd.financialProgress}%
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </RevealOnScroll>
      {/* Assigned Post-Award Checklist Tasks */}
      <RevealOnScroll delay={110}>
        <AssignedChecklistTasksCard />
      </RevealOnScroll>

      <SiteProgressModal
        open={modalOpen}
        project={modalSite}
        selectableProjects={mySites}
        currentUser={currentUser}
        onSubmitUpdate={(payload) => {
          submitProgressUpdate(payload, currentUser)
          setBanner(
            `Saved progress update (${payload.physicalProgress}% Physical, ${payload.financialProgress}% Financial).`
          )
        }}
        onClose={() => {
          setModalOpen(false)
          setModalSite(null)
        }}
      />
    </div>
  )
}
