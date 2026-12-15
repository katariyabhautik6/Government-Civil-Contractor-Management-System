import { createContext, useCallback, useContext, useState } from 'react'
import { createDemoSeedData } from '../services/seedData.js'
import { generateDynamicAlerts } from '../services/alertsEngine.js'
import {
  addRecordToStore,
  deleteRecordFromStore,
  exportStorePayload,
  generateId,
  initializeStore,
  resetStoreToDemo,
  saveStore,
  updateRecordInStore,
  validateBackupPayload,
} from '../services/storage.js'
import {
  applyCloseProject,
  applyCreateBill,
  applyCreateEmployee,
  applyMarkAttendance,
  applyReassignEmployeeWork,
  applyRecordPayment,
  applyReversePayment,
  applyToggleEmployeeActive,
  applyUpdateBill,
  applyUpdateEmployee,
  applyUpsertClosure,
} from '../services/operationsWorkflow.js'
import {
  applyCreateProject,
  applySubmitProgressUpdate,
  applyUpdateProject,
} from '../services/projectWorkflow.js'
import {
  applyAddChecklistItem,
  applyCreateTender,
  applyDeleteTender,
  applyRecordEmdRefund,
  applyRemoveChecklistItem,
  applyStartChecklist,
  applyUpdateChecklistItem,
  applyUpdateEmd,
  applyUpdateTender,
} from '../services/tenderWorkflow.js'

const DataContext = createContext(null)

export function DataProvider({ children }) {
  const [store, setStore] = useState(() => initializeStore(createDemoSeedData))

  const appendActivityLog = useCallback(
    ({ action, userId, userName, role, relatedRecord, description }) => {
      setStore((prev) => {
        const entry = {
          id: generateId('act'),
          action,
          userId: userId || 'system',
          userName: userName || 'System',
          role: role || 'system',
          timestamp: new Date().toISOString(),
          relatedRecord: relatedRecord || '—',
          description: description || '',
          isDemoData: false,
        }
        return saveStore({
          ...prev,
          activityLogs: [entry, ...(prev.activityLogs || [])].slice(0, 100),
        })
      })
    },
    []
  )

  const addRecord = useCallback((collectionName, record, idPrefix) => {
    let created = null
    setStore((prev) => {
      const { nextStore, record: added } = addRecordToStore(
        prev,
        collectionName,
        record,
        idPrefix
      )
      created = added
      return nextStore
    })
    return created
  }, [])

  const updateRecord = useCallback((collectionName, id, patch) => {
    let updated = null
    setStore((prev) => {
      const { nextStore, record } = updateRecordInStore(
        prev,
        collectionName,
        id,
        patch
      )
      updated = record
      return nextStore
    })
    return updated
  }, [])

  const deleteRecord = useCallback((collectionName, id) => {
    setStore((prev) => {
      const { nextStore } = deleteRecordFromStore(prev, collectionName, id)
      return nextStore
    })
  }, [])

  const markNotificationRead = useCallback((notificationId) => {
    setStore((prev) => {
      const existingRead = Array.isArray(prev.readAlertIds) ? prev.readAlertIds : []
      const nextRead = existingRead.includes(notificationId)
        ? existingRead
        : [...existingRead, notificationId]

      const nextNotifications = (prev.notifications || []).map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      )

      return saveStore({
        ...prev,
        readAlertIds: nextRead,
        notifications: nextNotifications,
      })
    })
  }, [])

  const markAllNotificationsRead = useCallback((ids = null) => {
    setStore((prev) => {
      const targetSet = Array.isArray(ids) ? new Set(ids) : null
      const existingRead = Array.isArray(prev.readAlertIds) ? prev.readAlertIds : []
      const mergedRead = new Set(existingRead)
      if (ids) {
        for (const id of ids) mergedRead.add(id)
      }

      const nextNotifications = (prev.notifications || []).map((item) => {
        if (targetSet && !targetSet.has(item.id)) return item
        return { ...item, read: true }
      })
      return saveStore({
        ...prev,
        readAlertIds: Array.from(mergedRead),
        notifications: nextNotifications,
      })
    })
  }, [])

  const exportBackupJson = useCallback(() => {
    return exportStorePayload(store)
  }, [store])

  const importBackupJson = useCallback((rawTextOrObj, actor) => {
    const check = validateBackupPayload(rawTextOrObj)
    if (!check.valid) return { ok: false, error: check.error }
    const logEntry = {
      id: generateId('act'),
      action: 'JSON Backup Imported',
      userId: actor?.id || 'system',
      userName: actor?.name || 'Admin',
      role: actor?.role || 'admin',
      timestamp: new Date().toISOString(),
      relatedRecord: 'contractorPro_v1',
      description: 'Restored application data from JSON backup.',
    }
    const next = saveStore({
      ...check.store,
      activityLogs: [logEntry, ...(check.store.activityLogs || [])].slice(0, 120),
    })
    setStore(next)
    return { ok: true, store: next }
  }, [])

  const resetDemoData = useCallback(() => {
    const fresh = resetStoreToDemo(createDemoSeedData)
    setStore(fresh)
    return fresh
  }, [])

  const getUserNameById = useCallback(
    (userId) => {
      if (!userId) return 'Unassigned'
      const found = (store.users || []).find((u) => u.id === userId)
      if (found) return found.active === false ? `${found.name} (Inactive)` : found.name
      const emp = (store.employees || []).find((e) => e.id === userId)
      if (emp) return emp.active === false ? `${emp.name} (Inactive)` : emp.name
      return 'Unassigned'
    },
    [store.users, store.employees]
  )

  const dynamicAlerts = generateDynamicAlerts(store, getUserNameById)

  const createTender = useCallback(
    (payload, actor) => {
      let created = null
      setStore((prev) => {
        const lookup = (id) =>
          (prev.users || []).find((u) => u.id === id)?.name || 'Unassigned'
        const res = applyCreateTender(prev, payload, actor, lookup)
        created = res.tender
        return saveStore(res.nextStore)
      })
      return created
    },
    []
  )

  const updateTender = useCallback((tenderId, patch, actor) => {
    let result = { tender: null, emdCreated: false }
    setStore((prev) => {
      const lookup = (id) =>
        (prev.users || []).find((u) => u.id === id)?.name || 'Unassigned'
      const res = applyUpdateTender(prev, tenderId, patch, actor, lookup)
      result = { tender: res.tender, emdCreated: Boolean(res.emdCreated) }
      return saveStore(res.nextStore)
    })
    return result
  }, [])

  const deleteTender = useCallback((tenderId, actor) => {
    setStore((prev) => saveStore(applyDeleteTender(prev, tenderId, actor)))
  }, [])

  const updateEmdRecord = useCallback((emdId, patch, actor) => {
    setStore((prev) => {
      const lookup = (id) =>
        (prev.users || []).find((u) => u.id === id)?.name || 'Unassigned'
      return saveStore(applyUpdateEmd(prev, emdId, patch, actor, lookup))
    })
  }, [])

  const recordEmdRefund = useCallback((emdId, entry, actor) => {
    let outcome = { ok: false, error: '' }
    setStore((prev) => {
      const res = applyRecordEmdRefund(prev, emdId, entry, actor)
      outcome = { ok: res.ok, error: res.error || '' }
      return res.ok ? saveStore(res.nextStore) : prev
    })
    return outcome
  }, [])

  const startChecklistForTender = useCallback((tenderId, actor) => {
    let result = { checklist: null, created: false }
    setStore((prev) => {
      const res = applyStartChecklist(prev, tenderId, actor)
      result = { checklist: res.checklist, created: res.created }
      return res.created ? saveStore(res.nextStore) : prev
    })
    return result
  }, [])

  const addChecklistItem = useCallback((checklistId, itemPayload, actor) => {
    setStore((prev) => {
      const lookup = (id) =>
        (prev.users || []).find((u) => u.id === id)?.name || 'Unassigned'
      return saveStore(
        applyAddChecklistItem(prev, checklistId, itemPayload, actor, lookup)
      )
    })
  }, [])

  const updateChecklistItem = useCallback((checklistId, itemId, patch, actor) => {
    setStore((prev) => {
      const lookup = (id) =>
        (prev.users || []).find((u) => u.id === id)?.name || 'Unassigned'
      return saveStore(
        applyUpdateChecklistItem(prev, checklistId, itemId, patch, actor, lookup)
      )
    })
  }, [])

  const removeChecklistItem = useCallback((checklistId, itemId, actor) => {
    setStore((prev) =>
      saveStore(applyRemoveChecklistItem(prev, checklistId, itemId, actor))
    )
  }, [])

  const createProject = useCallback((payload, actor) => {
    let created = null
    setStore((prev) => {
      const lookup = (id) =>
        (prev.users || []).find((u) => u.id === id)?.name || 'Unassigned'
      const res = applyCreateProject(prev, payload, actor, lookup)
      created = res.project
      return saveStore(res.nextStore)
    })
    return created
  }, [])

  const updateProject = useCallback((projectId, patch, actor) => {
    let updated = null
    setStore((prev) => {
      const lookup = (id) =>
        (prev.users || []).find((u) => u.id === id)?.name || 'Unassigned'
      const res = applyUpdateProject(prev, projectId, patch, actor, lookup)
      updated = res.project
      return saveStore(res.nextStore)
    })
    return updated
  }, [])

  const submitProgressUpdate = useCallback((payload, actor) => {
    let created = null
    setStore((prev) => {
      const res = applySubmitProgressUpdate(prev, payload, actor)
      created = res.update
      return saveStore(res.nextStore)
    })
    return created
  }, [])

  const createBill = useCallback((payload, actor) => {
    let created = null
    setStore((prev) => {
      const res = applyCreateBill(prev, payload, actor)
      created = res.bill
      return saveStore(res.nextStore)
    })
    return created
  }, [])

  const updateBill = useCallback((billId, patch, actor) => {
    let updated = null
    setStore((prev) => {
      const res = applyUpdateBill(prev, billId, patch, actor)
      updated = res.bill
      return saveStore(res.nextStore)
    })
    return updated
  }, [])

  const recordBillPayment = useCallback((payload, actor) => {
    let outcome = { ok: false, errors: {} }
    setStore((prev) => {
      const res = applyRecordPayment(prev, payload, actor)
      outcome = { ok: res.ok, errors: res.errors || {} }
      return res.ok ? saveStore(res.nextStore) : prev
    })
    return outcome
  }, [])

  const reverseBillPayment = useCallback((paymentId, reason, actor) => {
    let outcome = { ok: false, error: '' }
    setStore((prev) => {
      const res = applyReversePayment(prev, paymentId, reason, actor)
      outcome = { ok: res.ok, error: res.error || '' }
      return res.ok ? saveStore(res.nextStore) : prev
    })
    return outcome
  }, [])

  const upsertClosure = useCallback((projectId, patch, actor) => {
    setStore((prev) => saveStore(applyUpsertClosure(prev, projectId, patch, actor)))
  }, [])

  const closeProject = useCallback((projectId, actor) => {
    let outcome = { ok: false, error: '' }
    setStore((prev) => {
      const res = applyCloseProject(prev, projectId, actor)
      outcome = { ok: res.ok, error: res.error || '' }
      return res.ok ? saveStore(res.nextStore) : prev
    })
    return outcome
  }, [])

  const markAttendance = useCallback((payload, actor) => {
    let outcome = { ok: false, error: '' }
    setStore((prev) => {
      const res = applyMarkAttendance(prev, payload, actor)
      outcome = { ok: res.ok, error: res.error || '' }
      return res.ok ? saveStore(res.nextStore) : prev
    })
    return outcome
  }, [])

  const createEmployee = useCallback((payload, actor) => {
    let created = null
    setStore((prev) => {
      const res = applyCreateEmployee(prev, payload, actor)
      created = res.employee
      return saveStore(res.nextStore)
    })
    return created
  }, [])

  const updateEmployee = useCallback((empId, patch, actor) => {
    setStore((prev) => saveStore(applyUpdateEmployee(prev, empId, patch, actor)))
  }, [])

  const toggleEmployeeActive = useCallback((empId, nextActive, actor) => {
    setStore((prev) =>
      saveStore(applyToggleEmployeeActive(prev, empId, nextActive, actor))
    )
  }, [])

  const reassignEmployeeWork = useCallback((fromUserId, toUserId, actor) => {
    setStore((prev) =>
      saveStore(applyReassignEmployeeWork(prev, fromUserId, toUserId, actor))
    )
  }, [])

  const value = {
    store,
    users: store.users || [],
    employees: store.employees || [],
    tenders: store.tenders || [],
    emd: store.emd || [],
    checklists: store.checklists || [],
    projects: store.projects || [],
    progressUpdates: store.progressUpdates || [],
    bills: store.bills || [],
    payments: store.payments || [],
    attendance: store.attendance || [],
    closures: store.closures || [],
    notifications: dynamicAlerts,
    activityLogs: store.activityLogs || [],
    offices: ['Mumbai', 'Gujarat'],
    categories: ['Road', 'Drainage', 'Building', 'Other'],
    addRecord,
    updateRecord,
    deleteRecord,
    appendActivityLog,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
    exportBackupJson,
    importBackupJson,
    getUserNameById,
    createTender,
    updateTender,
    deleteTender,
    updateEmdRecord,
    recordEmdRefund,
    startChecklistForTender,
    addChecklistItem,
    updateChecklistItem,
    removeChecklistItem,
    createProject,
    updateProject,
    submitProgressUpdate,
    createBill,
    updateBill,
    recordBillPayment,
    reverseBillPayment,
    upsertClosure,
    closeProject,
    markAttendance,
    createEmployee,
    updateEmployee,
    toggleEmployeeActive,
    reassignEmployeeWork,
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) {
    throw new Error('useData must be used within DataProvider')
  }
  return ctx
}
