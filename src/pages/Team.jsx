import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  UserMinus,
  Users,
  UserX,
} from 'lucide-react'
import { ROLE_META, ROLES } from '../app/permissions.js'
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
import {
  EmployeeDetailModal,
  EmployeeFormModal,
} from '../components/team/TeamModals.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import { formatDateShort } from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

export default function Team() {
  const { currentUser } = useAuth()
  const {
    employees,
    users,
    projects,
    tenders,
    emd,
    checklists,
    createEmployee,
    updateEmployee,
    toggleEmployeeActive,
    reassignEmployeeWork,
  } = useData()

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [officeFilter, setOfficeFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const [formOpen, setFormOpen] = useState(false)
  const [editingEmp, setEditingEmp] = useState(null)
  const [detailEmpId, setDetailEmpId] = useState(null)
  const [toggleTarget, setToggleTarget] = useState(null)
  const [banner, setBanner] = useState('')

  const activeUsers = useMemo(
    () => users.filter((u) => u.active !== false),
    [users]
  )

  const summary = useMemo(() => {
    const active = employees.filter((e) => e.active !== false).length
    const inactive = employees.length - active
    const siteManagers = employees.filter(
      (e) => e.role === ROLES.SITE_MANAGER && e.active !== false
    ).length
    const tenderStaff = employees.filter(
      (e) => e.role === ROLES.TENDER_PERSON && e.active !== false
    ).length
    const accountsStaff = employees.filter(
      (e) => e.role === ROLES.ACCOUNTS_PERSON && e.active !== false
    ).length
    const admins = employees.filter(
      (e) => e.role === ROLES.ADMIN && e.active !== false
    ).length
    return {
      total: employees.length,
      active,
      inactive,
      siteManagers,
      tenderStaff,
      accountsStaff,
      admins,
    }
  }, [employees])

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase()
    return employees.filter((emp) => {
      if (q) {
        const hay = `${emp.id} ${emp.name} ${emp.designation || ''} ${emp.email || ''} ${emp.phone || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (roleFilter !== 'ALL' && emp.role !== roleFilter) return false
      if (officeFilter !== 'ALL' && emp.office !== officeFilter) return false
      if (statusFilter === 'ACTIVE' && emp.active === false) return false
      if (statusFilter === 'INACTIVE' && emp.active !== false) return false
      return true
    })
  }, [employees, search, roleFilter, officeFilter, statusFilter])

  const getEmployeeAssignments = (emp) => {
    if (!emp?.userId) {
      return {
        projects: [],
        tenders: [],
        emd: [],
        checklistItems: [],
      }
    }
    const uid = emp.userId
    const empProjects = projects.filter((p) => p.siteManagerId === uid)
    const empTenders = tenders.filter((t) => t.assignedTo === uid)
    const empEmd = emd.filter((e) => e.assignedTo === uid)
    const empChecklistItems = []
    for (const c of checklists) {
      for (const item of c.items || []) {
        if (item.assignedTo === uid && item.status !== 'Completed') {
          empChecklistItems.push(item)
        }
      }
    }
    return {
      projects: empProjects,
      tenders: empTenders,
      emd: empEmd,
      checklistItems: empChecklistItems,
    }
  }

  const detailEmployee = useMemo(
    () => employees.find((e) => e.id === detailEmpId) || null,
    [employees, detailEmpId]
  )
  const detailAssignments = useMemo(
    () => getEmployeeAssignments(detailEmployee),
    [detailEmployee, projects, tenders, emd, checklists]
  )

  const columns = [
    {
      key: 'name',
      label: 'Employee',
      render: (row) => (
        <div className="min-w-48 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.id}
            </span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              Joined {formatDateShort(row.joiningDate)}
            </span>
          </div>
          <StaffChip
            name={row.name}
            subtitle={`${row.designation || 'Staff'} • ${row.phone || row.email || '—'}`}
            tone={row.active !== false ? 'blue' : 'orange'}
          />
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role & Office',
      render: (row) => (
        <div className="space-y-1.5">
          <StatusBadge
            label={ROLE_META[row.role]?.label || row.role}
            tone="blue"
            size="xs"
          />
          <div>
            <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.office}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'assignments',
      label: 'Assignments',
      render: (row) => {
        const a = getEmployeeAssignments(row)
        const total =
          a.projects.length +
          a.tenders.length +
          a.emd.length +
          a.checklistItems.length
        return (
          <div className="space-y-1.5 text-xs">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              {total} linked
            </p>
            <div className="flex flex-wrap items-center gap-1 text-[10px] font-semibold">
              <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                {a.projects.length} Sites
              </span>
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                {a.tenders.length} Tenders
              </span>
              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                {a.checklistItems.length} Tasks
              </span>
            </div>
          </div>
        )
      },
    },
    {
      key: 'active',
      label: 'Status',
      render: (row) => (
        <StatusBadge
          label={row.active !== false ? 'Active' : 'Inactive'}
          tone={row.active !== false ? 'green' : 'red'}
          size="xs"
        />
      ),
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
              setDetailEmpId(row.id)
            }}
            title="View employee & assignments"
            aria-label={`View ${row.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setEditingEmp(row)
              setFormOpen(true)
            }}
            title="Edit employee"
            aria-label={`Edit ${row.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          {row.userId !== currentUser?.id && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setToggleTarget(row)
              }}
              title={row.active !== false ? 'Deactivate employee' : 'Reactivate employee'}
              aria-label={
                row.active !== false
                  ? `Deactivate ${row.name}`
                  : `Reactivate ${row.name}`
              }
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 cursor-pointer ${
                row.active !== false
                  ? 'text-red-600 hover:bg-red-50 dark:text-red-400'
                  : 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400'
              }`}
            >
              {row.active !== false ? (
                <UserMinus className="h-4 w-4" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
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
        title="Team & Employees"
        description="Manage staff roles, Mumbai/Gujarat office assignments, active status, and work reassignments without losing historical records."
        badge={
          <StatusBadge
            label={`${summary.active} Active Staff`}
            tone="blue"
            size="xs"
          />
        }
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingEmp(null)
              setFormOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-11 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Employee</span>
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

      {/* Summary Cards */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Total Team"
          value={summary.total}
          subtitle="All staff records"
          icon={Users}
          tone="blue"
        />
        <DashboardCard
          title="Active Employees"
          value={summary.active}
          subtitle="Available for assignments"
          icon={UserCheck}
          tone="green"
        />
        <DashboardCard
          title="Active Site Managers"
          value={summary.siteManagers}
          subtitle="Managing Mumbai & Gujarat sites"
          icon={ShieldCheck}
          tone="orange"
        />
        <DashboardCard
          title="Inactive Employees"
          value={summary.inactive}
          subtitle="Historical data preserved"
          icon={UserX}
          tone={summary.inactive > 0 ? 'red' : 'slate'}
        />
      </div>

      {/* Visual Role Split Bar */}
      {summary.active > 0 && (
        <VisualSplitBar
          title="Active Team Role Distribution"
          badge={`${summary.active} Active`}
          segments={[
            { label: 'Site Managers', value: summary.siteManagers, tone: 'blue' },
            { label: 'Tender Staff', value: summary.tenderStaff, tone: 'orange' },
            { label: 'Accounts', value: summary.accountsStaff, tone: 'green' },
            { label: 'Admin', value: summary.admins, tone: 'slate' },
          ]}
        />
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by employee name, ID, designation, email, or phone..."
        />

        <FilterBar
          label="Filters"
          rightSlot={
            (search ||
              roleFilter !== 'ALL' ||
              officeFilter !== 'ALL' ||
              statusFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setRoleFilter('ALL')
                  setOfficeFilter('ALL')
                  setStatusFilter('ALL')
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 min-h-9 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )
          }
        >
          <SelectBox
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Roles</option>
            {Object.values(ROLE_META).map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </SelectBox>

          <SelectBox
            aria-label="Filter by office"
            value={officeFilter}
            onChange={(e) => setOfficeFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Offices</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Gujarat">Gujarat</option>
            <option value="Mumbai & Gujarat">Mumbai &amp; Gujarat</option>
          </SelectBox>

          <SelectBox
            aria-label="Filter by active status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </SelectBox>
        </FilterBar>
      </div>

      <ResponsiveTable
        columns={columns}
        data={filteredEmployees}
        onRowClick={(row) => setDetailEmpId(row.id)}
        emptyState={
          <EmptyState
            icon={Users}
            title="No Employees Match"
            description="Adjust your search or add a new staff member."
          />
        }
      />

      <EmployeeFormModal
        open={formOpen}
        initialEmployee={editingEmp}
        users={users}
        onSave={(payload) => {
          if (editingEmp) {
            updateEmployee(editingEmp.id, payload, currentUser)
            setBanner(`Updated employee "${payload.name}".`)
          } else {
            createEmployee(payload, currentUser)
            setBanner(`Added "${payload.name}" to team directory.`)
          }
          setFormOpen(false)
          setEditingEmp(null)
        }}
        onClose={() => {
          setFormOpen(false)
          setEditingEmp(null)
        }}
      />

      <EmployeeDetailModal
        open={Boolean(detailEmployee)}
        employee={detailEmployee}
        assignedProjects={detailAssignments.projects}
        assignedTenders={detailAssignments.tenders}
        assignedEmd={detailAssignments.emd}
        assignedChecklistItems={detailAssignments.checklistItems}
        activeUsers={activeUsers}
        onReassignWork={(fromId, toId) => {
          reassignEmployeeWork(fromId, toId, currentUser)
          setBanner('Reassigned open work to selected active employee.')
        }}
        onClose={() => setDetailEmpId(null)}
      />

      <ConfirmationModal
        open={Boolean(toggleTarget)}
        tone={toggleTarget?.active !== false ? 'red' : 'blue'}
        title={
          toggleTarget?.active !== false
            ? 'Deactivate Employee?'
            : 'Reactivate Employee?'
        }
        description={
          toggleTarget?.active !== false
            ? `Deactivating "${toggleTarget?.name}" prevents sign-in while preserving all historical projects, tenders, attendance, and payments. You can reassign open tasks anytime from their detail view.`
            : `Reactivating "${toggleTarget?.name}" restores active status and sign-in access.`
        }
        confirmLabel={
          toggleTarget?.active !== false ? 'Deactivate' : 'Reactivate'
        }
        cancelLabel="Cancel"
        onConfirm={() => {
          if (toggleTarget) {
            const next = toggleTarget.active === false
            toggleEmployeeActive(toggleTarget.id, next, currentUser)
            setBanner(
              `${toggleTarget.name} marked ${next ? 'Active' : 'Inactive'}.`
            )
          }
          setToggleTarget(null)
        }}
        onClose={() => setToggleTarget(null)}
      />
    </div>
  )
}
