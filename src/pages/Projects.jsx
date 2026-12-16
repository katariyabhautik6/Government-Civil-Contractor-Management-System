import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  IndianRupee,
  Pencil,
  Plus,
  RotateCcw,
  TrendingUp,
} from 'lucide-react'
import { getVisibleProjects, ROLES } from '../app/permissions.js'
import DashboardCard from '../components/cards/DashboardCard.jsx'
import ProgressBar from '../components/charts/ProgressBar.jsx'
import VisualSplitBar from '../components/charts/VisualSplitBar.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StaffChip from '../components/common/StaffChip.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import FilterBar from '../components/forms/FilterBar.jsx'
import SearchBar from '../components/forms/SearchBar.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import ProjectDetailModal from '../components/projects/ProjectDetailModal.jsx'
import ProjectFormModal from '../components/projects/ProjectFormModal.jsx'
import ResponsiveTable from '../components/tables/ResponsiveTable.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import {
  evaluateProjectDelays,
  getMonthlyFinancialTarget,
  getProjectDashboardStats,
} from '../services/calculations.js'
import { PROJECT_STATUSES } from '../services/projectWorkflow.js'
import {
  formatCurrencyCompactINR,
  formatDateShort,
} from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

export default function Projects() {
  const { currentUser, currentRole, hasCapability } = useAuth()
  const {
    projects,
    tenders,
    bills,
    payments,
    progressUpdates,
    users,
    getUserNameById,
    createProject,
    updateProject,
  } = useData()

  const isAdmin = currentRole === ROLES.ADMIN
  const canCreate = hasCapability('createProjects')
  const canOpenSite = currentRole === ROLES.ADMIN || currentRole === ROLES.SITE_MANAGER

  const visibleProjects = useMemo(
    () => getVisibleProjects(projects, currentUser),
    [projects, currentUser]
  )

  const wonTenders = useMemo(
    () => tenders.filter((t) => t.outcome === 'Won'),
    [tenders]
  )

  const siteManagers = useMemo(
    () => users.filter((u) => u.role === ROLES.SITE_MANAGER),
    [users]
  )

  const cities = useMemo(() => {
    const set = new Set()
    for (const p of visibleProjects) {
      if (p.city) set.add(p.city)
    }
    return Array.from(set).sort()
  }, [visibleProjects])

  const [search, setSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('ALL')
  const [cityFilter, setCityFilter] = useState('ALL')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [managerFilter, setManagerFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [searchParams, setSearchParams] = useSearchParams()
  const [preselectedTenderId, setPreselectedTenderId] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [detailProjectId, setDetailProjectId] = useState(null)
  const [banner, setBanner] = useState('')

  useEffect(() => {
    const fromTender = searchParams.get('fromTender')
    const isNew = searchParams.get('new') === '1'
    if (fromTender && canCreate) {
      setPreselectedTenderId(fromTender)
      setEditingProject(null)
      setFormOpen(true)
    } else if (isNew && canCreate) {
      setPreselectedTenderId('')
      setEditingProject(null)
      setFormOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('new')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, canCreate, setSearchParams])

  const stats = useMemo(
    () => getProjectDashboardStats(visibleProjects),
    [visibleProjects]
  )

  const delayAlerts = useMemo(
    () => evaluateProjectDelays(visibleProjects, progressUpdates, bills),
    [visibleProjects, progressUpdates, bills]
  )

  const delayAlertByProjectId = useMemo(() => {
    const map = new Map()
    for (const a of delayAlerts) map.set(a.project.id, a)
    return map
  }, [delayAlerts])

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase()
    return visibleProjects.filter((p) => {
      if (q) {
        const hay = `${p.id} ${p.name} ${p.workOrderNo} ${p.department}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (regionFilter !== 'ALL' && p.office !== regionFilter) return false
      if (cityFilter !== 'ALL' && p.city !== cityFilter) return false
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false
      if (managerFilter !== 'ALL' && p.siteManagerId !== managerFilter) return false
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false
      if (dateFrom && p.startDate && p.startDate < dateFrom) return false
      if (dateTo && p.startDate && p.startDate > dateTo) return false
      return true
    })
  }, [
    visibleProjects,
    search,
    regionFilter,
    cityFilter,
    categoryFilter,
    managerFilter,
    statusFilter,
    dateFrom,
    dateTo,
  ])

  const hasFilters =
    search ||
    regionFilter !== 'ALL' ||
    cityFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    managerFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    dateFrom ||
    dateTo

  const clearFilters = () => {
    setSearch('')
    setRegionFilter('ALL')
    setCityFilter('ALL')
    setCategoryFilter('ALL')
    setManagerFilter('ALL')
    setStatusFilter('ALL')
    setDateFrom('')
    setDateTo('')
  }

  const handleSaveProject = (payload) => {
    if (editingProject) {
      updateProject(editingProject.id, payload, currentUser)
      setBanner(`Updated Work Order "${payload.name}" in localStorage.`)
    } else {
      const created = createProject(payload, currentUser)
      setBanner(
        `Created Work Order ${created?.workOrderNo || payload.workOrderNo} assigned to ${getUserNameById(payload.siteManagerId)}.`
      )
    }
    setFormOpen(false)
    setEditingProject(null)
  }

  const detailProject = useMemo(
    () => visibleProjects.find((p) => p.id === detailProjectId) || null,
    [visibleProjects, detailProjectId]
  )

  const columns = [
    {
      key: 'name',
      label: 'Project / Work Order',
      render: (row) => (
        <div className="min-w-48 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.id}
            </span>
            <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              {row.workOrderNo}
            </span>
          </div>
          <p className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
            {row.name}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              {row.department}
            </span>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              {row.category}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.cityState}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'contractValue',
      label: 'Value & Target',
      render: (row) => {
        const monthly = getMonthlyFinancialTarget(row.contractValue, row.durationMonths)
        return (
          <div className="space-y-1.5 text-xs whitespace-nowrap">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {formatCurrencyCompactINR(row.contractValue)}
            </p>
            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              <span className="rounded-md bg-blue-50 px-1.5 py-0.5 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                {monthly.available ? `${formatCurrencyCompactINR(monthly.value)}/mo` : 'N/A'}
              </span>
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {formatDateShort(row.startDate)} – {formatDateShort(row.endDate)}
              </span>
            </div>
          </div>
        )
      },
    },
    {
      key: 'siteManagerId',
      label: 'Site Manager',
      render: (row) => (
        <StaffChip
          name={getUserNameById(row.siteManagerId)}
          subtitle={`Upd: ${formatDateShort(row.lastUpdated)}`}
          tone="green"
        />
      ),
    },
    {
      key: 'progress',
      label: 'Physical vs Financial',
      render: (row) => (
        <div className="w-full max-w-[165px] md:w-36 space-y-1.5">
          <ProgressBar
            label="Phys"
            value={row.physicalProgress}
            tone="blue"
          />
          <ProgressBar
            label="Fin"
            value={row.financialProgress}
            tone="green"
          />
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => {
        const alert = delayAlertByProjectId.get(row.id)
        const tone =
          row.status === 'Completed' || row.status === 'Closed'
            ? 'green'
            : row.status === 'Delayed'
              ? 'red'
              : row.status === 'On Hold' || row.status === 'Planning'
                ? 'orange'
                : 'blue'
        return (
          <div className="space-y-1">
            <StatusBadge label={row.status} tone={tone} size="xs" />
            {alert && row.status !== 'Delayed' && (
              <div>
                <StatusBadge
                  label="At Risk"
                  tone={alert.severity}
                  icon={AlertTriangle}
                  size="xs"
                />
              </div>
            )}
          </div>
        )
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center justify-end md:justify-start gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setDetailProjectId(row.id)
            }}
            title="View baseline & targets"
            aria-label={`View ${row.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setEditingProject(row)
                setFormOpen(true)
              }}
              title="Edit project"
              aria-label={`Edit ${row.name}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 cursor-pointer"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {canOpenSite && (
            <Link
              to={`/sites/${row.id}`}
              onClick={(e) => e.stopPropagation()}
              title="Open Site Detail"
              className="inline-flex h-9 items-center rounded-lg bg-slate-100 px-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              Site
            </Link>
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
        title="Projects & Work Orders"
        description="Manage road, drainage, and building work orders across Mumbai and Gujarat with contract baselines and monthly targets."
        badge={
          <StatusBadge
            label={`${stats.total} Work Orders`}
            tone="blue"
            size="xs"
          />
        }
        actions={
          canCreate && (
            <button
              type="button"
              onClick={() => {
                setEditingProject(null)
                setFormOpen(true)
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-11 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>New Work Order</span>
            </button>
          )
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

      {/* 8 Summary Cards */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Total / Active"
          value={`${stats.total} / ${stats.active}`}
          subtitle={`Planning: ${stats.planning} • On Hold: ${stats.onHold}`}
          icon={Briefcase}
          tone="blue"
        />
        <DashboardCard
          title="Delayed / Completed"
          value={`${stats.delayed} / ${stats.completed}`}
          subtitle={`At-risk alerts: ${delayAlerts.length}`}
          icon={AlertTriangle}
          tone={stats.delayed > 0 ? 'red' : 'green'}
        />
        <DashboardCard
          title="Total Contract Value"
          value={formatCurrencyCompactINR(stats.totalContractValue)}
          subtitle="Across all work order baselines"
          icon={IndianRupee}
          tone="green"
        />
        <DashboardCard
          title="Avg Phys / Fin"
          value={`${stats.avgPhysical}% / ${stats.avgFinancial}%`}
          subtitle="Physical vs Financial progress"
          icon={TrendingUp}
          tone="orange"
        />
      </div>

      {/* Visual Project Status Breakdown */}
      {stats.total > 0 && (
        <VisualSplitBar
          title="Work Order Status Mix"
          badge={`${stats.total} Projects`}
          segments={[
            { label: 'Active', value: stats.active, tone: 'blue' },
            { label: 'Completed', value: stats.completed, tone: 'green' },
            { label: 'Delayed', value: stats.delayed, tone: 'red' },
            { label: 'Planning / Hold', value: stats.planning + stats.onHold, tone: 'slate' },
          ]}
        />
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by project name, project ID, work order reference, or client..."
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
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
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

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <input
              type="date"
              aria-label="Start date from"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={selectClass}
            />
            <span>to</span>
            <input
              type="date"
              aria-label="Start date to"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={selectClass}
            />
          </div>
        </FilterBar>
      </div>

      <ResponsiveTable
        columns={columns}
        data={filteredProjects}
        onRowClick={(row) => setDetailProjectId(row.id)}
        emptyState={
          <EmptyState
            icon={Building2}
            title="No Matching Work Orders"
            description="Try adjusting your search or filter criteria, or create a new Work Order."
          />
        }
      />

      <ProjectFormModal
        open={formOpen}
        initialProject={editingProject}
        initialTenderId={preselectedTenderId}
        existingProjects={projects}
        wonTenders={wonTenders}
        users={users}
        onSave={handleSaveProject}
        onClose={() => {
          setFormOpen(false)
          setEditingProject(null)
          setPreselectedTenderId('')
          if (searchParams.has('fromTender')) {
            setSearchParams({}, { replace: true })
          }
        }}
      />

      <ProjectDetailModal
        open={Boolean(detailProject)}
        project={detailProject}
        bills={bills}
        payments={payments}
        progressUpdates={progressUpdates}
        delayAlert={
          detailProject ? delayAlertByProjectId.get(detailProject.id) : null
        }
        managerName={
          detailProject ? getUserNameById(detailProject.siteManagerId) : ''
        }
        canEdit={isAdmin}
        canOpenSite={canOpenSite}
        onEdit={(p) => {
          setEditingProject(p)
          setFormOpen(true)
        }}
        onClose={() => setDetailProjectId(null)}
      />
    </div>
  )
}
