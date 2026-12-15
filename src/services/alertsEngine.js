import { ROLES } from '../app/permissions.js'
import {
  evaluateProjectDelays,
  getMonthlyPhysicalTargetStatus,
  isEmdSettled,
  sanitizeMoney,
} from './calculations.js'
import { evaluateProjectClosure } from './operationsWorkflow.js'

/**
 * Generates deterministic, deduplicated alerts from current localStorage state.
 * Stable IDs prevent duplicate alerts across page refreshes.
 */
export function generateDynamicAlerts(
  store,
  getUserNameById,
  referenceDate = new Date()
) {
  const alerts = []
  const seenIds = new Set()
  const readSet = new Set(Array.isArray(store?.readAlertIds) ? store.readAlertIds : [])

  const today = new Date(referenceDate)
  today.setHours(0, 0, 0, 0)
  const todayISO = today.toISOString().slice(0, 10)
  const plus7 = new Date(today)
  plus7.setDate(today.getDate() + 7)
  const plus7ISO = plus7.toISOString().slice(0, 10)
  const plus14 = new Date(today)
  plus14.setDate(today.getDate() + 14)
  const plus14ISO = plus14.toISOString().slice(0, 10)

  const pushAlert = (alert) => {
    if (!alert?.id || seenIds.has(alert.id)) return
    seenIds.add(alert.id)
    alerts.push({
      ...alert,
      read: readSet.has(alert.id),
      createdAt: alert.createdAt || new Date().toISOString(),
    })
  }

  // 1 & 2. Tender new assignments, Won notices & deadlines approaching / overdue
  const linkedProjectTenderIds = new Set(
    (store?.projects || []).map((p) => p.tenderId).filter(Boolean)
  )

  for (const t of store?.tenders || []) {
    if (t.outcome === 'Won') {
      if (!linkedProjectTenderIds.has(t.id)) {
        pushAlert({
          id: `alt_tnd_won_${t.id}`,
          title: 'Tender Won — Action Ready',
          relatedRecord: t.referenceNo,
          message: `${t.title} marked Won by ${getUserNameById(t.updatedBy || t.assignedTo)}. Start checklist or create project.`,
          responsibleName: getUserNameById(t.assignedTo),
          assignedUserId: t.assignedTo,
          dueDate: null,
          severity: 'orange',
          targetRoles: [ROLES.ADMIN],
          relatedRoute: `/tenders/${t.id}`,
        })
      }
      continue
    }
    if (t.outcome === 'Lost') continue

    if (t.assignedTo && t.bidStage === 'Not Started') {
      pushAlert({
        id: `alt_tnd_new_${t.id}`,
        title: 'New Tender Assigned',
        relatedRecord: t.referenceNo,
        message: `${t.title} (${t.referenceNo}) assigned to you — submission pending.`,
        responsibleName: getUserNameById(t.assignedTo),
        assignedUserId: t.assignedTo,
        dueDate: t.deadlineDate || t.submissionDate || null,
        severity: 'orange',
        targetRoles: [ROLES.TENDER_PERSON],
        relatedRoute: `/tenders/${t.id}`,
      })
    }

    const due = t.deadlineDate || t.submissionDate
    if (!due) continue

    if (due < todayISO) {
      pushAlert({
        id: `alt_tnd_over_${t.id}`,
        title: 'Tender Deadline Overdue',
        relatedRecord: t.referenceNo,
        message: `${t.title} (${t.referenceNo}) passed deadline ${due} and is still ${t.outcome}.`,
        responsibleName: getUserNameById(t.assignedTo),
        assignedUserId: t.assignedTo,
        dueDate: due,
        severity: 'red',
        targetRoles: [ROLES.ADMIN, ROLES.TENDER_PERSON],
        relatedRoute: `/tenders/${t.id}`,
      })
    } else if (due <= plus7ISO) {
      pushAlert({
        id: `alt_tnd_due_${t.id}`,
        title: 'Tender Deadline Approaching',
        relatedRecord: t.referenceNo,
        message: `${t.title} (${t.referenceNo}) deadline is ${due} (${t.bidStage}).`,
        responsibleName: getUserNameById(t.assignedTo),
        assignedUserId: t.assignedTo,
        dueDate: due,
        severity: 'orange',
        targetRoles: [ROLES.ADMIN, ROLES.TENDER_PERSON],
        relatedRoute: `/tenders/${t.id}`,
      })
    }
  }

  // 3 & 4. EMD refund pending & follow-up due / overdue
  for (const e of store?.emd || []) {
    if (isEmdSettled(e)) continue
    const isOverdue = e.followUpDate && e.followUpDate < todayISO
    const isFollowUpDue = e.status === 'Follow-up Required' || (e.followUpDate && e.followUpDate <= plus7ISO)

    pushAlert({
      id: `alt_emd_${e.id}`,
      title: isOverdue
        ? 'EMD Follow-Up Overdue'
        : isFollowUpDue
          ? 'EMD Follow-Up Due'
          : 'EMD Refund Pending',
      relatedRecord: e.tenderRefNo,
      message: `${e.tenderTitle} — pending EMD refund (${e.status}).`,
      responsibleName: getUserNameById(e.assignedTo),
      assignedUserId: e.assignedTo,
      dueDate: e.followUpDate || null,
      severity: isOverdue ? 'red' : 'orange',
      targetRoles: [ROLES.ADMIN, ROLES.TENDER_PERSON],
      relatedRoute: '/emd',
    })
  }

  // 5 & 6. Post-Award Checklist pending & overdue items
  for (const chk of store?.checklists || []) {
    for (const item of chk.items || []) {
      if (item.status === 'Completed') continue
      const isOverdue = item.dueDate && item.dueDate < todayISO
      pushAlert({
        id: `alt_chki_${item.id}`,
        title: isOverdue
          ? 'Post-Award Checklist Item Overdue'
          : 'Post-Award Checklist Item Pending',
        relatedRecord: chk.title,
        message: `"${item.title}" for ${chk.title} is ${item.status}.`,
        responsibleName: getUserNameById(item.assignedTo),
        assignedUserId: item.assignedTo,
        dueDate: item.dueDate || null,
        severity: isOverdue ? 'red' : 'orange',
        targetRoles: [
          ROLES.ADMIN,
          ROLES.TENDER_PERSON,
          ROLES.ACCOUNTS_PERSON,
          ROLES.SITE_MANAGER,
        ],
        relatedRoute: '/checklists',
      })
    }
  }

  // 7, 8, 9, 10. Project deadline approaching, delayed, site update overdue, monthly target behind
  const projects = store?.projects || []
  const updates = store?.progressUpdates || []
  const bills = store?.bills || []
  const delayAlerts = evaluateProjectDelays(projects, updates, bills, referenceDate)

  for (const da of delayAlerts) {
    pushAlert({
      id: `alt_prj_delay_${da.project.id}`,
      title: 'Project Delayed / At Risk',
      relatedRecord: da.project.workOrderNo,
      message: `${da.project.name}: ${da.reasons.join(' • ')}`,
      responsibleName: getUserNameById(da.responsibleManagerId),
      assignedUserId: da.responsibleManagerId,
      dueDate: da.project.endDate || null,
      severity: da.severity,
      targetRoles: [ROLES.ADMIN, ROLES.SITE_MANAGER],
      relatedRoute: `/sites/${da.project.id}`,
    })
  }

  for (const p of projects) {
    if (p.status === 'Completed' || p.status === 'Closed' || p.status === 'Planning') continue
    if (p.endDate && p.endDate >= todayISO && p.endDate <= plus14ISO) {
      pushAlert({
        id: `alt_prj_due_${p.id}`,
        title: 'Project Deadline Approaching',
        relatedRecord: p.workOrderNo,
        message: `${p.name} scheduled end date is ${p.endDate}.`,
        responsibleName: getUserNameById(p.siteManagerId),
        assignedUserId: p.siteManagerId,
        dueDate: p.endDate,
        severity: 'orange',
        targetRoles: [ROLES.ADMIN, ROLES.SITE_MANAGER],
        relatedRoute: `/sites/${p.id}`,
      })
    }

    const physTarget = getMonthlyPhysicalTargetStatus(p, updates, todayISO.slice(0, 7))
    if (physTarget.status === 'Behind Target') {
      pushAlert({
        id: `alt_prj_tgt_${p.id}`,
        title: 'Monthly Physical Target Behind',
        relatedRecord: p.workOrderNo,
        message: `${p.name}: ${physTarget.actualPct}% vs ${physTarget.targetPct}% monthly target.`,
        responsibleName: getUserNameById(p.siteManagerId),
        assignedUserId: p.siteManagerId,
        dueDate: null,
        severity: 'orange',
        targetRoles: [ROLES.ADMIN, ROLES.SITE_MANAGER],
        relatedRoute: `/sites/${p.id}`,
      })
    }
  }

  // 11 & 12. Bill payment pending & partial payment outstanding
  for (const b of bills) {
    const balance = Math.max(0, sanitizeMoney(b.amount) - sanitizeMoney(b.receivedAmount))
    if (balance <= 0) continue
    const proj = projects.find((p) => p.id === b.projectId)
    pushAlert({
      id: `alt_bill_${b.id}`,
      title:
        b.status === 'Partial'
          ? 'Partial Bill Payment Outstanding'
          : 'Bill Payment Pending',
      relatedRecord: b.billNo,
      message: `${b.billNo} (${proj?.name || b.projectId}) has ₹${balance.toLocaleString('en-IN')} outstanding.`,
      responsibleName: 'Accounts Team',
      assignedUserId: null,
      dueDate: b.billDate || null,
      severity: b.status === 'Partial' ? 'orange' : 'red',
      targetRoles: [ROLES.ADMIN, ROLES.ACCOUNTS_PERSON],
      relatedRoute: `/accounts/bills/${b.id}`,
    })
  }

  // 13 & 14. Final bill pending & Completion Certificate pending
  for (const p of projects) {
    if (p.status !== 'Completed' && p.physicalProgress < 90) continue
    const closure = (store?.closures || []).find((c) => c.projectId === p.id) || null
    const evalCls = evaluateProjectClosure(p, closure, bills)
    if (!evalCls.isClosed && evalCls.missingReasons.length > 0) {
      const respId = closure?.responsibleUserId || p.siteManagerId
      pushAlert({
        id: `alt_cls_${p.id}`,
        title: 'Closure / Final Bill / Certificate Pending',
        relatedRecord: p.workOrderNo,
        message: `${p.name}: ${evalCls.missingReasons.join(' ')}`,
        responsibleName: getUserNameById(respId),
        assignedUserId: null,
        dueDate: p.endDate || null,
        severity: 'orange',
        targetRoles: [ROLES.ADMIN, ROLES.ACCOUNTS_PERSON],
        relatedRoute: '/closure',
      })
    }
  }

  // 15. Attendance check for today
  const hasTodayAttendance = (store?.attendance || []).some(
    (a) => a.date === todayISO
  )
  if (!hasTodayAttendance) {
    pushAlert({
      id: `alt_att_${todayISO}`,
      title: 'Today’s Attendance Not Recorded',
      relatedRecord: todayISO,
      message: `No attendance entries have been logged yet for ${todayISO}.`,
      responsibleName: 'Admin / Site Managers',
      assignedUserId: null,
      dueDate: todayISO,
      severity: 'orange',
      targetRoles: [ROLES.ADMIN, ROLES.SITE_MANAGER],
      relatedRoute: '/attendance',
    })
  }

  return alerts.sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1
    if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1
    return 0
  })
}
