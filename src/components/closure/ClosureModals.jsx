import { useEffect, useState } from 'react'
import {
  CERT_STATUSES,
  FINAL_BILL_STATUSES,
} from '../../services/operationsWorkflow.js'
import FormModal from '../modals/FormModal.jsx'
import SelectBox from '../common/SelectBox.jsx'

export function FinalBillModal({
  open,
  project,
  closure,
  users = [],
  onSave,
  onClose,
}) {
  const [finalBillRequired, setFinalBillRequired] = useState(true)
  const [finalBillNo, setFinalBillNo] = useState('')
  const [finalBillAmount, setFinalBillAmount] = useState('')
  const [finalBillSubmittedDate, setFinalBillSubmittedDate] = useState('')
  const [finalBillStatus, setFinalBillStatus] = useState('Not Submitted')
  const [responsibleUserId, setResponsibleUserId] = useState('')
  const [finalBillNotes, setFinalBillNotes] = useState('')

  useEffect(() => {
    if (!open || !project) return
    setFinalBillRequired(closure ? closure.finalBillRequired !== false : true)
    setFinalBillNo(closure?.finalBillNo || '')
    setFinalBillAmount(
      closure?.finalBillAmount !== undefined && closure?.finalBillAmount !== null
        ? String(closure.finalBillAmount)
        : ''
    )
    setFinalBillSubmittedDate(closure?.finalBillSubmittedDate || '')
    setFinalBillStatus(closure?.finalBillStatus || 'Not Submitted')
    setResponsibleUserId(closure?.responsibleUserId || project.siteManagerId || '')
    setFinalBillNotes(closure?.finalBillNotes || '')
  }, [open, project, closure])

  if (!project) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(project.id, {
      finalBillRequired,
      finalBillNo: finalBillNo.trim(),
      finalBillAmount: Math.max(0, Number(finalBillAmount) || 0),
      finalBillSubmittedDate: finalBillSubmittedDate || null,
      finalBillStatus,
      responsibleUserId,
      finalBillNotes: finalBillNotes.trim(),
    })
    onClose()
  }

  const inputClass =
    'mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'

  return (
    <FormModal
      open={open}
      title="Update Final Bill Tracking"
      subtitle={`${project.name} (${project.workOrderNo})`}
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
            form="final-bill-form"
            className="min-h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Save Final Bill
          </button>
        </div>
      }
    >
      <form id="final-bill-form" onSubmit={handleSubmit} className="space-y-4">
        <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={finalBillRequired}
            onChange={(e) => setFinalBillRequired(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600"
          />
          <span>Final Bill required for project closure</span>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Final Bill Number
            </label>
            <input
              type="text"
              value={finalBillNo}
              onChange={(e) => setFinalBillNo(e.target.value)}
              placeholder="e.g. FB-01/PWD/408"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Final Bill Amount (₹)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={finalBillAmount}
              onChange={(e) => setFinalBillAmount(e.target.value)}
              placeholder="0"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Final Bill Status
            </label>
            <SelectBox
              value={finalBillStatus}
              onChange={(e) => setFinalBillStatus(e.target.value)}
              className={inputClass}
            >
              {FINAL_BILL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectBox>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Submission Date
            </label>
            <input
              type="date"
              value={finalBillSubmittedDate}
              onChange={(e) => setFinalBillSubmittedDate(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Responsible Employee
          </label>
          <SelectBox
            value={responsibleUserId}
            onChange={(e) => setResponsibleUserId(e.target.value)}
            className={inputClass}
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.designation})
              </option>
            ))}
          </SelectBox>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Final Bill Notes
          </label>
          <textarea
            rows={2}
            value={finalBillNotes}
            onChange={(e) => setFinalBillNotes(e.target.value)}
            placeholder="Joint measurement, audit, or clearance notes"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}

export function CompletionCertModal({
  open,
  project,
  closure,
  onSave,
  onClose,
}) {
  const [completionCertStatus, setCompletionCertStatus] = useState('Pending')
  const [completionCertRef, setCompletionCertRef] = useState('')
  const [completionCertSubmittedDate, setCompletionCertSubmittedDate] = useState('')
  const [completionCertDate, setCompletionCertDate] = useState('')
  const [completionCertNotes, setCompletionCertNotes] = useState('')

  useEffect(() => {
    if (!open || !project) return
    setCompletionCertStatus(closure?.completionCertStatus || 'Pending')
    setCompletionCertRef(closure?.completionCertRef || '')
    setCompletionCertSubmittedDate(closure?.completionCertSubmittedDate || '')
    setCompletionCertDate(closure?.completionCertDate || '')
    setCompletionCertNotes(closure?.completionCertNotes || '')
  }, [open, project, closure])

  if (!project) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(project.id, {
      completionCertStatus,
      completionCertRef: completionCertRef.trim(),
      completionCertSubmittedDate: completionCertSubmittedDate || null,
      completionCertDate:
        completionCertStatus === 'Received'
          ? completionCertDate || new Date().toISOString().slice(0, 10)
          : completionCertDate || null,
      completionCertNotes: completionCertNotes.trim(),
    })
    onClose()
  }

  const inputClass =
    'mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'

  return (
    <FormModal
      open={open}
      title="Update Completion Certificate"
      subtitle={`${project.name} (${project.workOrderNo})`}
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
            form="cert-form"
            className="min-h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Save Certificate
          </button>
        </div>
      }
    >
      <form id="cert-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Certificate Status
            </label>
            <SelectBox
              value={completionCertStatus}
              onChange={(e) => setCompletionCertStatus(e.target.value)}
              className={inputClass}
            >
              {CERT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectBox>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Certificate Reference Number
            </label>
            <input
              type="text"
              value={completionCertRef}
              onChange={(e) => setCompletionCertRef(e.target.value)}
              placeholder="e.g. PWD/CC/2026-408"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Submission Date
            </label>
            <input
              type="date"
              value={completionCertSubmittedDate}
              onChange={(e) => setCompletionCertSubmittedDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Received Date
            </label>
            <input
              type="date"
              value={completionCertDate}
              onChange={(e) => setCompletionCertDate(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Certificate Notes
          </label>
          <textarea
            rows={2}
            value={completionCertNotes}
            onChange={(e) => setCompletionCertNotes(e.target.value)}
            placeholder="Authority inspection or defect liability notes"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}
