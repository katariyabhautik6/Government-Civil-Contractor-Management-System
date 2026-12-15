import { ROLES } from '../app/permissions.js'
import { clampPercentage, sanitizeMoney } from './calculations.js'
import { generateId } from './storage.js'

export const PROJECT_STATUSES = [
  'Planning',
  'Active',
  'On Hold',
  'Delayed',
  'Completed',
  'Closed',
]

export function validateProjectInput(data, existingProjects = [], editingProjectId = null) {
  const errors = {}

  if (!String(data.name || '').trim()) {
    errors.name = 'Project name is required.'
  }
  if (!String(data.workOrderNo || '').trim()) {
    errors.workOrderNo = 'Work Order reference number is required.'
  }
  if (!String(data.department || '').trim()) {
    errors.department = 'Department / Client name is required.'
  }
  if (!String(data.siteManagerId || '').trim()) {
    errors.siteManagerId = 'Please assign a Site Manager.'
  }

  const cv = Number(data.contractValue)
  if (data.contractValue === '' || Number.isNaN(cv) || cv < 0) {
    errors.contractValue = 'Contract value must be ₹0 or greater.'
  }

  if (!data.startDate) {
    errors.startDate = 'Start date is required.'
  }
  if (!data.endDate) {
    errors.endDate = 'End date is required.'
  }
  if (data.startDate && data.endDate && data.endDate < data.startDate) {
    errors.endDate = 'End date cannot be earlier than start date.'
  }

  const dur = Number(data.durationMonths)
  if (!Number.isFinite(dur) || dur < 1) {
    errors.durationMonths = 'Duration must be at least 1 month.'
  }

  if (
    data.monthlyPhysicalTarget !== '' &&
    data.monthlyPhysicalTarget !== null &&
    data.monthlyPhysicalTarget !== undefined
  ) {
    const mpt = Number(data.monthlyPhysicalTarget)
    if (Number.isNaN(mpt) || mpt < 0 || mpt > 100) {
      errors.monthlyPhysicalTarget = 'Monthly physical target must be between 0 and 100%.'
    }
  }

  if (data.tenderId) {
    const duplicate = existingProjects.find(
      (p) => p.tenderId === data.tenderId && p.id !== editingProjectId
    )
    if (duplicate) {
      errors.tenderId = `A project (${duplicate.name}) is already linked to this Won Tender.`
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function validateProgressUpdateInput(data) {
  const errors = {}

  if (!data.projectId) {
    errors.projectId = 'Project is required.'
  }
  if (!data.date) {
    errors.date = 'Update date is required.'
  }

  const phys = Number(data.physicalProgress)
  if (data.physicalProgress === '' || Number.isNaN(phys) || phys < 0 || phys > 100) {
    errors.physicalProgress = 'Physical progress must be between 0 and 100%.'
  }

  const fin = Number(data.financialProgress)
  if (data.financialProgress === '' || Number.isNaN(fin) || fin < 0 || fin > 100) {
    errors.financialProgress = 'Financial progress must be between 0 and 100%.'
  }

  if (
    data.monthlyPhysicalActual !== '' &&
    data.monthlyPhysicalActual !== null &&
    data.monthlyPhysicalActual !== undefined
  ) {
    const mpa = Number(data.monthlyPhysicalActual)
    if (Number.isNaN(mpa) || mpa < 0 || mpa > 100) {
      errors.monthlyPhysicalActual = 'Monthly physical % must be between 0 and 100%.'
    } else if (!Number.isNaN(phys) && mpa > phys) {
      errors.monthlyPhysicalActual =
        'Monthly physical progress cannot exceed overall physical progress.'
    }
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

export function applyCreateProject(store, payload, actor, getUserNameById) {
  const now = new Date().toISOString()
  const city = String(payload.city || '').trim()
  const state = String(payload.state || '').trim()
  const status = payload.status || 'Active'

  const project = {
    id: generateId('prj'),
    workOrderNo: String(payload.workOrderNo || '').trim(),
    name: String(payload.name || '').trim(),
    tenderId: payload.tenderId || null,
    tenderRefNo: String(payload.tenderRefNo || '').trim(),
    department: String(payload.department || '').trim(),
    category: payload.category || 'Road',
    address: String(payload.address || '').trim(),
    city,
    state,
    cityState: [city, state].filter(Boolean).join(', ') || payload.office || '',
    office: payload.office || 'Mumbai',
    contractValue: sanitizeMoney(payload.contractValue),
    startDate: payload.startDate,
    endDate: payload.endDate,
    durationMonths: Math.max(1, Math.round(Number(payload.durationMonths) || 1)),
    siteManagerId: payload.siteManagerId,
    status,
    isDelayed: status === 'Delayed',
    physicalProgress: clampPercentage(payload.physicalProgress || 0),
    financialProgress: clampPercentage(payload.financialProgress || 0),
    monthlyPhysicalTarget:
      payload.monthlyPhysicalTarget === '' ||
      payload.monthlyPhysicalTarget === null ||
      payload.monthlyPhysicalTarget === undefined
        ? null
        : clampPercentage(payload.monthlyPhysicalTarget),
    lastUpdated: now.slice(0, 10),
    notes: String(payload.notes || '').trim(),
    createdAt: now,
  }

  // Link matching post-award checklist if created from a Won tender
  const nextChecklists = (store.checklists || []).map((c) =>
    project.tenderId && c.tenderId === project.tenderId && !c.projectId
      ? { ...c, projectId: project.id }
      : c
  )

  const nextNotifications = [
    {
      id: generateId('ntf'),
      type: 'site_assigned',
      severity: 'orange',
      title: 'New Site / Work Order Assigned',
      message: `${project.name} (${project.workOrderNo}) assigned to ${getUserNameById(project.siteManagerId)}.`,
      responsibleName: getUserNameById(project.siteManagerId),
      assignedUserId: project.siteManagerId,
      targetRoles: [ROLES.ADMIN, ROLES.SITE_MANAGER],
      relatedRoute: `/sites/${project.id}`,
      createdAt: now,
      read: false,
    },
    ...(store.notifications || []),
  ]

  const logEntry = buildActivityLog({
    action: 'Work Order / Project Created',
    actor,
    relatedRecord: project.workOrderNo,
    description: `Created "${project.name}" assigned to ${getUserNameById(project.siteManagerId)}.`,
  })

  return {
    project,
    nextStore: {
      ...store,
      projects: [project, ...(store.projects || [])],
      checklists: nextChecklists,
      notifications: nextNotifications,
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applyUpdateProject(store, projectId, patch, actor, getUserNameById) {
  const existing = (store.projects || []).find((p) => p.id === projectId)
  if (!existing) return { project: null, nextStore: store }

  const now = new Date().toISOString()
  const city = String((patch.city ?? existing.city) || '').trim()
  const state = String((patch.state ?? existing.state) || '').trim()
  const status = patch.status ?? existing.status

  const updated = {
    ...existing,
    ...patch,
    name: String((patch.name ?? existing.name) || '').trim(),
    workOrderNo: String((patch.workOrderNo ?? existing.workOrderNo) || '').trim(),
    department: String((patch.department ?? existing.department) || '').trim(),
    address: String((patch.address ?? existing.address) || '').trim(),
    city,
    state,
    cityState:
      [city, state].filter(Boolean).join(', ') ||
      existing.cityState ||
      patch.office ||
      existing.office,
    contractValue: sanitizeMoney(patch.contractValue ?? existing.contractValue),
    durationMonths: Math.max(
      1,
      Math.round(Number(patch.durationMonths ?? existing.durationMonths) || 1)
    ),
    status,
    isDelayed: status === 'Delayed',
    monthlyPhysicalTarget:
      patch.monthlyPhysicalTarget === undefined
        ? existing.monthlyPhysicalTarget
        : patch.monthlyPhysicalTarget === '' || patch.monthlyPhysicalTarget === null
          ? null
          : clampPercentage(patch.monthlyPhysicalTarget),
    notes: String((patch.notes ?? existing.notes) || '').trim(),
    updatedAt: now,
  }

  const logEntry = buildActivityLog({
    action: 'Project Updated',
    actor,
    relatedRecord: updated.workOrderNo,
    description: `Updated "${updated.name}" (${updated.status}, Site Mgr: ${getUserNameById(updated.siteManagerId)}).`,
  })

  return {
    project: updated,
    nextStore: {
      ...store,
      projects: (store.projects || []).map((p) => (p.id === projectId ? updated : p)),
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}

export function applySubmitProgressUpdate(store, payload, actor) {
  const project = (store.projects || []).find((p) => p.id === payload.projectId)
  if (!project) return { update: null, nextStore: store }

  const now = new Date().toISOString()
  const phys = clampPercentage(payload.physicalProgress)
  const fin = clampPercentage(payload.financialProgress)
  const monthlyActual =
    payload.monthlyPhysicalActual === '' ||
    payload.monthlyPhysicalActual === null ||
    payload.monthlyPhysicalActual === undefined
      ? null
      : Math.min(phys, clampPercentage(payload.monthlyPhysicalActual))

  const update = {
    id: generateId('prg'),
    projectId: project.id,
    date: payload.date,
    physicalProgress: phys,
    financialProgress: fin,
    monthlyPhysicalActual: monthlyActual,
    workCompleted: String(payload.workCompleted || '').trim(),
    workPending: String(payload.workPending || '').trim(),
    issues: String(payload.issues || '').trim(),
    nextTarget: String(payload.nextTarget || '').trim(),
    notes: String(payload.notes || '').trim(),
    updatedBy: actor?.id || 'system',
    updatedByName: actor?.name || 'System',
    createdAt: now,
  }

  const nextLastUpdated =
    !project.lastUpdated || payload.date >= project.lastUpdated
      ? payload.date
      : project.lastUpdated

  const updatedProject = {
    ...project,
    physicalProgress: phys,
    financialProgress: fin,
    lastUpdated: nextLastUpdated,
    updatedAt: now,
  }

  let nextNotifications = [...(store.notifications || [])]
  if (update.issues) {
    nextNotifications = [
      {
        id: generateId('ntf'),
        type: 'site_issue',
        severity: 'red',
        title: `Site Issue Logged — ${project.name}`,
        message: update.issues,
        responsibleName: actor?.name || 'Site Manager',
        assignedUserId: project.siteManagerId,
        targetRoles: [ROLES.ADMIN, ROLES.SITE_MANAGER],
        relatedRoute: `/sites/${project.id}`,
        createdAt: now,
        read: false,
      },
      ...nextNotifications,
    ]
  }

  const logEntry = buildActivityLog({
    action: 'Site Progress Updated',
    actor,
    relatedRecord: project.name,
    description: `Physical: ${phys}%, Financial: ${fin}% (${payload.date}).`,
  })

  return {
    update,
    project: updatedProject,
    nextStore: {
      ...store,
      projects: (store.projects || []).map((p) =>
        p.id === project.id ? updatedProject : p
      ),
      progressUpdates: [update, ...(store.progressUpdates || [])],
      notifications: nextNotifications,
      activityLogs: [logEntry, ...(store.activityLogs || [])].slice(0, 120),
    },
  }
}
