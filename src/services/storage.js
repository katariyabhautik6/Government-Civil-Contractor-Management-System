export const STORE_VERSION = 1
export const STORE_KEY = 'contractorPro_v1'
export const SESSION_KEY = 'contractorPro_v1_session'

export const STORAGE_KEYS = {
  root: STORE_KEY,
  session: SESSION_KEY,
  settings: 'contractorPro_v1_settings',
}

export const EMPTY_STORE_COLLECTIONS = {
  users: [],
  employees: [],
  tenders: [],
  emd: [],
  checklists: [],
  projects: [],
  progressUpdates: [],
  bills: [],
  payments: [],
  attendance: [],
  closures: [],
  notifications: [],
  activityLogs: [],
  readAlertIds: [],
}

export function generateId(prefix = 'rec') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${Date.now().toString(36)}_${rand}`
}

export function readStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

function isValidStoreShape(data) {
  if (!data || typeof data !== 'object') return false
  if (data.version !== STORE_VERSION) return false
  return Array.isArray(data.users) && Array.isArray(data.projects) && Array.isArray(data.tenders)
}

export function normalizeStore(rawData, fallbackFactory) {
  if (!isValidStoreShape(rawData)) {
    return fallbackFactory ? fallbackFactory() : { version: STORE_VERSION, ...EMPTY_STORE_COLLECTIONS }
  }

  const normalized = {
    version: STORE_VERSION,
    seededAt: rawData.seededAt || new Date().toISOString(),
    updatedAt: rawData.updatedAt || new Date().toISOString(),
  }

  for (const key of Object.keys(EMPTY_STORE_COLLECTIONS)) {
    const list = Array.isArray(rawData[key]) ? rawData[key] : []
    normalized[key] = list.map((item) => {
      if (!item || typeof item !== 'object') return item
      let next = item

      if (typeof next.notes === 'string' && next.notes.startsWith('DEMO DATA: ')) {
        next = { ...next, notes: next.notes.replace(/^DEMO DATA:\s*/i, '') }
      }

      if (key === 'tenders') {
        const title = next.title || next.tenderName || ''
        const ref = next.referenceNo || next.referenceNumber || ''
        const emdRef = next.emdRefNo || next.emdReference || ''
        const dl = next.deadlineDate || next.deadline || next.submissionDate || ''
        const out = next.outcome || next.result || 'In Process'
        const hist = Array.isArray(next.history)
          ? next.history
          : Array.isArray(next.activityHistory)
            ? next.activityHistory
            : []
        next = {
          ...next,
          title,
          tenderName: title,
          referenceNo: ref,
          referenceNumber: ref,
          emdRefNo: emdRef,
          emdReference: emdRef,
          description: next.description || '',
          location: next.location || next.office || '',
          deadlineDate: dl,
          deadline: dl,
          outcome: out,
          result: out,
          createdBy: next.createdBy || 'usr_admin_1',
          createdByName: next.createdByName || 'Rajesh Deshmukh',
          updatedBy: next.updatedBy || next.assignedTo || 'usr_admin_1',
          updatedByName: next.updatedByName || 'System',
          updatedAt: next.updatedAt || next.createdAt || '',
          assignedAt: next.assignedAt || next.createdAt || '',
          history: hist,
          activityHistory: hist,
        }
      }

      if (key === 'emd') {
        const mappedStatus =
          next.status === 'Refunded'
            ? 'Received'
            : next.status === 'Follow-up'
              ? 'Follow-up Required'
              : next.status || 'Pending'
        const refundEntries = Array.isArray(next.refundEntries)
          ? next.refundEntries
          : []
        const refundedAmount =
          typeof next.refundedAmount === 'number'
            ? next.refundedAmount
            : mappedStatus === 'Received'
              ? Number(next.emdAmount) || 0
              : refundEntries.reduce((s, r) => s + (Number(r.amount) || 0), 0)
        next = {
          ...next,
          status: mappedStatus,
          refundedAmount,
          refundEntries,
          history: Array.isArray(next.history) ? next.history : [],
        }
      }

      if (key === 'checklists') {
        const items = Array.isArray(next.items)
          ? next.items.map((ci) => ({
              ...ci,
              tenderId: ci.tenderId || next.tenderId,
              required: ci.required !== false,
              completionDate: ci.completionDate || null,
              updatedBy: ci.updatedBy || '',
            }))
          : []
        next = { ...next, items }
      }

      if (key === 'projects') {
        const parts = String(next.cityState || '').split(',')
        const city = next.city || (parts[0] ? parts[0].trim() : '')
        const state = next.state || (parts[1] ? parts[1].trim() : '')
        const mappedStatus =
          next.status === 'At Risk'
            ? 'Delayed'
            : next.status === 'Closure Pending'
              ? Number(next.physicalProgress) >= 100
                ? 'Completed'
                : 'Active'
              : next.status || 'Active'
        next = {
          ...next,
          city,
          state,
          cityState: next.cityState || [city, state].filter(Boolean).join(', '),
          status: mappedStatus,
          tenderRefNo: next.tenderRefNo || '',
          monthlyPhysicalTarget:
            next.monthlyPhysicalTarget === undefined
              ? null
              : next.monthlyPhysicalTarget,
        }
      }

      if (key === 'progressUpdates') {
        next = {
          ...next,
          workCompleted: next.workCompleted || '',
          workPending: next.workPending || '',
          issues: next.issues || '',
          nextTarget: next.nextTarget || '',
          monthlyPhysicalActual:
            next.monthlyPhysicalActual === undefined
              ? null
              : next.monthlyPhysicalActual,
        }
      }

      if (key === 'employees') {
        next = {
          ...next,
          email: next.email || '',
          phone: next.phone || '',
          joiningDate: next.joiningDate || '2024-04-01',
          notes: next.notes || '',
          active: next.active !== false,
        }
      }

      if (key === 'bills') {
        next = {
          ...next,
          description: next.description || '',
          createdBy: next.createdBy || 'Accounts Team',
          createdAt: next.createdAt || next.billDate || new Date().toISOString(),
          history: Array.isArray(next.history) ? next.history : [],
        }
      }

      if (key === 'payments') {
        next = {
          ...next,
          method: next.method || 'RTGS / NEFT',
          isReversed: Boolean(next.isReversed),
        }
      }

      if (key === 'closures') {
        const fbStatus =
          next.finalBillStatus === 'In Preparation'
            ? 'Not Submitted'
            : next.finalBillStatus || 'Not Submitted'
        const clStatus =
          next.closureStatus === 'In Progress'
            ? 'Closure Pending'
            : next.closureStatus || 'Closure Pending'
        next = {
          ...next,
          finalBillRequired: next.finalBillRequired !== false,
          finalBillNo: next.finalBillNo || '',
          finalBillStatus: fbStatus,
          finalBillNotes: next.finalBillNotes || '',
          completionCertSubmittedDate: next.completionCertSubmittedDate || null,
          completionCertNotes: next.completionCertNotes || '',
          closureStatus: clStatus,
          responsibleUserId: next.responsibleUserId || '',
        }
      }

      return next
    })
  }

  return normalized
}

/**
 * Seeds initial demo data ONLY when no valid versioned store exists yet.
 * Existing user edits are preserved across page refreshes.
 */
export function initializeStore(createSeedData) {
  const existing = readStorage(STORE_KEY, null)
  if (isValidStoreShape(existing)) {
    return normalizeStore(existing, createSeedData)
  }

  const seeded = normalizeStore(
    {
      version: STORE_VERSION,
      seededAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...createSeedData(),
    },
    createSeedData
  )
  writeStorage(STORE_KEY, seeded)
  return seeded
}

export function saveStore(nextStore) {
  const payload = {
    ...nextStore,
    version: STORE_VERSION,
    updatedAt: new Date().toISOString(),
  }
  writeStorage(STORE_KEY, payload)
  return payload
}

export function resetStoreToDemo(createSeedData) {
  const fresh = {
    version: STORE_VERSION,
    seededAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    readAlertIds: [],
    ...createSeedData(),
  }
  writeStorage(STORE_KEY, fresh)
  return fresh
}

export function exportStorePayload(store) {
  return {
    app: 'ContractorPro',
    version: STORE_VERSION,
    exportedAt: new Date().toISOString(),
    data: normalizeStore(store),
  }
}

export function validateBackupPayload(rawTextOrObject) {
  let parsed = rawTextOrObject
  if (typeof rawTextOrObject === 'string') {
    try {
      parsed = JSON.parse(rawTextOrObject)
    } catch {
      return { valid: false, error: 'Invalid JSON file format.' }
    }
  }

  const candidate =
    parsed && typeof parsed === 'object' && parsed.data && typeof parsed.data === 'object'
      ? parsed.data
      : parsed

  if (!candidate || typeof candidate !== 'object') {
    return { valid: false, error: 'Backup file does not contain valid object data.' }
  }
  if (candidate.version !== STORE_VERSION) {
    return {
      valid: false,
      error: `Unsupported backup version (${candidate.version ?? 'unknown'}). Expected version ${STORE_VERSION}.`,
    }
  }

  const requiredArrays = [
    'users',
    'employees',
    'tenders',
    'emd',
    'checklists',
    'projects',
    'progressUpdates',
    'bills',
    'payments',
    'attendance',
    'closures',
  ]

  for (const key of requiredArrays) {
    if (!Array.isArray(candidate[key])) {
      return {
        valid: false,
        error: `Backup file is missing required "${key}" array.`,
      }
    }
  }

  return {
    valid: true,
    store: normalizeStore(candidate),
  }
}

export function getCollection(store, collectionName) {
  return Array.isArray(store?.[collectionName]) ? store[collectionName] : []
}

export function addRecordToStore(store, collectionName, record, idPrefix = collectionName.slice(0, 3)) {
  const existing = getCollection(store, collectionName)
  const newItem = {
    ...record,
    id: record.id || generateId(idPrefix),
    createdAt: record.createdAt || new Date().toISOString(),
  }
  const nextStore = saveStore({
    ...store,
    [collectionName]: [newItem, ...existing],
  })
  return { nextStore, record: newItem }
}

export function updateRecordInStore(store, collectionName, id, patch) {
  const existing = getCollection(store, collectionName)
  let updatedRecord = null
  const nextList = existing.map((item) => {
    if (item.id !== id) return item
    updatedRecord = {
      ...item,
      ...patch,
      updatedAt: new Date().toISOString(),
    }
    return updatedRecord
  })

  if (!updatedRecord) {
    return { nextStore: store, record: null }
  }

  const nextStore = saveStore({
    ...store,
    [collectionName]: nextList,
  })
  return { nextStore, record: updatedRecord }
}

export function deleteRecordFromStore(store, collectionName, id) {
  const existing = getCollection(store, collectionName)
  const nextList = existing.filter((item) => item.id !== id)
  if (nextList.length === existing.length) {
    return { nextStore: store, deleted: false }
  }
  const nextStore = saveStore({
    ...store,
    [collectionName]: nextList,
  })
  return { nextStore, deleted: true }
}
