import { useRef, useState } from 'react'
import {
  AlertTriangle,
  Database,
  Download,
  Info,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import StatusBadge from '../components/common/StatusBadge.jsx'
import ThemeToggle from '../components/common/ThemeToggle.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import ConfirmationModal from '../components/modals/ConfirmationModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import { STORAGE_KEYS, validateBackupPayload } from '../services/storage.js'

export default function Settings() {
  const { theme } = useTheme()
  const { currentUser, hasCapability } = useAuth()
  const {
    users,
    tenders,
    emd,
    projects,
    bills,
    payments,
    activityLogs,
    resetDemoData,
    exportBackupJson,
    importBackupJson,
  } = useData()

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resetMessage, setResetMessage] = useState('')
  const [backupError, setBackupError] = useState('')
  const [pendingBackup, setPendingBackup] = useState(null)
  const fileInputRef = useRef(null)

  const handleExportBackup = () => {
    setBackupError('')
    const payload = exportBackupJson()
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const dateStamp = new Date().toISOString().slice(0, 10)
    link.href = url
    link.download = `contractorpro-backup-${dateStamp}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setResetMessage(`JSON backup exported (${dateStamp}).`)
  }

  const handleBackupFileSelect = async (event) => {
    setBackupError('')
    setResetMessage('')
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const check = validateBackupPayload(text)
      if (!check.valid) {
        setBackupError(check.error || 'Invalid backup file.')
        return
      }
      setPendingBackup({
        fileName: file.name,
        rawText: text,
        counts: {
          tenders: check.store.tenders.length,
          projects: check.store.projects.length,
          bills: check.store.bills.length,
          users: check.store.users.length,
        },
      })
    } catch {
      setBackupError('Could not read the selected JSON backup file.')
    }
  }

  const handleConfirmImport = () => {
    if (!pendingBackup) return
    const result = importBackupJson(pendingBackup.rawText, currentUser)
    if (!result.ok) {
      setBackupError(result.error || 'Backup import failed.')
      setPendingBackup(null)
      return
    }
    setPendingBackup(null)
    setBackupError('')
    setResetMessage(
      `Backup "${pendingBackup.fileName}" restored successfully into localStorage.`
    )
  }

  const canResetDemo = hasCapability('resetDemoData')

  const storageAvailable =
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'

  const handleConfirmReset = () => {
    resetDemoData()
    setConfirmOpen(false)
    setResetMessage(
      `Data in ${STORAGE_KEYS.root} has been restored to its initial records.`
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Appearance"
        description="Configure Light or Dark theme and inspect browser storage."
        badge={<StatusBadge label="Theme & Storage Active" tone="green" />}
      />

      {/* Theme Toggle Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Application Theme
              </h2>
              <StatusBadge
                label={theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                tone="blue"
                size="xs"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Full Light or Dark theme saved automatically in{' '}
              <code className="font-mono">{STORAGE_KEYS.settings}</code> and
              restored after refresh.
            </p>
          </div>
          <ThemeToggle showLabel />
        </div>
      </section>

      {/* Storage & Demo Data Reset */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                LocalStorage Data Store ({STORAGE_KEYS.root})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seeded on first launch only — refreshes preserve your edits.
              </p>
            </div>
          </div>
          <StatusBadge
            label={storageAvailable ? 'Available' : 'Unavailable'}
            tone={storageAvailable ? 'green' : 'red'}
            size="xs"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-slate-500 dark:text-slate-400">Staff Users</p>
            <p className="mt-1 text-base font-bold">{users.length}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-slate-500 dark:text-slate-400">Tenders / EMD</p>
            <p className="mt-1 text-base font-bold">
              {tenders.length} / {emd.length}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-slate-500 dark:text-slate-400">Projects</p>
            <p className="mt-1 text-base font-bold">{projects.length}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-slate-500 dark:text-slate-400">Bills / Payments</p>
            <p className="mt-1 text-base font-bold">
              {bills.length} / {payments.length}
            </p>
          </div>
        </div>

        {backupError && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-500/10 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{backupError}</span>
          </div>
        )}

        {resetMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-500/10 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{resetMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Activity log entries stored: <strong>{activityLogs.length}</strong>
          </p>

          {canResetDemo ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 min-h-10 text-xs sm:text-sm font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-500/10 dark:text-blue-300 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Export JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleBackupFileSelect}
                className="hidden"
                aria-label="Import JSON backup file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 min-h-10 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                <span>Import JSON</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 min-h-10 text-xs sm:text-sm font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset App Data</span>
              </button>
            </div>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Only Admin ({currentUser?.role}) can export, import, or reset company data.
            </span>
          )}
        </div>

        <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <p>
            This application stores data locally in your browser using{' '}
            <code className="font-mono">localStorage</code>. Records remain on
            this device and browser across refreshes.
          </p>
        </div>
      </section>

      <ConfirmationModal
        open={confirmOpen}
        tone="red"
        title="Reset Application Data?"
        description={`This will restore ${STORAGE_KEYS.root} to the initial tenders, EMD records, checklists, projects, bills, payments, notifications, and activity logs. Any custom edits made in this browser will be replaced.`}
        confirmLabel="Yes, Reset Data"
        cancelLabel="Cancel"
        onConfirm={handleConfirmReset}
        onClose={() => setConfirmOpen(false)}
      />

      <ConfirmationModal
        open={Boolean(pendingBackup)}
        tone="amber"
        title="Restore JSON Backup?"
        description={
          pendingBackup
            ? `Importing "${pendingBackup.fileName}" (${pendingBackup.counts.tenders} tenders, ${pendingBackup.counts.projects} projects, ${pendingBackup.counts.bills} bills, ${pendingBackup.counts.users} users) will replace current browser localStorage data.`
            : ''
        }
        confirmLabel="Yes, Restore Backup"
        cancelLabel="Cancel"
        onConfirm={handleConfirmImport}
        onClose={() => setPendingBackup(null)}
      />
    </div>
  )
}
