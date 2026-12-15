import { ROLES } from '../app/permissions.js'
import { sanitizeMoney } from './calculations.js'
import { generateId } from './storage.js'

export const PAYMENT_METHODS = [
  'RTGS / NEFT',
  'Cheque',
  'Demand Draft (DD)',
  'UPI',
  'Other',
]

export const FINAL_BILL_STATUSES = [
  'Not Submitted',
  'Submitted',
  'Partially Received',
  'Received',
]

export const CERT_STATUSES = ['Pending', 'Submitted', 'Received']

export const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Half Day']

function buildActivityLog({ action, actor, relatedRecord, description }) {
  return {
    id: generateId('act'),
    action,
    userId: actor?.id || 'system',
    userName: actor?.name || 'System',
    role: actor?.role || 'system',
    timestamp: new Date().toISOString(),
    relatedRecord: relatedRecord || '—',
    description: description || '',
  }
}

export function deriveBillStatus(amount, receivedAmount) {
  const total = sanitizeMoney(amount)
  const received = sanitizeMoney(receivedAmount)
  if (total > 0 && received >= total) return 'Received'
  if (received > 0) return 'Partial'
  return 'Pending'
}

export function validateBillInput(data, existingBill = null) {
  const errors = {}
  if (!String(data.billNo || '').trim()) {
    errors.billNo = 'Bill number is required.'
  }
  if (!data.projectId) {
    errors.projectId = 'Please select a project.'
  }
  if (!data.billDate) {
    errors.billDate = 'Bill date is required.'
  }
  const amount = Number(data.amount)
  if (data.amount === '' || Number.isNaN(amount) || amount <= 0) {
    errors.amount = 'Bill amount must be greater than ₹0.'
  } else if (existingBill && amount < sanitizeMoney(existingBill.receivedAmount)) {
    errors.amount = `Bill amount cannot be less than already received ₹${sanitizeMoney(existingBill.receivedAmount).toLocaleString('en-IN')}.`
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function applyCreateBill(store, payload, actor) {
  const now = new Date().toISOString()
  const amount = sanitizeMoney(payload.amount)
  const bill = {
    id: generateId('bil'),
    billNo: String(payload.billNo || '').trim(),
    projectId: payload.projectId,
    billDate: payload.billDate,
    amount,
    receivedAmount: 0,
    status: 'Pending',
    isFinalBill: Boolean(payload.isFinalBill),
    description: String(payload.description || '').trim(),
    notes: String(payload.notes || '').trim(),
    createdBy: actor?.name || 'Accounts Team',
    createdAt: now,
    history: [
      {
        id: generateId('bh'),
        timestamp: now,
        userName: actor?.name || 'System',
        action: 'Bill Created',
        details: `Created bill ${String(payload.billNo || '').trim()} for ₹${amount.toLocaleString('en-IN')}.`,
      },
    ],
  }

  const logEntry = buildActivityLog({
    action: bill.isFinalBill ? 'Final Bill Created' : 'Bill Created',
    actor,
    relatedRecord: bill.billNo,
    description: `Created bill of ₹${amount.toLocaleString('en-IN')}.`,
  })

  return {
    bill,
    nextStore: {
      ...store,
      bills: [bill, ...(store.bills || [])],
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applyUpdateBill(store, billId, patch, actor) {
  const existing = (store.bills || []).find((b) => b.id === billId)
  if (!existing) return { bill: null, nextStore: store }

  const now = new Date().toISOString()
  const nextAmount = sanitizeMoney(patch.amount ?? existing.amount)
  const received = sanitizeMoney(existing.receivedAmount)
  const nextStatus = deriveBillStatus(nextAmount, received)

  const updated = {
    ...existing,
    ...patch,
    billNo: String((patch.billNo ?? existing.billNo) || '').trim(),
    description: String((patch.description ?? existing.description) || '').trim(),
    notes: String((patch.notes ?? existing.notes) || '').trim(),
    amount: nextAmount,
    status: nextStatus,
    updatedAt: now,
    history: [
      {
        id: generateId('bh'),
        timestamp: now,
        userName: actor?.name || 'System',
        action: 'Bill Updated',
        details: `Updated bill details (Amount: ₹${nextAmount.toLocaleString('en-IN')}, Status: ${nextStatus}).`,
      },
      ...(existing.history || []),
    ],
  }

  const logEntry = buildActivityLog({
    action: 'Bill Updated',
    actor,
    relatedRecord: updated.billNo,
    description: `Updated bill ${updated.billNo} (₹${nextAmount.toLocaleString('en-IN')}).`,
  })

  return {
    bill: updated,
    nextStore: {
      ...store,
      bills: (store.bills || []).map((b) => (b.id === billId ? updated : b)),
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function validatePaymentInput(data, bill) {
  const errors = {}
  if (!bill) {
    return { valid: false, errors: { billId: 'Linked bill not found.' } }
  }

  const amount = Number(data.amount)
  const balance = Math.max(
    0,
    sanitizeMoney(bill.amount) - sanitizeMoney(bill.receivedAmount)
  )

  if (data.amount === '' || Number.isNaN(amount) || amount <= 0) {
    errors.amount = 'Payment amount must be greater than ₹0.'
  } else if (amount > balance) {
    errors.amount = `Payment cannot exceed remaining bill balance (₹${balance.toLocaleString('en-IN')}).`
  }

  if (!data.date) {
    errors.date = 'Received date is required.'
  }
  if (!String(data.referenceNo || '').trim()) {
    errors.referenceNo = 'Payment reference / UTR number is required.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function applyRecordPayment(store, payload, actor) {
  const bill = (store.bills || []).find((b) => b.id === payload.billId)
  const check = validatePaymentInput(payload, bill)
  if (!check.valid) {
    return { ok: false, errors: check.errors, nextStore: store }
  }

  const now = new Date().toISOString()
  const amount = sanitizeMoney(payload.amount)

  const payment = {
    id: generateId('pay'),
    billId: bill.id,
    projectId: bill.projectId,
    amount,
    date: payload.date,
    referenceNo: String(payload.referenceNo || '').trim(),
    method: payload.method || 'RTGS / NEFT',
    notes: String(payload.notes || '').trim(),
    recordedBy: actor?.id || 'system',
    recordedByName: actor?.name || 'System',
    isReversed: false,
    createdAt: now,
  }

  const nextPayments = [payment, ...(store.payments || [])]
  const activeForBill = nextPayments.filter(
    (p) => p.billId === bill.id && !p.isReversed
  )
  const totalReceived = activeForBill.reduce(
    (sum, p) => sum + sanitizeMoney(p.amount),
    0
  )
  const nextStatus = deriveBillStatus(bill.amount, totalReceived)
  const balance = Math.max(0, sanitizeMoney(bill.amount) - totalReceived)

  const updatedBill = {
    ...bill,
    receivedAmount: totalReceived,
    status: nextStatus,
    updatedAt: now,
    history: [
      {
        id: generateId('bh'),
        timestamp: now,
        userName: actor?.name || 'System',
        action:
          nextStatus === 'Received'
            ? 'Full Payment Received'
            : 'Partial Payment Recorded',
        details: `Recorded ₹${amount.toLocaleString('en-IN')} (${payment.referenceNo}). Balance: ₹${balance.toLocaleString('en-IN')}.`,
      },
      ...(bill.history || []),
    ],
  }

  const logEntry = buildActivityLog({
    action:
      nextStatus === 'Received'
        ? 'Bill Payment Received'
        : 'Partial Payment Recorded',
    actor,
    relatedRecord: bill.billNo,
    description: `Recorded ₹${amount.toLocaleString('en-IN')} (${payment.referenceNo}) against ${bill.billNo}.`,
  })

  return {
    ok: true,
    payment,
    bill: updatedBill,
    nextStore: {
      ...store,
      bills: (store.bills || []).map((b) => (b.id === bill.id ? updatedBill : b)),
      payments: nextPayments,
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applyReversePayment(store, paymentId, reason, actor) {
  const payment = (store.payments || []).find((p) => p.id === paymentId)
  if (!payment || payment.isReversed) {
    return { ok: false, error: 'Payment not found or already reversed.', nextStore: store }
  }

  const reasonText = String(reason || '').trim()
  if (!reasonText) {
    return { ok: false, error: 'Please provide an audit reason for reversing this payment.', nextStore: store }
  }

  const now = new Date().toISOString()
  const nextPayments = (store.payments || []).map((p) =>
    p.id === paymentId
      ? {
          ...p,
          isReversed: true,
          reversalReason: reasonText,
          reversedAt: now,
          reversedBy: actor?.name || 'System',
        }
      : p
  )

  const bill = (store.bills || []).find((b) => b.id === payment.billId)
  let nextBills = store.bills || []

  if (bill) {
    const activeForBill = nextPayments.filter(
      (p) => p.billId === bill.id && !p.isReversed
    )
    const totalReceived = activeForBill.reduce(
      (sum, p) => sum + sanitizeMoney(p.amount),
      0
    )
    const nextStatus = deriveBillStatus(bill.amount, totalReceived)

    const updatedBill = {
      ...bill,
      receivedAmount: totalReceived,
      status: nextStatus,
      updatedAt: now,
      history: [
        {
          id: generateId('bh'),
          timestamp: now,
          userName: actor?.name || 'System',
          action: 'Payment Reversed (Audit Trail)',
          details: `Reversed ₹${sanitizeMoney(payment.amount).toLocaleString('en-IN')} (${payment.referenceNo}). Reason: ${reasonText}`,
        },
        ...(bill.history || []),
      ],
    }
    nextBills = nextBills.map((b) => (b.id === bill.id ? updatedBill : b))
  }

  const logEntry = buildActivityLog({
    action: 'Payment Reversed',
    actor,
    relatedRecord: bill?.billNo || payment.referenceNo,
    description: `Reversed ₹${sanitizeMoney(payment.amount).toLocaleString('en-IN')} (${reasonText}).`,
  })

  return {
    ok: true,
    nextStore: {
      ...store,
      bills: nextBills,
      payments: nextPayments,
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function evaluateProjectClosure(project, closure, bills = []) {
  const projectBills = bills.filter((b) => b.projectId === project?.id)
  const finalBills = projectBills.filter((b) => b.isFinalBill)
  const otherBills = projectBills.filter((b) => !b.isFinalBill)

  const finalBillOutstanding = finalBills.reduce(
    (s, b) => s + Math.max(0, sanitizeMoney(b.amount) - sanitizeMoney(b.receivedAmount)),
    0
  )
  const otherOutstanding = otherBills.reduce(
    (s, b) => s + Math.max(0, sanitizeMoney(b.amount) - sanitizeMoney(b.receivedAmount)),
    0
  )
  const totalOutstanding = finalBillOutstanding + otherOutstanding

  const finalBillRequired = closure ? closure.finalBillRequired !== false : true
  const finalBillStatus = closure?.finalBillStatus || 'Not Submitted'
  const certStatus = closure?.completionCertStatus || 'Pending'

  const missingReasons = []

  if (finalBillRequired) {
    if (finalBillStatus === 'Not Submitted') {
      missingReasons.push('Final Bill has not been submitted yet.')
    } else if (finalBillStatus !== 'Received') {
      missingReasons.push(`Final Bill status is "${finalBillStatus}" (must be Received).`)
    }
  }

  if (certStatus !== 'Received') {
    missingReasons.push(`Completion Certificate is "${certStatus}" (must be Received).`)
  }

  if (totalOutstanding > 0) {
    missingReasons.push(
      `Outstanding bill balance of ₹${totalOutstanding.toLocaleString('en-IN')} remains.`
    )
  }

  const isClosed =
    closure?.closureStatus === 'Closed' || project?.status === 'Closed'
  const isEligibleToClose = missingReasons.length === 0

  const statusLabel = isClosed
    ? 'Closed'
    : isEligibleToClose
      ? 'Ready for Closure'
      : 'Closure Pending'

  return {
    isClosed,
    isEligibleToClose,
    missingReasons,
    totalOutstanding,
    finalBillOutstanding,
    otherOutstanding,
    statusLabel,
  }
}

export function applyUpsertClosure(store, projectId, patch, actor) {
  const existing = (store.closures || []).find((c) => c.projectId === projectId)
  const project = (store.projects || []).find((p) => p.id === projectId)
  if (!project) return store

  const now = new Date().toISOString()
  let nextClosures

  if (existing) {
    const updated = {
      ...existing,
      ...patch,
      updatedAt: now,
    }
    nextClosures = (store.closures || []).map((c) =>
      c.projectId === projectId ? updated : c
    )
  } else {
    const created = {
      id: generateId('cls'),
      projectId,
      finalBillRequired: true,
      finalBillNo: '',
      finalBillStatus: 'Not Submitted',
      finalBillAmount: 0,
      finalBillSubmittedDate: null,
      finalBillNotes: '',
      completionCertStatus: 'Pending',
      completionCertRef: '',
      completionCertSubmittedDate: null,
      completionCertDate: null,
      completionCertNotes: '',
      closureStatus: 'Closure Pending',
      responsibleUserId: project.siteManagerId || '',
      notes: '',
      ...patch,
      createdAt: now,
    }
    nextClosures = [created, ...(store.closures || [])]
  }

  const logEntry = buildActivityLog({
    action: 'Closure Record Updated',
    actor,
    relatedRecord: project.workOrderNo,
    description: `Updated closure details for "${project.name}".`,
  })

  return {
    ...store,
    closures: nextClosures,
    activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
  }
}

export function applyCloseProject(store, projectId, actor) {
  const project = (store.projects || []).find((p) => p.id === projectId)
  const closure = (store.closures || []).find((c) => c.projectId === projectId) || null
  if (!project) {
    return { ok: false, error: 'Project not found.', nextStore: store }
  }

  const evaluation = evaluateProjectClosure(project, closure, store.bills || [])
  if (!evaluation.isEligibleToClose) {
    return {
      ok: false,
      error: `Cannot close project yet: ${evaluation.missingReasons.join(' ')}`,
      nextStore: store,
    }
  }

  const now = new Date().toISOString()
  const baseStore = applyUpsertClosure(
    store,
    projectId,
    {
      closureStatus: 'Closed',
      closedAt: now,
      closedBy: actor?.name || 'Admin',
    },
    actor
  )

  const nextProjects = (baseStore.projects || []).map((p) =>
    p.id === projectId ? { ...p, status: 'Closed', updatedAt: now } : p
  )

  const logEntry = buildActivityLog({
    action: 'Project Closed',
    actor,
    relatedRecord: project.workOrderNo,
    description: `Approved and marked "${project.name}" as Closed.`,
  })

  return {
    ok: true,
    nextStore: {
      ...baseStore,
      projects: nextProjects,
      activityLogs: [logEntry, ...(baseStore.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applyMarkAttendance(store, payload, actor) {
  const employee = (store.employees || []).find((e) => e.id === payload.employeeId)
  if (!employee) {
    return { ok: false, error: 'Please select a valid employee.', nextStore: store }
  }
  if (!payload.date) {
    return { ok: false, error: 'Attendance date is required.', nextStore: store }
  }

  const existing = (store.attendance || []).find(
    (a) => a.employeeId === payload.employeeId && a.date === payload.date
  )
  const now = new Date().toISOString()

  if (existing) {
    const updated = {
      ...existing,
      status: payload.status || existing.status,
      office: payload.office || employee.office,
      projectId: payload.projectId || null,
      notes: String(payload.notes || '').trim(),
      recordedBy: actor?.name || 'System',
      updatedAt: now,
    }
    const logEntry = buildActivityLog({
      action: 'Attendance Updated',
      actor,
      relatedRecord: employee.name,
      description: `${employee.name} marked ${updated.status} for ${payload.date}.`,
    })
    return {
      ok: true,
      record: updated,
      nextStore: {
        ...store,
        attendance: (store.attendance || []).map((a) =>
          a.id === existing.id ? updated : a
        ),
        activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
      },
    }
  }

  const record = {
    id: generateId('att'),
    employeeId: employee.id,
    employeeName: employee.name,
    role: employee.role,
    office: payload.office || employee.office,
    projectId: payload.projectId || null,
    date: payload.date,
    status: payload.status || 'Present',
    notes: String(payload.notes || '').trim(),
    recordedBy: actor?.name || 'System',
    createdAt: now,
  }

  const logEntry = buildActivityLog({
    action: 'Attendance Marked',
    actor,
    relatedRecord: employee.name,
    description: `${employee.name} marked ${record.status} on ${record.date}.`,
  })

  return {
    ok: true,
    record,
    nextStore: {
      ...store,
      attendance: [record, ...(store.attendance || [])],
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function validateEmployeeInput(data, existingUsers = [], editingEmployee = null) {
  const errors = {}
  if (!String(data.name || '').trim()) {
    errors.name = 'Full name is required.'
  }
  if (!data.role) {
    errors.role = 'Role is required.'
  }
  if (!data.office) {
    errors.office = 'Office / region is required.'
  }
  if (data.createLogin && !editingEmployee?.userId) {
    const uname = String(data.username || '').trim().toLowerCase()
    if (!uname) errors.username = 'Username is required for login access.'
    else if (existingUsers.some((u) => u.username.toLowerCase() === uname)) {
      errors.username = 'Username is already taken.'
    }
    if (!String(data.password || '').trim()) {
      errors.password = 'Password is required for login access.'
    }
  }
  return { valid: Object.keys(errors).length === 0, errors }
}

export function applyCreateEmployee(store, payload, actor) {
  const now = new Date().toISOString()
  let nextUsers = [...(store.users || [])]
  let userId = null

  if (payload.createLogin && payload.username && payload.password) {
    userId = generateId('usr')
    nextUsers = [
      ...nextUsers,
      {
        id: userId,
        name: String(payload.name || '').trim(),
        username: String(payload.username || '').trim().toLowerCase(),
        password: String(payload.password || ''),
        role: payload.role,
        office: payload.office,
        designation:
          String(payload.designation || '').trim() ||
          payload.role.replace('_', ' '),
        active: true,
      },
    ]
  }

  const employee = {
    id: generateId('emp'),
    userId,
    name: String(payload.name || '').trim(),
    email: String(payload.email || '').trim(),
    phone: String(payload.phone || '').trim(),
    role: payload.role,
    office: payload.office,
    designation: String(payload.designation || '').trim() || 'Staff Member',
    active: true,
    joiningDate: payload.joiningDate || now.slice(0, 10),
    notes: String(payload.notes || '').trim(),
    createdAt: now,
  }

  const logEntry = buildActivityLog({
    action: 'Employee Added',
    actor,
    relatedRecord: employee.name,
    description: `Added ${employee.name} (${employee.role}, ${employee.office}).`,
  })

  return {
    employee,
    nextStore: {
      ...store,
      users: nextUsers,
      employees: [employee, ...(store.employees || [])],
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applyUpdateEmployee(store, empId, patch, actor) {
  const existing = (store.employees || []).find((e) => e.id === empId)
  if (!existing) return store

  const now = new Date().toISOString()
  const updated = {
    ...existing,
    ...patch,
    name: String((patch.name ?? existing.name) || '').trim(),
    email: String((patch.email ?? existing.email) || '').trim(),
    phone: String((patch.phone ?? existing.phone) || '').trim(),
    designation: String((patch.designation ?? existing.designation) || '').trim(),
    notes: String((patch.notes ?? existing.notes) || '').trim(),
    updatedAt: now,
  }

  let nextUsers = store.users || []
  if (existing.userId) {
    nextUsers = nextUsers.map((u) =>
      u.id === existing.userId
        ? {
            ...u,
            name: updated.name,
            role: updated.role,
            office: updated.office,
            designation: updated.designation,
          }
        : u
    )
  }

  const logEntry = buildActivityLog({
    action: 'Employee Updated',
    actor,
    relatedRecord: updated.name,
    description: `Updated profile for ${updated.name} (${updated.role}, ${updated.office}).`,
  })

  return {
    ...store,
    users: nextUsers,
    employees: (store.employees || []).map((e) => (e.id === empId ? updated : e)),
    activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
  }
}

export function applyToggleEmployeeActive(store, empId, nextActive, actor) {
  const existing = (store.employees || []).find((e) => e.id === empId)
  if (!existing) return store

  const now = new Date().toISOString()
  const updatedEmp = { ...existing, active: Boolean(nextActive), updatedAt: now }

  let nextUsers = store.users || []
  if (existing.userId) {
    nextUsers = nextUsers.map((u) =>
      u.id === existing.userId ? { ...u, active: Boolean(nextActive) } : u
    )
  }

  const logEntry = buildActivityLog({
    action: nextActive ? 'Employee Reactivated' : 'Employee Deactivated',
    actor,
    relatedRecord: existing.name,
    description: `${existing.name} marked ${nextActive ? 'Active' : 'Inactive'}. Historical records preserved.`,
  })

  return {
    ...store,
    users: nextUsers,
    employees: (store.employees || []).map((e) => (e.id === empId ? updatedEmp : e)),
    activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
  }
}

export function applyReassignEmployeeWork(store, fromUserId, toUserId, actor) {
  if (!fromUserId || !toUserId || fromUserId === toUserId) return store

  const toUser = (store.users || []).find((u) => u.id === toUserId)
  const fromUser = (store.users || []).find((u) => u.id === fromUserId)
  if (!toUser) return store

  const nextTenders = (store.tenders || []).map((t) =>
    t.assignedTo === fromUserId && t.outcome === 'In Process'
      ? { ...t, assignedTo: toUserId }
      : t
  )

  const nextEmd = (store.emd || []).map((e) =>
    e.assignedTo === fromUserId && e.status !== 'Received'
      ? { ...e, assignedTo: toUserId }
      : e
  )

  const nextProjects = (store.projects || []).map((p) =>
    p.siteManagerId === fromUserId && p.status !== 'Closed'
      ? { ...p, siteManagerId: toUserId }
      : p
  )

  const nextChecklists = (store.checklists || []).map((c) => ({
    ...c,
    items: (c.items || []).map((ci) =>
      ci.assignedTo === fromUserId && ci.status !== 'Completed'
        ? { ...ci, assignedTo: toUserId }
        : ci
    ),
  }))

  const logEntry = buildActivityLog({
    action: 'Pending Work Reassigned',
    actor,
    relatedRecord: toUser.name,
    description: `Reassigned open assignments from ${fromUser?.name || fromUserId} to ${toUser.name}.`,
  })

  return {
    ...store,
    tenders: nextTenders,
    emd: nextEmd,
    projects: nextProjects,
    checklists: nextChecklists,
    activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
  }
}
