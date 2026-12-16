import { useMemo, useState } from 'react'
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  RotateCcw,
  UserCheck,
  UserX,
} from 'lucide-react'
import { getVisibleProjects, ROLE_META, ROLES } from '../app/permissions.js'
import DashboardCard from '../components/cards/DashboardCard.jsx'
import VisualSplitBar from '../components/charts/VisualSplitBar.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StaffChip from '../components/common/StaffChip.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import FilterBar from '../components/forms/FilterBar.jsx'
import SearchBar from '../components/forms/SearchBar.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import FormModal from '../components/modals/FormModal.jsx'
import ResponsiveTable from '../components/tables/ResponsiveTable.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import { ATTENDANCE_STATUSES } from '../services/operationsWorkflow.js'
import { cn } from '../utils/cn.js'
import { formatDateShort } from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

function AttendanceFormModal({
  open,
  initialRecord = null,
  employees = [],
  projects = [],
  defaultDate,
  onSave,
  onClose,
}) {
  const [employeeId, setEmployeeId] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [status, setStatus] = useState('Present')
  const [office, setOffice] = useState('Mumbai')
  const [projectId, setProjectId] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  useMemo(() => {
    if (!open) return
    if (initialRecord) {
      setEmployeeId(initialRecord.employeeId || '')
      setDate(initialRecord.date || defaultDate)
      setStatus(initialRecord.status || 'Present')
      setOffice(initialRecord.office || 'Mumbai')
      setProjectId(initialRecord.projectId || '')
      setNotes(initialRecord.notes || '')
    } else {
      const firstEmp = employees[0]
      setEmployeeId(firstEmp?.id || '')
      setDate(defaultDate)
      setStatus('Present')
      setOffice(firstEmp?.office || 'Mumbai')
      setProjectId('')
      setNotes('')
    }
    setError('')
  }, [open, initialRecord, employees, defaultDate])

  const handleEmployeeChange = (nextId) => {
    setEmployeeId(nextId)
    const found = employees.find((e) => e.id === nextId)
    if (found) setOffice(found.office || 'Mumbai')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const res = onSave({
      employeeId,
      date,
      status,
      office,
      projectId: projectId || null,
      notes,
    })
    if (!res.ok) {
      setError(res.error)
      return
    }
    onClose()
  }

  const inputClass =
    'mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'

  return (
    <FormModal
      open={open}
      title={initialRecord ? 'Edit Attendance Entry' : 'Mark Daily Attendance'}
      subtitle="Saved immediately to localStorage"
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="attendance-form"
            className="min-h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Save Attendance
          </button>
        </div>
      }
    >
      <form id="attendance-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </p>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Employee *
          </label>
          <SelectBox
            value={employeeId}
            disabled={Boolean(initialRecord)}
            onChange={(e) => handleEmployeeChange(e.target.value)}
            className={inputClass}
          >
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({ROLE_META[emp.role]?.shortLabel || emp.role} • {emp.office})
              </option>
            ))}
          </SelectBox>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Date *
            </label>
            <input
              type="date"
              value={date}
              disabled={Boolean(initialRecord)}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Status *
            </label>
            <SelectBox
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={inputClass}
            >
              {ATTENDANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectBox>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Office / Region
            </label>
            <SelectBox
              value={office}
              onChange={(e) => setOffice(e.target.value)}
              className={inputClass}
            >
              <option value="Mumbai">Mumbai</option>
              <option value="Gujarat">Gujarat</option>
              <option value="Other">Other</option>
            </SelectBox>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Site / Project (Optional)
            </label>
            <SelectBox
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className={inputClass}
            >
              <option value="">Office / General</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectBox>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Shift details or site visit notes"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}

export default function Attendance() {
  const { currentUser, currentRole } = useAuth()
  const { attendance, employees, projects, markAttendance } = useData()

  const isAdmin = currentRole === ROLES.ADMIN
  const permittedProjects = useMemo(
    () => getVisibleProjects(projects, currentUser),
    [projects, currentUser]
  )
  const permittedProjectIds = useMemo(
    () => new Set(permittedProjects.map((p) => p.id)),
    [permittedProjects]
  )

  const activeEmployees = useMemo(() => {
    const activeOnly = employees.filter((e) => e.active !== false)
    if (isAdmin) return activeOnly
    return activeOnly.filter(
      (e) =>
        e.userId === currentUser?.id ||
        (e.role === ROLES.SITE_MANAGER && e.office === currentUser?.office)
    )
  }, [employees, isAdmin, currentUser])

  const visibleAttendance = useMemo(() => {
    if (isAdmin) return attendance
    return attendance.filter(
      (a) =>
        a.employeeId === `emp_${currentUser?.id}` ||
        (a.projectId && permittedProjectIds.has(a.projectId)) ||
        (a.role === ROLES.SITE_MANAGER && a.office === currentUser?.office)
    )
  }, [attendance, isAdmin, currentUser, permittedProjectIds])

  const [viewTab, setViewTab] = useState('daily') // 'daily' | 'monthly'
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [officeFilter, setOfficeFilter] = useState('ALL')
  const [monthFilter, setMonthFilter] = useState('2026-12')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState(null)
  const [banner, setBanner] = useState('')

  const latestDate = useMemo(() => {
    if (dateFilter) return dateFilter
    const dates = visibleAttendance.map((a) => a.date).filter(Boolean).sort()
    return dates[dates.length - 1] || new Date().toISOString().slice(0, 10)
  }, [visibleAttendance, dateFilter])

  const dailySummary = useMemo(() => {
    const forDate = visibleAttendance.filter((a) => a.date === latestDate)
    return {
      date: latestDate,
      total: forDate.length,
      present: forDate.filter((a) => a.status === 'Present').length,
      halfDay: forDate.filter((a) => a.status === 'Half Day').length,
      absent: forDate.filter((a) => a.status === 'Absent').length,
    }
  }, [visibleAttendance, latestDate])

  const filteredAttendance = useMemo(() => {
    const q = search.trim().toLowerCase()
    return visibleAttendance
      .filter((a) => {
        if (q && !a.employeeName.toLowerCase().includes(q)) return false
        if (dateFilter && a.date !== dateFilter) return false
        if (roleFilter !== 'ALL' && a.role !== roleFilter) return false
        if (officeFilter !== 'ALL' && a.office !== officeFilter) return false
        return true
      })
      .slice()
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  }, [visibleAttendance, search, dateFilter, roleFilter, officeFilter])

  const monthlySummaryRows = useMemo(() => {
    const map = new Map()
    for (const emp of activeEmployees) {
      map.set(emp.id, {
        employeeId: emp.id,
        employeeName: emp.name,
        role: emp.role,
        office: emp.office,
        present: 0,
        halfDay: 0,
        absent: 0,
        totalLogged: 0,
      })
    }

    for (const rec of visibleAttendance) {
      if (!rec.date || !rec.date.startsWith(monthFilter)) continue
      const row = map.get(rec.employeeId) || {
        employeeId: rec.employeeId,
        employeeName: rec.employeeName,
        role: rec.role,
        office: rec.office,
        present: 0,
        halfDay: 0,
        absent: 0,
        totalLogged: 0,
      }
      row.totalLogged += 1
      if (rec.status === 'Present') row.present += 1
      else if (rec.status === 'Half Day') row.halfDay += 1
      else row.absent += 1
      map.set(rec.employeeId, row)
    }

    return Array.from(map.values()).filter((r) =>
      search.trim()
        ? r.employeeName.toLowerCase().includes(search.trim().toLowerCase())
        : true
    )
  }, [activeEmployees, visibleAttendance, monthFilter, search])

  const getProjectName = (projectId) => {
    if (!projectId) return 'Office / General'
    return projects.find((p) => p.id === projectId)?.name || projectId
  }

  const dailyColumns = [
    {
      key: 'employeeName',
      label: 'Employee',
      render: (row) => (
        <StaffChip
          name={row.employeeName}
          subtitle={`${ROLE_META[row.role]?.shortLabel || row.role} • ${row.office}`}
        />
      ),
    },
    {
      key: 'projectId',
      label: 'Office / Site',
      render: (row) => (
        <span className="inline-flex rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {getProjectName(row.projectId)}
        </span>
      ),
    },
    {
      key: 'date',
      label: 'Date',
      render: (row) => formatDateShort(row.date),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <StatusBadge
          label={row.status}
          tone={
            row.status === 'Present'
              ? 'green'
              : row.status === 'Half Day'
                ? 'orange'
                : 'red'
          }
          size="xs"
        />
      ),
    },
    {
      key: 'recordedBy',
      label: 'Recorded By',
      render: (row) => (
        <div className="text-xs">
          <p>{row.recordedBy || '—'}</p>
          {row.notes && (
            <p className="text-slate-500 dark:text-slate-400 truncate max-w-44">
              {row.notes}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Edit',
      render: (row) => (
        <button
          type="button"
          onClick={() => {
            setEditingRecord(row)
            setModalOpen(true)
          }}
          aria-label={`Edit attendance for ${row.employeeName}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 cursor-pointer"
        >
          <Pencil className="h-4 w-4" />
        </button>
      ),
    },
  ]

  const monthlyColumns = [
    {
      key: 'employeeName',
      label: 'Employee',
      render: (row) => (
        <StaffChip
          name={row.employeeName}
          subtitle={`${ROLE_META[row.role]?.shortLabel || row.role} • ${row.office}`}
        />
      ),
    },
    {
      key: 'present',
      label: 'Present',
      render: (row) => (
        <span className="inline-flex items-center justify-center min-w-8 rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          {row.present}
        </span>
      ),
    },
    {
      key: 'halfDay',
      label: 'Half Day',
      render: (row) => (
        <span className="inline-flex items-center justify-center min-w-8 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
          {row.halfDay}
        </span>
      ),
    },
    {
      key: 'absent',
      label: 'Absent',
      render: (row) => (
        <span className="inline-flex items-center justify-center min-w-8 rounded-lg bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700 dark:bg-red-500/15 dark:text-red-300">
          {row.absent}
        </span>
      ),
    },
    {
      key: 'totalLogged',
      label: 'Total Days Logged',
      render: (row) => (
        <span className="inline-flex items-center justify-center min-w-8 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
          {row.totalLogged}
        </span>
      ),
    },
  ]

  const selectClass =
    'min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Attendance"
        description="Mark daily Present / Absent / Half Day attendance and review monthly employee attendance summaries."
        badge={
          <StatusBadge
            label={`Summary: ${formatDateShort(dailySummary.date)}`}
            tone="blue"
            size="xs"
          />
        }
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingRecord(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-11 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Mark Attendance</span>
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

      {/* Daily Attendance Summary Cards */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Marked Today / Date"
          value={dailySummary.total}
          subtitle={formatDateShort(dailySummary.date)}
          icon={CalendarCheck2}
          tone="blue"
        />
        <DashboardCard
          title="Present"
          value={dailySummary.present}
          subtitle="Full day logged"
          icon={UserCheck}
          tone="green"
        />
        <DashboardCard
          title="Half Day"
          value={dailySummary.halfDay}
          subtitle="Partial shift"
          icon={Clock}
          tone="orange"
        />
        <DashboardCard
          title="Absent"
          value={dailySummary.absent}
          subtitle="Not on duty"
          icon={UserX}
          tone={dailySummary.absent > 0 ? 'red' : 'slate'}
        />
      </div>

      {/* Visual Daily Attendance Breakdown */}
      {dailySummary.total > 0 && (
        <VisualSplitBar
          title={`Attendance Split (${formatDateShort(dailySummary.date)})`}
          badge={`${Math.round((dailySummary.present / dailySummary.total) * 100)}% Present`}
          segments={[
            { label: 'Present', value: dailySummary.present, tone: 'green' },
            { label: 'Half Day', value: dailySummary.halfDay, tone: 'orange' },
            { label: 'Absent', value: dailySummary.absent, tone: 'red' },
          ]}
        />
      )}

      {/* View Switch */}
      <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setViewTab('daily')}
          className={cn(
            'rounded-lg px-4 min-h-9 text-xs font-semibold cursor-pointer',
            viewTab === 'daily'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300'
          )}
        >
          Daily Register ({filteredAttendance.length})
        </button>
        <button
          type="button"
          onClick={() => setViewTab('monthly')}
          className={cn(
            'rounded-lg px-4 min-h-9 text-xs font-semibold cursor-pointer',
            viewTab === 'monthly'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300'
          )}
        >
          Monthly Summary
        </button>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search employee name..."
        />

        {viewTab === 'daily' ? (
          <FilterBar
            label="Filters"
            rightSlot={
              (search || dateFilter || roleFilter !== 'ALL' || officeFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setDateFilter('')
                    setRoleFilter('ALL')
                    setOfficeFilter('ALL')
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 min-h-9 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )
            }
          >
            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className={selectClass}
            />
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
            </SelectBox>
          </FilterBar>
        ) : (
          <FilterBar label="Month">
            <input
              type="month"
              aria-label="Select month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className={selectClass}
            />
          </FilterBar>
        )}
      </div>

      {viewTab === 'daily' ? (
        <ResponsiveTable
          columns={dailyColumns}
          data={filteredAttendance}
          emptyState={
            <EmptyState
              icon={CalendarCheck2}
              title="No Attendance Records"
              description="Mark daily attendance using the button above."
            />
          }
        />
      ) : (
        <ResponsiveTable
          columns={monthlyColumns}
          data={monthlySummaryRows}
          rowKey="employeeId"
          emptyState={
            <EmptyState
              icon={CalendarCheck2}
              title="No Monthly Summary Data"
              description="Attendance marked for this month will summarize here."
            />
          }
        />
      )}

      <AttendanceFormModal
        open={modalOpen}
        initialRecord={editingRecord}
        employees={activeEmployees}
        projects={permittedProjects}
        defaultDate={latestDate}
        onSave={(payload) => {
          const res = markAttendance(payload, currentUser)
          if (res.ok) {
            setBanner(
              `Saved ${payload.status} attendance for ${formatDateShort(payload.date)}.`
            )
          }
          return res
        }}
        onClose={() => {
          setModalOpen(false)
          setEditingRecord(null)
        }}
      />
    </div>
  )
}
