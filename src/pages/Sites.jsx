import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  Pencil,
  Plus,
  TrendingUp,
} from 'lucide-react'
import { getVisibleProjects, ROLES } from '../app/permissions.js'
import ProgressBar from '../components/charts/ProgressBar.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import FilterBar from '../components/forms/FilterBar.jsx'
import SearchBar from '../components/forms/SearchBar.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import ProjectFormModal from '../components/projects/ProjectFormModal.jsx'
import SiteProgressModal from '../components/sites/SiteProgressModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import {
  evaluateProjectDelays,
  getMonthlyFinancialTarget,
} from '../services/calculations.js'
import { PROJECT_STATUSES } from '../services/projectWorkflow.js'
import {
  formatCurrencyCompactINR,
  formatDateShort,
} from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

export default function Sites() {
  const { currentUser, currentRole } = useAuth()
  const {
    projects,
    tenders,
    bills,
    progressUpdates,
    users,
    getUserNameById,
    createProject,
    updateProject,
    submitProgressUpdate,
  } = useData()

  const isAdmin = currentRole === ROLES.ADMIN
  const visibleSites = useMemo(
    () => getVisibleProjects(projects, currentUser),
    [projects, currentUser]
  )

  const wonTenders = useMemo(
    () => tenders.filter((t) => t.outcome === 'Won'),
    [tenders]
  )

  const [search, setSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [managerFilter, setManagerFilter] = useState('ALL')

  const [progressModalSite, setProgressModalSite] = useState(null)
  const [progressModalOpen, setProgressModalOpen] = useState(false)
  const [projectFormOpen, setProjectFormOpen] = useState(false)
  const [editingSite, setEditingSite] = useState(null)
  const [banner, setBanner] = useState('')

  const siteManagers = useMemo(
    () => users.filter((u) => u.role === ROLES.SITE_MANAGER),
    [users]
  )

  const delayAlerts = useMemo(
    () => evaluateProjectDelays(visibleSites, progressUpdates, bills),
    [visibleSites, progressUpdates, bills]
  )

  const delayByProjectId = useMemo(() => {
    const map = new Map()
    for (const a of delayAlerts) map.set(a.project.id, a)
    return map
  }, [delayAlerts])

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase()
    return visibleSites.filter((s) => {
      if (q) {
        const hay = `${s.id} ${s.name} ${s.workOrderNo} ${s.cityState} ${s.address}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (regionFilter !== 'ALL' && s.office !== regionFilter) return false
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false
      if (managerFilter !== 'ALL' && s.siteManagerId !== managerFilter) return false
      return true
    })
  }, [visibleSites, search, regionFilter, statusFilter, managerFilter])

  const selectClass =
    'min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Site Management"
        description={
          isAdmin
            ? 'Monitor all active construction sites, assign Site Managers, track physical vs financial progress, and resolve delayed alerts.'
            : 'Mobile-first workspace for your assigned construction sites. Submit physical & financial updates in 1–3 taps.'
        }
        badge={
          <StatusBadge
            label={
              isAdmin
                ? `${visibleSites.length} Total Sites`
                : `${visibleSites.length} Assigned Sites`
            }
            tone="blue"
            size="xs"
          />
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {visibleSites.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setProgressModalSite(null)
                  setProgressModalOpen(true)
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-11 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
              >
                <TrendingUp className="h-4 w-4" />
                <span>Update Progress</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditingSite(null)
                  setProjectFormOpen(true)
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 min-h-11 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add Site</span>
              </button>
            )}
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

      {/* Delayed & At-Risk Alerts */}
      {delayAlerts.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 space-y-2.5 dark:border-red-900/50 dark:bg-red-500/10">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-800 dark:text-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Delayed &amp; At-Risk Site Alerts ({delayAlerts.length})</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {delayAlerts.map((alert) => (
              <Link
                key={alert.project.id}
                to={`/sites/${alert.project.id}`}
                className="rounded-xl border border-red-200/80 bg-white/90 p-3 text-xs hover:border-red-400 dark:border-red-900/40 dark:bg-slate-900/90"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {alert.project.name}
                  </span>
                  <StatusBadge
                    label={getUserNameById(alert.responsibleManagerId)}
                    tone={alert.severity}
                    size="xs"
                  />
                </div>
                <p className="mt-1 text-red-700 dark:text-red-300">
                  {alert.reasons.join(' • ')}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Last update: {formatDateShort(alert.lastUpdated)} •{' '}
                  {alert.requiredAction}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search sites by name, work order no., city, or address..."
        />
        <FilterBar label="Filters">
          <SelectBox
            aria-label="Filter by region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Regions</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Gujarat">Gujarat</option>
            <option value="Other">Other</option>
          </SelectBox>

          <SelectBox
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Statuses</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </SelectBox>

          {isAdmin && (
            <SelectBox
              aria-label="Filter by Site Manager"
              value={managerFilter}
              onChange={(e) => setManagerFilter(e.target.value)}
              className={selectClass}
            >
              <option value="ALL">All Site Managers</option>
              {siteManagers.map((sm) => (
                <option key={sm.id} value={sm.id}>
                  {sm.name}
                </option>
              ))}
            </SelectBox>
          )}
        </FilterBar>
      </div>

      {/* Site Cards Grid (Mobile-First Touch Friendly) */}
      {filteredSites.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No Sites Found"
          description={
            isAdmin
              ? 'No sites match the current search or filters.'
              : 'No construction sites are currently assigned to your Site Manager account.'
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredSites.map((site) => {
            const alert = delayByProjectId.get(site.id)
            const monthlyFin = getMonthlyFinancialTarget(
              site.contractValue,
              site.durationMonths
            )

            return (
              <div
                key={site.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {site.workOrderNo}
                      </span>
                      <StatusBadge label={site.category} tone="blue" size="xs" />
                      <StatusBadge label={site.office} tone="neutral" size="xs" />
                    </div>
                    <Link
                      to={`/sites/${site.id}`}
                      className="mt-1.5 block text-base font-semibold text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
                    >
                      {site.name}
                    </Link>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {site.address ? `${site.address}, ` : ''}
                        {site.cityState}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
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
                    {alert && site.status !== 'Delayed' && (
                      <StatusBadge label="At Risk" tone="orange" size="xs" />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">
                      Site Manager
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {getUserNameById(site.siteManagerId)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">
                      Monthly Target
                    </p>
                    <p className="mt-0.5 font-semibold text-blue-600 dark:text-blue-400">
                      {monthlyFin.available
                        ? `${formatCurrencyCompactINR(monthlyFin.value)}/mo`
                        : 'Unavailable'}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-slate-500 dark:text-slate-400">
                      End Date
                    </p>
                    <p className="mt-0.5 font-medium flex items-center gap-1 text-slate-800 dark:text-slate-200">
                      <Calendar className="h-3 w-3 shrink-0" />
                      <span>{formatDateShort(site.endDate)}</span>
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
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

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Updated: {formatDateShort(site.lastUpdated)}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSite(site)
                          setProjectFormOpen(true)
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 min-h-10 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setProgressModalSite(site)
                        setProgressModalOpen(true)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 min-h-10 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                    >
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>Update</span>
                    </button>

                    <Link
                      to={`/sites/${site.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 min-h-10 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-500/15 dark:text-blue-300"
                    >
                      <span>Details</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <SiteProgressModal
        open={progressModalOpen}
        project={progressModalSite}
        selectableProjects={visibleSites}
        currentUser={currentUser}
        onSubmitUpdate={(payload) => {
          submitProgressUpdate(payload, currentUser)
          setBanner(
            `Saved progress update (${payload.physicalProgress}% Physical, ${payload.financialProgress}% Financial).`
          )
        }}
        onClose={() => {
          setProgressModalOpen(false)
          setProgressModalSite(null)
        }}
      />

      {isAdmin && (
        <ProjectFormModal
          open={projectFormOpen}
          initialProject={editingSite}
          existingProjects={projects}
          wonTenders={wonTenders}
          users={users}
          onSave={(payload) => {
            if (editingSite) {
              updateProject(editingSite.id, payload, currentUser)
              setBanner(`Updated site "${payload.name}".`)
            } else {
              createProject(payload, currentUser)
              setBanner(`Created site "${payload.name}".`)
            }
            setProjectFormOpen(false)
            setEditingSite(null)
          }}
          onClose={() => {
            setProjectFormOpen(false)
            setEditingSite(null)
          }}
        />
      )}
    </div>
  )
}
