import { useMemo, useState } from 'react'
import {
  BarChart3,
  Briefcase,
  CalendarCheck2,
  ClipboardCheck,
  FileSpreadsheet,
  FolderCheck,
  IndianRupee,
  Receipt,
  RotateCcw,
  TrendingUp,
} from 'lucide-react'
import { ROLE_META, ROLES } from '../app/permissions.js'
import DashboardCard from '../components/cards/DashboardCard.jsx'
import CategoryDonutChart from '../components/charts/CategoryDonutChart.jsx'
import ChartCard from '../components/charts/ChartCard.jsx'
import HorizontalComparisonChart from '../components/charts/HorizontalComparisonChart.jsx'
import MonthlyBillingBarChart from '../components/charts/MonthlyBillingBarChart.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import FilterBar from '../components/forms/FilterBar.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import ResponsiveTable from '../components/tables/ResponsiveTable.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import {
  getBillingSummary,
  getChecklistEvaluation,
  getEmdDashboardSummary,
  getMonthlyBillingSummary,
  getMonthlyBillingTargetComparison,
  getMonthlyPhysicalTargetStatus,
  getProjectDashboardStats,
  getProjectWiseFinancialSummary,
  getTenderStats,
  isEmdSettled,
  sanitizeMoney,
} from '../services/calculations.js'
import { evaluateProjectClosure } from '../services/operationsWorkflow.js'
import { PROJECT_STATUSES } from '../services/projectWorkflow.js'
import { cn } from '../utils/cn.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
} from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

const REPORT_TABS = [
  { id: 'tenders', label: 'Tenders & EMD', icon: FileSpreadsheet, adminOnly: true },
  { id: 'checklists', label: 'Checklists', icon: ClipboardCheck, adminOnly: true },
  { id: 'projects', label: 'Projects', icon: Briefcase, adminOnly: false },
  { id: 'phys_fin', label: 'Phys vs Fin', icon: TrendingUp, adminOnly: false },
  { id: 'targets', label: 'Monthly Targets', icon: BarChart3, adminOnly: false },
  { id: 'accounts', label: 'Accounts & Bills', icon: Receipt, adminOnly: false },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck2, adminOnly: true },
  { id: 'closure', label: 'Project Closure', icon: FolderCheck, adminOnly: false },
]

export default function Reports() {
  const { currentRole } = useAuth()
  const {
    tenders,
    emd,
    checklists,
    projects,
    progressUpdates,
    bills,
    payments,
    attendance,
    closures,
    employees,
    users,
    getUserNameById,
  } = useData()

  const isAdmin = currentRole === ROLES.ADMIN
  const allowedTabs = REPORT_TABS.filter((t) => (isAdmin ? true : !t.adminOnly))

  const [activeTab, setActiveTab] = useState(allowedTabs[0]?.id || 'projects')

  // Reusable Report Filters
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [projectId, setProjectId] = useState('ALL')
  const [tenderId, setTenderId] = useState('ALL')
  const [employeeId, setEmployeeId] = useState('ALL')
  const [office, setOffice] = useState('ALL')
  const [category, setCategory] = useState('ALL')
  const [tenderStatus, setTenderStatus] = useState('ALL')
  const [projectStatus, setProjectStatus] = useState('ALL')

  const hasFilters =
    dateFrom ||
    dateTo ||
    projectId !== 'ALL' ||
    tenderId !== 'ALL' ||
    employeeId !== 'ALL' ||
    office !== 'ALL' ||
    category !== 'ALL' ||
    tenderStatus !== 'ALL' ||
    projectStatus !== 'ALL'

  const resetFilters = () => {
    setDateFrom('')
    setDateTo('')
    setProjectId('ALL')
    setTenderId('ALL')
    setEmployeeId('ALL')
    setOffice('ALL')
    setCategory('ALL')
    setTenderStatus('ALL')
    setProjectStatus('ALL')
  }

  const selectedEmployeeObj = useMemo(
    () => employees.find((e) => e.id === employeeId || e.userId === employeeId) || null,
    [employees, employeeId]
  )
  const filterUserId = selectedEmployeeObj?.userId || (employeeId !== 'ALL' ? employeeId : null)
  const filterEmpId = selectedEmployeeObj?.id || (employeeId !== 'ALL' ? employeeId : null)

  // Filtered Datasets
  const filteredTenders = useMemo(() => {
    return tenders.filter((t) => {
      if (tenderId !== 'ALL' && t.id !== tenderId) return false
      if (office !== 'ALL' && t.office !== office) return false
      if (category !== 'ALL' && t.category !== category) return false
      if (tenderStatus !== 'ALL' && t.outcome !== tenderStatus) return false
      if (filterUserId && t.assignedTo !== filterUserId) return false
      if (dateFrom && t.submissionDate && t.submissionDate < dateFrom) return false
      if (dateTo && t.submissionDate && t.submissionDate > dateTo) return false
      return true
    })
  }, [tenders, tenderId, office, category, tenderStatus, filterUserId, dateFrom, dateTo])

  const filteredTenderIds = useMemo(
    () => new Set(filteredTenders.map((t) => t.id)),
    [filteredTenders]
  )

  const filteredEmd = useMemo(() => {
    return emd.filter((e) => {
      if (tenderId !== 'ALL' && e.tenderId !== tenderId) return false
      if (filterUserId && e.assignedTo !== filterUserId) return false
      if (
        (office !== 'ALL' || category !== 'ALL' || tenderStatus !== 'ALL') &&
        !filteredTenderIds.has(e.tenderId)
      ) {
        return false
      }
      return true
    })
  }, [emd, tenderId, filterUserId, office, category, tenderStatus, filteredTenderIds])

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (projectId !== 'ALL' && p.id !== projectId) return false
      if (tenderId !== 'ALL' && p.tenderId !== tenderId) return false
      if (office !== 'ALL' && p.office !== office) return false
      if (category !== 'ALL' && p.category !== category) return false
      if (projectStatus !== 'ALL' && p.status !== projectStatus) return false
      if (filterUserId && p.siteManagerId !== filterUserId) return false
      if (dateFrom && p.startDate && p.startDate < dateFrom) return false
      if (dateTo && p.startDate && p.startDate > dateTo) return false
      return true
    })
  }, [
    projects,
    projectId,
    tenderId,
    office,
    category,
    projectStatus,
    filterUserId,
    dateFrom,
    dateTo,
  ])

  const filteredProjectIds = useMemo(
    () => new Set(filteredProjects.map((p) => p.id)),
    [filteredProjects]
  )

  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      if (!filteredProjectIds.has(b.projectId)) return false
      if (dateFrom && b.billDate && b.billDate < dateFrom) return false
      if (dateTo && b.billDate && b.billDate > dateTo) return false
      return true
    })
  }, [bills, filteredProjectIds, dateFrom, dateTo])

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (p.isReversed) return false
      if (!filteredProjectIds.has(p.projectId)) return false
      if (dateFrom && p.date && p.date < dateFrom) return false
      if (dateTo && p.date && p.date > dateTo) return false
      return true
    })
  }, [payments, filteredProjectIds, dateFrom, dateTo])

  const filteredAttendance = useMemo(() => {
    return attendance.filter((a) => {
      if (filterEmpId && a.employeeId !== filterEmpId) return false
      if (office !== 'ALL' && a.office !== office) return false
      if (projectId !== 'ALL' && a.projectId !== projectId) return false
      if (dateFrom && a.date && a.date < dateFrom) return false
      if (dateTo && a.date && a.date > dateTo) return false
      return true
    })
  }, [attendance, filterEmpId, office, projectId, dateFrom, dateTo])

  // A. Tender Metrics
  const tenderStats = useMemo(() => getTenderStats(filteredTenders), [filteredTenders])
  const emdSummary = useMemo(() => getEmdDashboardSummary(filteredEmd), [filteredEmd])
  const tenderWinPct =
    tenderStats.won + tenderStats.lost > 0
      ? Math.round((tenderStats.won / (tenderStats.won + tenderStats.lost)) * 100)
      : 0

  // B. Checklist Metrics
  const checklistReport = useMemo(() => {
    const todayISO = new Date().toISOString().slice(0, 10)
    const relevant = checklists.filter((c) =>
      tenderId !== 'ALL' ? c.tenderId === tenderId : true
    )
    let total = 0
    let completed = 0
    let pending = 0
    let inProgress = 0
    let overdue = 0
    const byEmployee = new Map()

    for (const chk of relevant) {
      for (const item of chk.items || []) {
        if (filterUserId && item.assignedTo !== filterUserId) continue
        total += 1
        if (item.status === 'Completed') {
          completed += 1
        } else {
          if (item.status === 'In Progress') inProgress += 1
          else pending += 1
          if (item.dueDate && item.dueDate < todayISO) overdue += 1

          const key = item.assignedTo || 'unassigned'
          const cur = byEmployee.get(key) || {
            employeeId: key,
            employeeName: getUserNameById(item.assignedTo),
            pendingCount: 0,
            overdueCount: 0,
            items: [],
          }
          cur.pendingCount += 1
          if (item.dueDate && item.dueDate < todayISO) cur.overdueCount += 1
          cur.items.push(`${item.title} (${chk.title})`)
          byEmployee.set(key, cur)
        }
      }
    }

    return {
      total,
      completed,
      pending,
      inProgress,
      overdue,
      completionPct: total > 0 ? Math.round((completed / total) * 100) : 0,
      groupedPending: Array.from(byEmployee.values()),
      checklistsEval: relevant.map((c) => ({
        checklist: c,
        evalInfo: getChecklistEvaluation(c),
      })),
    }
  }, [checklists, tenderId, filterUserId, getUserNameById])

  // C. Project Metrics & Manager Summary
  const projectStats = useMemo(
    () => getProjectDashboardStats(filteredProjects),
    [filteredProjects]
  )
  const managerSummary = useMemo(() => {
    const map = new Map()
    for (const p of filteredProjects) {
      const key = p.siteManagerId || 'unassigned'
      const cur = map.get(key) || {
        managerId: key,
        managerName: getUserNameById(p.siteManagerId),
        count: 0,
        contractValue: 0,
        physSum: 0,
        finSum: 0,
      }
      cur.count += 1
      cur.contractValue += sanitizeMoney(p.contractValue)
      cur.physSum += Number(p.physicalProgress) || 0
      cur.finSum += Number(p.financialProgress) || 0
      map.set(key, cur)
    }
    return Array.from(map.values()).map((m) => ({
      ...m,
      avgPhys: m.count ? Math.round(m.physSum / m.count) : 0,
      avgFin: m.count ? Math.round(m.finSum / m.count) : 0,
    }))
  }, [filteredProjects, getUserNameById])

  // D. Physical vs Financial Analysis (Review Recommended — neutral framing)
  const physVsFinRows = useMemo(() => {
    return filteredProjects.map((p) => {
      const phys = Number(p.physicalProgress) || 0
      const fin = Number(p.financialProgress) || 0
      const diff = fin - phys
      const reviewNote =
        diff > 5
          ? 'Financial ahead of Physical (Review Recommended)'
          : phys - fin > 5
            ? 'Physical ahead of Financial (Billing Follow-up)'
            : 'Aligned'
      return {
        id: p.id,
        name: p.name,
        phys,
        fin,
        diff,
        reviewNote,
      }
    })
  }, [filteredProjects])

  // E. Monthly Target vs Actual
  const targetMonthKey = dateTo
    ? dateTo.slice(0, 7)
    : new Date().toISOString().slice(0, 7)

  const monthlyTargetRows = useMemo(() => {
    return filteredProjects.map((p) => {
      const billingCmp = getMonthlyBillingTargetComparison(
        p,
        filteredBills,
        targetMonthKey
      )
      const physCmp = getMonthlyPhysicalTargetStatus(
        p,
        progressUpdates,
        targetMonthKey
      )
      return {
        id: p.id,
        name: p.name,
        billingCmp,
        physCmp,
      }
    })
  }, [filteredProjects, filteredBills, progressUpdates, targetMonthKey])

  // F. Accounts Summary
  const billingSummary = useMemo(
    () => getBillingSummary(filteredBills, filteredPayments),
    [filteredBills, filteredPayments]
  )
  const monthlyBillingSeries = useMemo(
    () => getMonthlyBillingSummary(filteredBills, filteredPayments),
    [filteredBills, filteredPayments]
  )
  const projectFinSummary = useMemo(
    () =>
      getProjectWiseFinancialSummary(
        filteredProjects,
        filteredBills,
        filteredPayments,
        closures
      ),
    [filteredProjects, filteredBills, filteredPayments, closures]
  )

  // G. Attendance Breakdown
  const attendanceStats = useMemo(() => {
    let present = 0
    let halfDay = 0
    let absent = 0
    const byEmployee = new Map()
    const byOffice = new Map()

    for (const a of filteredAttendance) {
      if (a.status === 'Present') present += 1
      else if (a.status === 'Half Day') halfDay += 1
      else absent += 1

      const empRow = byEmployee.get(a.employeeId) || {
        id: a.employeeId,
        name: a.employeeName,
        role: a.role,
        office: a.office,
        present: 0,
        halfDay: 0,
        absent: 0,
        total: 0,
      }
      empRow.total += 1
      if (a.status === 'Present') empRow.present += 1
      else if (a.status === 'Half Day') empRow.halfDay += 1
      else empRow.absent += 1
      byEmployee.set(a.employeeId, empRow)

      const offKey = a.office || 'Other'
      const offRow = byOffice.get(offKey) || {
        id: offKey,
        office: offKey,
        present: 0,
        halfDay: 0,
        absent: 0,
        total: 0,
      }
      offRow.total += 1
      if (a.status === 'Present') offRow.present += 1
      else if (a.status === 'Half Day') offRow.halfDay += 1
      else offRow.absent += 1
      byOffice.set(offKey, offRow)
    }

    return {
      total: filteredAttendance.length,
      present,
      halfDay,
      absent,
      byEmployee: Array.from(byEmployee.values()),
      byOffice: Array.from(byOffice.values()),
    }
  }, [filteredAttendance])

  // H. Closure Report
  const closureReportRows = useMemo(() => {
    return filteredProjects.map((p) => {
      const cls = closures.find((c) => c.projectId === p.id) || null
      const evalInfo = evaluateProjectClosure(p, cls, filteredBills)
      return {
        id: p.id,
        project: p,
        closure: cls,
        evalInfo,
      }
    })
  }, [filteredProjects, closures, filteredBills])

  const selectClass =
    'min-h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Dynamic operational, financial, progress, attendance, and closure reports calculated directly from saved localStorage records."
        badge={<StatusBadge label="Live Analytics" tone="blue" size="xs" />}
      />

      {/* Reusable Cross-Module Filters */}
      <FilterBar
        label="Report Filters"
        rightSlot={
          hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 min-h-9 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          )
        }
      >
        <input
          type="date"
          aria-label="Report date from"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className={selectClass}
        />
        <input
          type="date"
          aria-label="Report date to"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className={selectClass}
        />

        <SelectBox
          aria-label="Filter by office"
          value={office}
          onChange={(e) => setOffice(e.target.value)}
          className={selectClass}
        >
          <option value="ALL">All Regions</option>
          <option value="Mumbai">Mumbai</option>
          <option value="Gujarat">Gujarat</option>
          <option value="Other">Other</option>
        </SelectBox>

        <SelectBox
          aria-label="Filter by work category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={selectClass}
        >
          <option value="ALL">All Categories</option>
          <option value="Road">Road</option>
          <option value="Drainage">Drainage</option>
          <option value="Building">Building</option>
          <option value="Other">Other</option>
        </SelectBox>

        <SelectBox
          aria-label="Filter by project"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className={selectClass}
        >
          <option value="ALL">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </SelectBox>

        {isAdmin && (
          <SelectBox
            aria-label="Filter by tender"
            value={tenderId}
            onChange={(e) => setTenderId(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Tenders</option>
            {tenders.map((t) => (
              <option key={t.id} value={t.id}>
                {t.referenceNo} — {t.title}
              </option>
            ))}
          </SelectBox>
        )}

        {isAdmin && (
          <SelectBox
            aria-label="Filter by employee"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Employees</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </SelectBox>
        )}

        {isAdmin && (
          <SelectBox
            aria-label="Filter by tender status"
            value={tenderStatus}
            onChange={(e) => setTenderStatus(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All Tender Outcomes</option>
            <option value="In Process">In Process</option>
            <option value="Won">Won</option>
            <option value="Lost">Lost</option>
          </SelectBox>
        )}

        <SelectBox
          aria-label="Filter by project status"
          value={projectStatus}
          onChange={(e) => setProjectStatus(e.target.value)}
          className={selectClass}
        >
          <option value="ALL">All Project Statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </SelectBox>
      </FilterBar>

      {/* Report Tabs (Horizontal swipe on mobile, wrapped on tablet/desktop) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 sm:flex-wrap sm:overflow-visible sm:pb-0 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
        {allowedTabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3 min-h-10 text-xs font-semibold transition-colors cursor-pointer shrink-0',
                active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* A. TENDER & EMD REPORTS */}
      {activeTab === 'tenders' && isAdmin && (
        <div className="space-y-6">
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <DashboardCard
              title="Total / Submitted"
              value={`${tenderStats.total} / ${tenderStats.submitted}`}
              subtitle={`Win Rate: ${tenderWinPct}% (${tenderStats.won} Won, ${tenderStats.lost} Lost)`}
              icon={FileSpreadsheet}
              tone="blue"
            />
            <DashboardCard
              title="Total Tender Value"
              value={formatCurrencyCompactINR(tenderStats.totalValue)}
              subtitle={`${tenderStats.inProcess} bids In Process`}
              icon={IndianRupee}
              tone="green"
            />
            <DashboardCard
              title="Total EMD / Expenses"
              value={formatCurrencyCompactINR(tenderStats.totalEmdAmount)}
              subtitle={`Expenses: ${formatCurrencyINR(tenderStats.totalExpenses)}`}
              icon={IndianRupee}
              tone="orange"
            />
            <DashboardCard
              title="EMD Pending vs Recd"
              value={formatCurrencyCompactINR(emdSummary.pendingAmount)}
              subtitle={`Received: ${formatCurrencyCompactINR(emdSummary.receivedAmount)}`}
              icon={IndianRupee}
              tone="red"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Tender Outcome Distribution" subtitle="Won vs In Process vs Lost">
              <CategoryDonutChart
                segments={[
                  { id: 'won', label: 'Won', value: tenderStats.won, tone: 'green' },
                  { id: 'proc', label: 'In Process', value: tenderStats.inProcess, tone: 'orange' },
                  { id: 'lost', label: 'Lost', value: tenderStats.lost, tone: 'red' },
                ]}
                centerLabel="Tenders"
                centerValue={`${tenderStats.total}`}
                formatSegmentValue={(s) => `${s.value} Bids`}
              />
            </ChartCard>

            <ChartCard title="EMD Pending vs Refunded" subtitle="Recovery status across Lost tenders">
              <CategoryDonutChart
                segments={[
                  {
                    id: 'pend',
                    label: 'Pending / Partial',
                    value: emdSummary.pendingAmount,
                    tone: 'orange',
                  },
                  {
                    id: 'recd',
                    label: 'Received',
                    value: emdSummary.receivedAmount,
                    tone: 'green',
                  },
                ]}
                centerLabel="Total EMD"
                centerValue={formatCurrencyCompactINR(
                  emdSummary.pendingAmount + emdSummary.receivedAmount
                )}
                formatSegmentValue={(s) => formatCurrencyCompactINR(s.value)}
              />
            </ChartCard>
          </div>
        </div>
      )}

      {/* B. POST-AWARD CHECKLIST REPORTS */}
      {activeTab === 'checklists' && isAdmin && (
        <div className="space-y-6">
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <DashboardCard
              title="Total Checklist Items"
              value={checklistReport.total}
              subtitle={`Completion: ${checklistReport.completionPct}%`}
              icon={ClipboardCheck}
              tone="blue"
            />
            <DashboardCard
              title="Completed"
              value={checklistReport.completed}
              subtitle="Verified items"
              icon={ClipboardCheck}
              tone="green"
            />
            <DashboardCard
              title="Pending / In Progress"
              value={`${checklistReport.pending} / ${checklistReport.inProgress}`}
              subtitle="Awaiting completion"
              icon={ClipboardCheck}
              tone="orange"
            />
            <DashboardCard
              title="Overdue Items"
              value={checklistReport.overdue}
              subtitle="Past due date"
              icon={ClipboardCheck}
              tone={checklistReport.overdue > 0 ? 'red' : 'slate'}
            />
          </div>

          <ResponsiveTable
            columns={[
              { key: 'employeeName', label: 'Responsible Employee' },
              { key: 'pendingCount', label: 'Pending Tasks' },
              { key: 'overdueCount', label: 'Overdue' },
              {
                key: 'items',
                label: 'Items',
                render: (r) => (
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    {r.items.join(' • ')}
                  </span>
                ),
              },
            ]}
            data={checklistReport.groupedPending}
            rowKey="employeeId"
            emptyState={
              <EmptyState
                icon={ClipboardCheck}
                title="No Pending Checklist Tasks"
                description="All filtered checklist items are completed."
              />
            }
          />
        </div>
      )}

      {/* C. PROJECT REPORTS */}
      {activeTab === 'projects' && (
        <div className="space-y-6">
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <DashboardCard
              title="Total / Active"
              value={`${projectStats.total} / ${projectStats.active}`}
              subtitle={`Completed: ${projectStats.completed} • On Hold: ${projectStats.onHold}`}
              icon={Briefcase}
              tone="blue"
            />
            <DashboardCard
              title="Delayed Projects"
              value={projectStats.delayed}
              subtitle="Requires schedule attention"
              icon={Briefcase}
              tone={projectStats.delayed > 0 ? 'red' : 'green'}
            />
            <DashboardCard
              title="Total Contract Value"
              value={formatCurrencyCompactINR(projectStats.totalContractValue)}
              subtitle="Filtered project baselines"
              icon={IndianRupee}
              tone="green"
            />
            <DashboardCard
              title="Avg Phys / Fin"
              value={`${projectStats.avgPhysical}% / ${projectStats.avgFinancial}%`}
              subtitle="Physical vs Financial progress"
              icon={TrendingUp}
              tone="orange"
            />
          </div>

          <ChartCard
            title="Project-Wise Physical vs Financial Progress"
            subtitle="Calculated from saved site progress records"
          >
            <HorizontalComparisonChart
              items={filteredProjects.map((p) => ({
                id: p.id,
                label: `${p.name} (${p.office})`,
                primary: p.physicalProgress,
                secondary: p.financialProgress,
              }))}
            />
          </ChartCard>

          <ResponsiveTable
            columns={[
              { key: 'managerName', label: 'Site Manager' },
              { key: 'count', label: 'Assigned Sites' },
              {
                key: 'contractValue',
                label: 'Contract Value',
                render: (r) => formatCurrencyCompactINR(r.contractValue),
              },
              {
                key: 'avgPhys',
                label: 'Avg Physical',
                render: (r) => `${r.avgPhys}%`,
              },
              {
                key: 'avgFin',
                label: 'Avg Financial',
                render: (r) => `${r.avgFin}%`,
              },
            ]}
            data={managerSummary}
            rowKey="managerId"
            emptyState={
              <EmptyState
                icon={Briefcase}
                title="No Projects Found"
                description="Adjust your filters to view Site Manager summaries."
              />
            }
          />
        </div>
      )}

      {/* D. PHYSICAL VS FINANCIAL REPORTS */}
      {activeTab === 'phys_fin' && (
        <div className="space-y-6">
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
            <DashboardCard
              title="Avg Physical Progress"
              value={`${projectStats.avgPhysical}%`}
              subtitle="Site work completion"
              icon={TrendingUp}
              tone="blue"
            />
            <DashboardCard
              title="Avg Financial Progress"
              value={`${projectStats.avgFinancial}%`}
              subtitle="Contract value billed"
              icon={TrendingUp}
              tone="green"
            />
            <DashboardCard
              title="Financial > Physical"
              value={physVsFinRows.filter((r) => r.diff > 5).length}
              subtitle="Flagged for normal review"
              icon={TrendingUp}
              tone="orange"
            />
          </div>

          <ResponsiveTable
            columns={[
              { key: 'name', label: 'Project' },
              {
                key: 'phys',
                label: 'Physical %',
                render: (r) => <span className="font-semibold text-blue-600">{r.phys}%</span>,
              },
              {
                key: 'fin',
                label: 'Financial %',
                render: (r) => <span className="font-semibold text-emerald-600">{r.fin}%</span>,
              },
              {
                key: 'reviewNote',
                label: 'Review Status',
                render: (r) => (
                  <StatusBadge
                    label={r.reviewNote}
                    tone={r.diff > 5 ? 'orange' : r.diff < -5 ? 'blue' : 'green'}
                    size="xs"
                  />
                ),
              },
            ]}
            data={physVsFinRows}
            emptyState={
              <EmptyState
                icon={TrendingUp}
                title="No Projects for Comparison"
                description="Clear filters to compare Physical vs Financial progress."
              />
            }
          />
        </div>
      )}

      {/* E. MONTHLY TARGET VS ACTUAL REPORTS */}
      {activeTab === 'targets' && (
        <div className="space-y-6">
          <ChartCard
            title={`Monthly Financial Target vs Actual Billed (${targetMonthKey})`}
            subtitle="Contract Value ÷ Duration compared against bills generated in the month"
          >
            <HorizontalComparisonChart
              primaryLabel="Monthly Target"
              secondaryLabel="Actual Billed"
              formatPrimary={(v) => formatCurrencyCompactINR(v)}
              formatSecondary={(v) => formatCurrencyCompactINR(v)}
              items={monthlyTargetRows.map((r) => ({
                id: r.id,
                label: r.name,
                primary: r.billingCmp.target,
                secondary: r.billingCmp.actualBilled,
                maxScale: Math.max(r.billingCmp.target, r.billingCmp.actualBilled, 1),
              }))}
            />
          </ChartCard>

          <ResponsiveTable
            columns={[
              { key: 'name', label: 'Project' },
              {
                key: 'finTarget',
                label: 'Monthly Target',
                render: (r) =>
                  r.billingCmp.available
                    ? formatCurrencyCompactINR(r.billingCmp.target)
                    : 'Unavailable',
              },
              {
                key: 'billed',
                label: 'Actual Billed',
                render: (r) =>
                  `${formatCurrencyCompactINR(r.billingCmp.actualBilled)} (${r.billingCmp.achievedPct}%)`,
              },
              {
                key: 'variance',
                label: 'Shortfall / Excess',
                render: (r) =>
                  r.billingCmp.available ? (
                    <span
                      className={
                        r.billingCmp.variance >= 0
                          ? 'font-semibold text-emerald-600'
                          : 'font-semibold text-amber-600'
                      }
                    >
                      {r.billingCmp.variance >= 0 ? '+' : ''}
                      {formatCurrencyCompactINR(r.billingCmp.variance)}
                    </span>
                  ) : (
                    '—'
                  ),
              },
              {
                key: 'physTarget',
                label: 'Monthly Phys Target vs Actual',
                render: (r) =>
                  r.physCmp.targetPct !== null ? (
                    <StatusBadge
                      label={`${r.physCmp.actualPct}% / ${r.physCmp.targetPct}% (${r.physCmp.status})`}
                      tone={r.physCmp.status === 'Achieved' ? 'green' : 'red'}
                      size="xs"
                    />
                  ) : (
                    <span className="text-xs text-slate-500">Not Set</span>
                  ),
              },
            ]}
            data={monthlyTargetRows}
            emptyState={
              <EmptyState
                icon={BarChart3}
                title="No Monthly Performance Records"
                description="Adjust your filters to view monthly target performance."
              />
            }
          />
        </div>
      )}

      {/* F. ACCOUNTS REPORTS */}
      {activeTab === 'accounts' && (
        <div className="space-y-6">
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <DashboardCard
              title="Bills Generated"
              value={billingSummary.totalBillsCount}
              subtitle={`Pending: ${billingSummary.pendingCount} • Partial: ${billingSummary.partialCount} • Recd: ${billingSummary.receivedCount}`}
              icon={Receipt}
              tone="blue"
            />
            <DashboardCard
              title="Total Amount Billed"
              value={formatCurrencyCompactINR(billingSummary.totalBilled)}
              subtitle="Across filtered projects"
              icon={IndianRupee}
              tone="slate"
            />
            <DashboardCard
              title="Payments Collected"
              value={formatCurrencyCompactINR(billingSummary.totalCollected)}
              subtitle={`Final Bills Pending: ${billingSummary.finalBillsPendingCount}`}
              icon={IndianRupee}
              tone="green"
            />
            <DashboardCard
              title="Total Outstanding"
              value={formatCurrencyCompactINR(billingSummary.outstandingAmount)}
              subtitle={`Certs Pending: ${closureReportRows.filter((r) => (r.closure?.completionCertStatus || 'Pending') !== 'Received').length}`}
              icon={IndianRupee}
              tone={billingSummary.outstandingAmount > 0 ? 'red' : 'green'}
            />
          </div>

          <ChartCard
            title="Monthly Billing vs Collection"
            subtitle="Calculated from filtered bills and valid payment entries"
          >
            <MonthlyBillingBarChart data={monthlyBillingSeries} />
          </ChartCard>

          <ResponsiveTable
            columns={[
              {
                key: 'project',
                label: 'Project',
                render: (r) => r.project.name,
              },
              {
                key: 'billedAmount',
                label: 'Billed',
                render: (r) => formatCurrencyCompactINR(r.billedAmount),
              },
              {
                key: 'collectedAmount',
                label: 'Collected',
                render: (r) => formatCurrencyCompactINR(r.collectedAmount),
              },
              {
                key: 'outstandingAmount',
                label: 'Outstanding',
                render: (r) => (
                  <span className="font-semibold text-red-600 dark:text-red-400">
                    {formatCurrencyCompactINR(r.outstandingAmount)}
                  </span>
                ),
              },
              {
                key: 'finalBillStatus',
                label: 'Final Bill',
                render: (r) => r.finalBillStatus,
              },
            ]}
            data={projectFinSummary}
            rowKey="project.id"
          />
        </div>
      )}

      {/* G. ATTENDANCE REPORTS */}
      {activeTab === 'attendance' && isAdmin && (
        <div className="space-y-6">
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <DashboardCard
              title="Total Logged"
              value={attendanceStats.total}
              subtitle="Filtered attendance entries"
              icon={CalendarCheck2}
              tone="blue"
            />
            <DashboardCard
              title="Present"
              value={attendanceStats.present}
              subtitle="Full shifts"
              icon={CalendarCheck2}
              tone="green"
            />
            <DashboardCard
              title="Half Day"
              value={attendanceStats.halfDay}
              subtitle="Partial shifts"
              icon={CalendarCheck2}
              tone="orange"
            />
            <DashboardCard
              title="Absent"
              value={attendanceStats.absent}
              subtitle="Absent entries"
              icon={CalendarCheck2}
              tone={attendanceStats.absent > 0 ? 'red' : 'slate'}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Attendance Distribution" subtitle="Present vs Half Day vs Absent">
              <CategoryDonutChart
                segments={[
                  { id: 'p', label: 'Present', value: attendanceStats.present, tone: 'green' },
                  { id: 'h', label: 'Half Day', value: attendanceStats.halfDay, tone: 'orange' },
                  { id: 'a', label: 'Absent', value: attendanceStats.absent, tone: 'red' },
                ]}
                centerLabel="Entries"
                centerValue={`${attendanceStats.total}`}
                formatSegmentValue={(s) => `${s.value} Days`}
              />
            </ChartCard>

            <ChartCard title="Office-Wise Attendance" subtitle="Mumbai vs Gujarat attendance breakdown">
              <div className="space-y-2.5 text-xs">
                {attendanceStats.byOffice.map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <span className="font-semibold">{o.office}</span>
                    <span>
                      Present: <strong>{o.present}</strong> • Half:{' '}
                      <strong>{o.halfDay}</strong> • Absent:{' '}
                      <strong>{o.absent}</strong>
                    </span>
                  </div>
                ))}
                {attendanceStats.byOffice.length === 0 && (
                  <p className="text-slate-500">No office attendance logged.</p>
                )}
              </div>
            </ChartCard>
          </div>

          <ResponsiveTable
            columns={[
              { key: 'name', label: 'Employee' },
              {
                key: 'role',
                label: 'Role',
                render: (r) => ROLE_META[r.role]?.shortLabel || r.role,
              },
              { key: 'office', label: 'Office' },
              { key: 'present', label: 'Present' },
              { key: 'halfDay', label: 'Half Day' },
              { key: 'absent', label: 'Absent' },
            ]}
            data={attendanceStats.byEmployee}
          />
        </div>
      )}

      {/* H. PROJECT CLOSURE REPORTS */}
      {activeTab === 'closure' && (
        <div className="space-y-6">
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <DashboardCard
              title="Awaiting Final Bill"
              value={
                closureReportRows.filter(
                  (r) =>
                    !r.evalInfo.isClosed &&
                    (r.closure?.finalBillStatus || 'Not Submitted') !== 'Received'
                ).length
              }
              subtitle="Final bill not yet settled"
              icon={FolderCheck}
              tone="orange"
            />
            <DashboardCard
              title="Awaiting Certificate"
              value={
                closureReportRows.filter(
                  (r) =>
                    !r.evalInfo.isClosed &&
                    (r.closure?.completionCertStatus || 'Pending') !== 'Received'
                ).length
              }
              subtitle="Completion Cert pending"
              icon={FolderCheck}
              tone="blue"
            />
            <DashboardCard
              title="With Outstanding"
              value={
                closureReportRows.filter((r) => r.evalInfo.totalOutstanding > 0).length
              }
              subtitle="Unpaid bill balance > ₹0"
              icon={IndianRupee}
              tone="red"
            />
            <DashboardCard
              title="Eligible / Closed"
              value={`${closureReportRows.filter((r) => r.evalInfo.isEligibleToClose && !r.evalInfo.isClosed).length} / ${closureReportRows.filter((r) => r.evalInfo.isClosed).length}`}
              subtitle="Ready vs Closed projects"
              icon={FolderCheck}
              tone="green"
            />
          </div>

          <ResponsiveTable
            columns={[
              {
                key: 'project',
                label: 'Project',
                render: (r) => r.project.name,
              },
              {
                key: 'finalBill',
                label: 'Final Bill',
                render: (r) => r.closure?.finalBillStatus || 'Not Submitted',
              },
              {
                key: 'cert',
                label: 'Completion Cert',
                render: (r) => r.closure?.completionCertStatus || 'Pending',
              },
              {
                key: 'outstanding',
                label: 'Outstanding',
                render: (r) => formatCurrencyCompactINR(r.evalInfo.totalOutstanding),
              },
              {
                key: 'status',
                label: 'Closure Status',
                render: (r) => (
                  <StatusBadge
                    label={r.evalInfo.statusLabel}
                    tone={
                      r.evalInfo.isClosed
                        ? 'green'
                        : r.evalInfo.isEligibleToClose
                          ? 'blue'
                          : 'orange'
                    }
                    size="xs"
                  />
                ),
              },
            ]}
            data={closureReportRows}
          />
        </div>
      )}
    </div>
  )
}
