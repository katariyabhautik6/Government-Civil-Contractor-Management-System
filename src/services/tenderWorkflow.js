import { ROLES } from '../app/permissions.js'
import { sanitizeMoney } from './calculations.js'
import { DEFAULT_CHECKLIST_TEMPLATE } from './seedData.js'
import { generateId } from './storage.js'

export const BID_STAGES = [
  'Not Started',
  'Submitted',
  'Technical Bid Open',
  'Financial Bid Open',
]

export const TENDER_OUTCOMES = ['In Process', 'Won', 'Lost']

export const EMD_STATUSES = [
  'Pending',
  'Follow-up Required',
  'Partially Received',
  'Received',
]

export const CHECKLIST_STATUSES = ['Pending', 'In Progress', 'Completed']

export function validateTenderInput(data, options = {}) {
  const errors = {}
  const allowUnassigned = Boolean(options.allowUnassigned)
  if (!String(data.title || '').trim()) {
    errors.title = 'Tender name is required.'
  }
  if (!String(data.referenceNo || '').trim()) {
    errors.referenceNo = 'Tender reference number is required.'
  }
  if (!allowUnassigned && !String(data.assignedTo || '').trim()) {
    errors.assignedTo = 'Please assign a Tender Person.'
  }
  if (Number(data.estimatedValue) < 0 || Number.isNaN(Number(data.estimatedValue))) {
    errors.estimatedValue = 'Estimated value cannot be negative.'
  }
  if (Number(data.emdAmount) < 0 || Number.isNaN(Number(data.emdAmount))) {
    errors.emdAmount = 'EMD amount cannot be negative.'
  }
  if (Number(data.expenses) < 0 || Number.isNaN(Number(data.expenses))) {
    errors.expenses = 'Expenses cannot be negative.'
  }
  if (!data.submissionDate) {
    errors.submissionDate = 'Submission date is required.'
  }
  if (data.submissionDate && data.deadlineDate && data.submissionDate > data.deadlineDate) {
    errors.deadlineDate = 'Deadline date cannot be earlier than submission date.'
  }

  // Contradictory Bid Stage vs Outcome rules
  const stage = data.bidStage || 'Not Started'
  const outcome = data.outcome || 'In Process'
  if (
    (stage === 'Not Started' || stage === 'Submitted') &&
    (outcome === 'Won' || outcome === 'Lost')
  ) {
    errors.outcome =
      `A tender in "${stage}" stage cannot be marked Won or Lost. Advance the bid stage first.`
  }
  if (outcome === 'Won' && stage !== 'Financial Bid Open') {
    errors.outcome =
      'Tender can only be marked "Won" after reaching "Financial Bid Open" stage.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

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

function createLinkedEmdRecord(tender, actor) {
  const now = new Date().toISOString()
  return {
    id: generateId('emd'),
    tenderId: tender.id,
    tenderTitle: tender.title,
    tenderRefNo: tender.referenceNo,
    emdAmount: sanitizeMoney(tender.emdAmount),
    emdRefNo: tender.emdRefNo || 'N/A',
    assignedTo: tender.assignedTo,
    status: 'Pending',
    followUpDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    notes: 'Auto-created from Lost tender. Follow up with department accounts.',
    refundReceivedDate: null,
    refundedAmount: 0,
    refundEntries: [],
    createdAt: now,
    history: [
      {
        id: generateId('emdh'),
        timestamp: now,
        userName: actor?.name || 'System',
        action: 'Recovery Created',
        details: `Auto-created when tender ${tender.referenceNo} was marked Lost.`,
      },
    ],
  }
}

export function applyCreateTender(store, payload, actor, getUserNameById) {
  const now = new Date().toISOString()
  const title = String(payload.title || payload.tenderName || '').trim()
  const referenceNo = String(payload.referenceNo || payload.referenceNumber || '').trim()
  const emdRefNo = String(payload.emdRefNo || payload.emdReference || '').trim()
  const deadlineDate = payload.deadlineDate || payload.deadline || payload.submissionDate
  const bidStage = payload.bidStage || 'Not Started'
  const outcome = payload.outcome || 'In Process'
  const initialHistory = [
    {
      id: generateId('th'),
      timestamp: now,
      userName: actor?.name || 'System',
      action: 'Tender Created',
      details: `Assigned to ${getUserNameById(payload.assignedTo)} (${bidStage}).`,
    },
  ]

  const tender = {
    id: generateId('tnd'),
    title,
    tenderName: title,
    department: String(payload.department || '').trim(),
    description: String(payload.description || '').trim(),
    referenceNo,
    referenceNumber: referenceNo,
    location: String(payload.location || '').trim(),
    office: payload.office || 'Mumbai',
    category: payload.category || 'Road',
    estimatedValue: sanitizeMoney(payload.estimatedValue),
    emdAmount: sanitizeMoney(payload.emdAmount),
    emdRefNo,
    emdReference: emdRefNo,
    expenses: sanitizeMoney(payload.expenses),
    submissionDate: payload.submissionDate,
    deadlineDate,
    deadline: deadlineDate,
    assignedTo: payload.assignedTo || '',
    assignedAt: payload.assignedTo ? now : null,
    createdBy: actor?.id || 'system',
    createdByName: actor?.name || 'Admin',
    updatedBy: actor?.id || 'system',
    updatedByName: actor?.name || 'Admin',
    bidStage,
    outcome,
    result: outcome,
    notes: String(payload.notes || '').trim(),
    createdAt: now,
    updatedAt: now,
    history: initialHistory,
    activityHistory: initialHistory,
  }

  let nextEmd = [...(store.emd || [])]
  let nextNotifications = [...(store.notifications || [])]
  const logs = [
    buildActivityLog({
      action: 'Tender Created',
      actor,
      relatedRecord: tender.referenceNo,
      description: `Created tender "${tender.title}" assigned to ${getUserNameById(tender.assignedTo)}.`,
    }),
  ]

  if (tender.assignedTo) {
    nextNotifications = [
      {
        id: generateId('ntf'),
        type: 'tender_assigned',
        severity: 'orange',
        title: 'New Tender Assigned',
        message: `${tender.title} (${tender.referenceNo}) assigned by ${actor?.name || 'Admin'}.`,
        responsibleName: getUserNameById(tender.assignedTo),
        assignedUserId: tender.assignedTo,
        targetRoles: [ROLES.TENDER_PERSON],
        relatedRoute: `/tenders/${tender.id}`,
        createdAt: now,
        read: false,
      },
      ...nextNotifications,
    ]
  }

  if (tender.outcome === 'Lost' && tender.emdAmount > 0) {
    const emdRecord = createLinkedEmdRecord(tender, actor)
    nextEmd = [emdRecord, ...nextEmd]
    nextNotifications = [
      {
        id: generateId('ntf'),
        type: 'emd_pending',
        severity: 'red',
        title: 'New EMD Refund Task',
        message: `${tender.title} marked Lost — recover EMD for ${tender.referenceNo}.`,
        responsibleName: getUserNameById(tender.assignedTo),
        assignedUserId: tender.assignedTo,
        targetRoles: [ROLES.ADMIN, ROLES.TENDER_PERSON],
        relatedRoute: '/emd',
        createdAt: now,
        read: false,
      },
      ...nextNotifications,
    ]
  }

  return {
    tender,
    nextStore: {
      ...store,
      tenders: [tender, ...(store.tenders || [])],
      emd: nextEmd,
      notifications: nextNotifications,
      activityLogs: [...logs, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applyUpdateTender(store, tenderId, patch, actor, getUserNameById) {
  const existing = (store.tenders || []).find((t) => t.id === tenderId)
  if (!existing) return { nextStore: store, tender: null }

  const now = new Date().toISOString()
  const nextTitle = String((patch.title ?? patch.tenderName ?? existing.title) || '').trim()
  const nextRef = String((patch.referenceNo ?? patch.referenceNumber ?? existing.referenceNo) || '').trim()
  const nextEmdRef = String((patch.emdRefNo ?? patch.emdReference ?? existing.emdRefNo) || '').trim()
  const nextDeadline =
    patch.deadlineDate ?? patch.deadline ?? existing.deadlineDate ?? existing.submissionDate
  const nextOutcome = patch.outcome ?? patch.result ?? existing.outcome
  const nextAssignedTo =
    patch.assignedTo !== undefined ? patch.assignedTo : existing.assignedTo

  const updatedTender = {
    ...existing,
    ...patch,
    title: nextTitle,
    tenderName: nextTitle,
    department: String((patch.department ?? existing.department) || '').trim(),
    description: String((patch.description ?? existing.description) || '').trim(),
    referenceNo: nextRef,
    referenceNumber: nextRef,
    location: String((patch.location ?? existing.location) || '').trim(),
    emdRefNo: nextEmdRef,
    emdReference: nextEmdRef,
    deadlineDate: nextDeadline,
    deadline: nextDeadline,
    assignedTo: nextAssignedTo,
    assignedAt:
      nextAssignedTo && nextAssignedTo !== existing.assignedTo
        ? now
        : existing.assignedAt || existing.createdAt,
    outcome: nextOutcome,
    result: nextOutcome,
    notes: String((patch.notes ?? existing.notes) || '').trim(),
    estimatedValue: sanitizeMoney(patch.estimatedValue ?? existing.estimatedValue),
    emdAmount: sanitizeMoney(patch.emdAmount ?? existing.emdAmount),
    expenses: sanitizeMoney(patch.expenses ?? existing.expenses),
    updatedBy: actor?.id || existing.updatedBy || 'system',
    updatedByName: actor?.name || existing.updatedByName || 'System',
    updatedAt: now,
  }

  const changes = []
  if (existing.bidStage !== updatedTender.bidStage) {
    changes.push(`Stage: ${existing.bidStage} → ${updatedTender.bidStage}`)
  }
  if (existing.outcome !== updatedTender.outcome) {
    changes.push(`Result: ${existing.outcome} → ${updatedTender.outcome}`)
  }
  if (existing.assignedTo !== updatedTender.assignedTo) {
    changes.push(
      updatedTender.assignedTo
        ? `Assigned: ${getUserNameById(updatedTender.assignedTo)}`
        : 'Unassigned by Admin'
    )
  }
  if (existing.emdAmount !== updatedTender.emdAmount || existing.emdRefNo !== updatedTender.emdRefNo) {
    changes.push(`EMD updated (₹${updatedTender.emdAmount.toLocaleString('en-IN')})`)
  }
  if (existing.expenses !== updatedTender.expenses) {
    changes.push(`Expenses: ₹${updatedTender.expenses.toLocaleString('en-IN')}`)
  }
  if (existing.notes !== updatedTender.notes && updatedTender.notes) {
    changes.push('Notes updated')
  }

  const historyEntry = {
    id: generateId('th'),
    timestamp: now,
    userName: actor?.name || 'System',
    action: changes.length ? 'Tender Updated' : 'Details Edited',
    details: changes.join(' • ') || 'Updated tender record fields.',
  }
  const nextHistory = [historyEntry, ...(existing.history || [])]
  updatedTender.history = nextHistory
  updatedTender.activityHistory = nextHistory

  let nextEmd = [...(store.emd || [])]
  let nextNotifications = [...(store.notifications || [])]
  let emdCreated = false

  if (updatedTender.outcome === 'Lost' && updatedTender.emdAmount > 0) {
    const existingEmdIndex = nextEmd.findIndex((e) => e.tenderId === tenderId)
    if (existingEmdIndex === -1) {
      const createdEmd = createLinkedEmdRecord(updatedTender, actor)
      nextEmd = [createdEmd, ...nextEmd]
      emdCreated = true
      nextNotifications = [
        {
          id: generateId('ntf'),
          type: 'emd_pending',
          severity: 'red',
          title: 'EMD Refund Created (Lost Tender)',
          message: `${updatedTender.title} (${updatedTender.referenceNo}) marked Lost — EMD recovery assigned to ${getUserNameById(updatedTender.assignedTo)}.`,
          responsibleName: getUserNameById(updatedTender.assignedTo),
          assignedUserId: updatedTender.assignedTo,
          targetRoles: [ROLES.ADMIN, ROLES.TENDER_PERSON],
          relatedRoute: '/emd',
          createdAt: now,
          read: false,
        },
        ...nextNotifications,
      ]
    } else {
      // Sync reference metadata cleanly without duplicating or erasing refund history
      const prevEmd = nextEmd[existingEmdIndex]
      nextEmd[existingEmdIndex] = {
        ...prevEmd,
        tenderTitle: updatedTender.title,
        tenderRefNo: updatedTender.referenceNo,
        emdRefNo: updatedTender.emdRefNo || prevEmd.emdRefNo,
        emdAmount:
          (prevEmd.refundEntries || []).length === 0
            ? updatedTender.emdAmount
            : prevEmd.emdAmount,
        assignedTo: updatedTender.assignedTo,
      }
    }
  }

  if (existing.outcome !== 'Won' && updatedTender.outcome === 'Won') {
    nextNotifications = [
      {
        id: generateId('ntf'),
        type: 'checklist_pending',
        severity: 'orange',
        title: 'Tender Won — Start Post-Award Checklist',
        message: `${updatedTender.title} (${updatedTender.referenceNo}) marked Won. Configure and assign post-award documents.`,
        responsibleName: getUserNameById(updatedTender.assignedTo),
        assignedUserId: updatedTender.assignedTo,
        targetRoles: [ROLES.ADMIN],
        relatedRoute: '/checklists',
        createdAt: now,
        read: false,
      },
      ...nextNotifications,
    ]
  }

  const logEntry = buildActivityLog({
    action: emdCreated ? 'Tender Lost & EMD Created' : 'Tender Updated',
    actor,
    relatedRecord: updatedTender.referenceNo,
    description: `${updatedTender.title}: ${historyEntry.details}`,
  })

  return {
    tender: updatedTender,
    emdCreated,
    nextStore: {
      ...store,
      tenders: (store.tenders || []).map((t) =>
        t.id === tenderId ? updatedTender : t
      ),
      emd: nextEmd,
      notifications: nextNotifications,
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applyDeleteTender(store, tenderId, actor) {
  const target = (store.tenders || []).find((t) => t.id === tenderId)
  if (!target) return store

  const logEntry = buildActivityLog({
    action: 'Tender Deleted',
    actor,
    relatedRecord: target.referenceNo,
    description: `Deleted tender "${target.title}".`,
  })

  return {
    ...store,
    tenders: (store.tenders || []).filter((t) => t.id !== tenderId),
    activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
  }
}

export function applyUpdateEmd(store, emdId, patch, actor, getUserNameById) {
  const existing = (store.emd || []).find((e) => e.id === emdId)
  if (!existing) return store

  const now = new Date().toISOString()
  const refunded = sanitizeMoney(existing.refundedAmount)
  const total = sanitizeMoney(existing.emdAmount)

  let nextStatus = patch.status ?? existing.status
  // Enforce rule: cannot set Received unless full EMD amount is refunded
  if (nextStatus === 'Received' && refunded < total) {
    nextStatus = refunded > 0 ? 'Partially Received' : 'Follow-up Required'
  }

  const updated = {
    ...existing,
    followUpDate: patch.followUpDate ?? existing.followUpDate,
    notes: String((patch.notes ?? existing.notes) || '').trim(),
    assignedTo: patch.assignedTo ?? existing.assignedTo,
    status: nextStatus,
    updatedAt: now,
    history: [
      {
        id: generateId('emdh'),
        timestamp: now,
        userName: actor?.name || 'System',
        action: 'Follow-Up Updated',
        details: `Status: ${nextStatus}${patch.followUpDate ? ` • Next Follow-up: ${patch.followUpDate}` : ''}`,
      },
      ...(existing.history || []),
    ],
  }

  const logEntry = buildActivityLog({
    action: 'EMD Recovery Updated',
    actor,
    relatedRecord: existing.tenderRefNo,
    description: `Updated EMD recovery (${getUserNameById(updated.assignedTo)}): ${nextStatus}.`,
  })

  return {
    ...store,
    emd: (store.emd || []).map((e) => (e.id === emdId ? updated : e)),
    activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
  }
}

export function applyRecordEmdRefund(store, emdId, entry, actor) {
  const existing = (store.emd || []).find((e) => e.id === emdId)
  if (!existing) return { ok: false, error: 'EMD record not found.', nextStore: store }

  const amount = sanitizeMoney(entry.amount)
  const total = sanitizeMoney(existing.emdAmount)
  const currentRefunded = sanitizeMoney(existing.refundedAmount)
  const remaining = Math.max(0, total - currentRefunded)

  if (amount <= 0) {
    return { ok: false, error: 'Refund amount must be greater than ₹0.', nextStore: store }
  }
  if (amount > remaining) {
    return {
      ok: false,
      error: `Refund exceeds remaining EMD balance (₹${remaining.toLocaleString('en-IN')}).`,
      nextStore: store,
    }
  }
  if (!entry.date) {
    return { ok: false, error: 'Refund received date is required.', nextStore: store }
  }

  const now = new Date().toISOString()
  const refundEntry = {
    id: generateId('emdr'),
    amount,
    date: entry.date,
    referenceNo: String(entry.referenceNo || '').trim() || 'Direct Credit',
    notes: String(entry.notes || '').trim(),
    recordedBy: actor?.name || 'System',
  }

  const nextRefundEntries = [refundEntry, ...(existing.refundEntries || [])]
  const nextRefundedAmount = currentRefunded + amount
  const isFull = nextRefundedAmount >= total
  const nextStatus = isFull ? 'Received' : 'Partially Received'

  const updated = {
    ...existing,
    refundEntries: nextRefundEntries,
    refundedAmount: nextRefundedAmount,
    status: nextStatus,
    refundReceivedDate: isFull ? entry.date : null,
    updatedAt: now,
    history: [
      {
        id: generateId('emdh'),
        timestamp: now,
        userName: actor?.name || 'System',
        action: isFull ? 'Full Refund Received' : 'Partial Refund Recorded',
        details: `Recorded ₹${amount.toLocaleString('en-IN')} (${refundEntry.referenceNo}). Remaining: ₹${Math.max(0, total - nextRefundedAmount).toLocaleString('en-IN')}.`,
      },
      ...(existing.history || []),
    ],
  }

  const logEntry = buildActivityLog({
    action: isFull ? 'EMD Full Refund Received' : 'EMD Partial Refund Recorded',
    actor,
    relatedRecord: existing.tenderRefNo,
    description: `Recorded ₹${amount.toLocaleString('en-IN')} against ${existing.tenderTitle}.`,
  })

  return {
    ok: true,
    nextStore: {
      ...store,
      emd: (store.emd || []).map((e) => (e.id === emdId ? updated : e)),
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applyStartChecklist(store, tenderId, actor) {
  const existing = (store.checklists || []).find((c) => c.tenderId === tenderId)
  if (existing) return { checklist: existing, nextStore: store, created: false }

  const tender = (store.tenders || []).find((t) => t.id === tenderId)
  if (!tender) return { checklist: null, nextStore: store, created: false }

  const now = new Date().toISOString()
  const defaultDue = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10)
  const items = DEFAULT_CHECKLIST_TEMPLATE.map((tpl) => ({
    id: generateId('chki'),
    tenderId: tender.id,
    title: tpl.title,
    assignedTo: tender.assignedTo || actor?.id || '',
    dueDate: defaultDue,
    status: 'Pending',
    required: tpl.required,
    notes: '',
    completionDate: null,
    updatedBy: actor?.name || 'System',
  }))

  const checklist = {
    id: generateId('chk'),
    tenderId: tender.id,
    projectId: null,
    title: tender.title,
    createdAt: now,
    items,
  }

  const logEntry = buildActivityLog({
    action: 'Post-Award Checklist Started',
    actor,
    relatedRecord: tender.referenceNo,
    description: `Started ${items.length}-item post-award checklist for "${tender.title}".`,
  })

  return {
    checklist,
    created: true,
    nextStore: {
      ...store,
      checklists: [checklist, ...(store.checklists || [])],
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applyAddChecklistItem(store, checklistId, payload, actor, getUserNameById) {
  const target = (store.checklists || []).find((c) => c.id === checklistId)
  if (!target) return store

  const now = new Date().toISOString()
  const newItem = {
    id: generateId('chki'),
    tenderId: target.tenderId,
    title: String(payload.title || '').trim(),
    assignedTo: payload.assignedTo || '',
    dueDate: payload.dueDate || '',
    status: payload.status || 'Pending',
    required: payload.required !== false,
    notes: String(payload.notes || '').trim(),
    completionDate: payload.status === 'Completed' ? now.slice(0, 10) : null,
    updatedBy: actor?.name || 'System',
  }

  const nextChecklists = (store.checklists || []).map((c) =>
    c.id === checklistId ? { ...c, items: [...(c.items || []), newItem] } : c
  )

  let nextNotifications = [...(store.notifications || [])]
  if (newItem.assignedTo) {
    nextNotifications = [
      {
        id: generateId('ntf'),
        type: 'checklist_pending',
        severity: 'orange',
        title: 'Checklist Task Assigned',
        message: `${newItem.title} assigned for "${target.title}".`,
        responsibleName: getUserNameById(newItem.assignedTo),
        assignedUserId: newItem.assignedTo,
        targetRoles: [ROLES.ADMIN, ROLES.TENDER_PERSON, ROLES.ACCOUNTS_PERSON, ROLES.SITE_MANAGER],
        relatedRoute: '/',
        createdAt: now,
        read: false,
      },
      ...nextNotifications,
    ]
  }

  const logEntry = buildActivityLog({
    action: 'Checklist Item Added',
    actor,
    relatedRecord: target.title,
    description: `Added "${newItem.title}" (${newItem.required ? 'Required' : 'Optional'}) assigned to ${getUserNameById(newItem.assignedTo)}.`,
  })

  return {
    ...store,
    checklists: nextChecklists,
    notifications: nextNotifications,
    activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
  }
}

export function applyUpdateChecklistItem(store, checklistId, itemId, patch, actor, getUserNameById) {
  const target = (store.checklists || []).find((c) => c.id === checklistId)
  if (!target) return store

  const existingItem = (target.items || []).find((i) => i.id === itemId)
  if (!existingItem) return store

  const now = new Date().toISOString()
  const nextStatus = patch.status ?? existingItem.status
  const completionDate =
    nextStatus === 'Completed'
      ? existingItem.completionDate || now.slice(0, 10)
      : null

  const updatedItem = {
    ...existingItem,
    ...patch,
    title: String((patch.title ?? existingItem.title) || '').trim(),
    notes: String((patch.notes ?? existingItem.notes) || '').trim(),
    status: nextStatus,
    completionDate,
    updatedBy: actor?.name || 'System',
  }

  const nextChecklists = (store.checklists || []).map((c) =>
    c.id === checklistId
      ? {
          ...c,
          items: (c.items || []).map((i) => (i.id === itemId ? updatedItem : i)),
        }
      : c
  )

  let nextNotifications = [...(store.notifications || [])]
  if (patch.assignedTo && patch.assignedTo !== existingItem.assignedTo) {
    nextNotifications = [
      {
        id: generateId('ntf'),
        type: 'checklist_pending',
        severity: 'orange',
        title: 'Post-Award Document Assigned',
        message: `"${updatedItem.title}" for ${target.title} assigned to you.`,
        responsibleName: getUserNameById(updatedItem.assignedTo),
        assignedUserId: updatedItem.assignedTo,
        targetRoles: [ROLES.ADMIN, ROLES.TENDER_PERSON, ROLES.ACCOUNTS_PERSON, ROLES.SITE_MANAGER],
        relatedRoute: '/',
        createdAt: now,
        read: false,
      },
      ...nextNotifications,
    ]
  }

  const logEntry = buildActivityLog({
    action: 'Checklist Item Updated',
    actor,
    relatedRecord: updatedItem.title,
    description: `${target.title} → ${updatedItem.status} (${getUserNameById(updatedItem.assignedTo)}).`,
  })

  return {
    ...store,
    checklists: nextChecklists,
    notifications: nextNotifications,
    activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
  }
}

export function applyRemoveChecklistItem(store, checklistId, itemId, actor) {
  const target = (store.checklists || []).find((c) => c.id === checklistId)
  if (!target) return store

  const existingItem = (target.items || []).find((i) => i.id === itemId)
  if (!existingItem) return store

  const nextChecklists = (store.checklists || []).map((c) =>
    c.id === checklistId
      ? { ...c, items: (c.items || []).filter((i) => i.id !== itemId) }
      : c
  )

  const logEntry = buildActivityLog({
    action: 'Checklist Item Removed',
    actor,
    relatedRecord: existingItem.title,
    description: `Removed optional item "${existingItem.title}" from ${target.title}.`,
  })

  return {
    ...store,
    checklists: nextChecklists,
    activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
  }
}
