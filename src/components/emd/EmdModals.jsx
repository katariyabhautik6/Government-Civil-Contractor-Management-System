import { useEffect, useState } from 'react'
import { AlertCircle, History, IndianRupee } from 'lucide-react'
import { ROLES } from '../../app/permissions.js'
import { getEmdRemainingBalance } from '../../services/calculations.js'
import {
  formatCurrencyINR,
  formatDateShort,
  formatDateTimeIN,
} from '../../utils/formatters.js'
import StatusBadge from '../common/StatusBadge.jsx'
import FormModal from '../modals/FormModal.jsx'
import SelectBox from '../common/SelectBox.jsx'

export function EmdFollowUpModal({
  open,
  record,
  users = [],
  isAdmin = false,
  onSave,
  onClose,
}) {
  const [status, setStatus] = useState('Pending')
  const [followUpDate, setFollowUpDate] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open || !record) return
    setStatus(record.status || 'Pending')
    setFollowUpDate(record.followUpDate || '')
    setAssignedTo(record.assignedTo || '')
    setNotes(record.notes || '')
  }, [open, record])

  if (!record) return null

  const remaining = getEmdRemainingBalance(record)

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(record.id, {
      status,
      followUpDate,
      notes,
      ...(isAdmin ? { assignedTo } : {}),
    })
  }

  return (
    <FormModal
      open={open}
      title="Update EMD Follow-Up"
      subtitle={`${record.id} • ${record.tenderRefNo}`}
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
            form="emd-followup-form"
            className="min-h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Save Follow-Up
          </button>
        </div>
      }
    >
      <form id="emd-followup-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1 dark:bg-slate-800/60">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {record.tenderTitle}
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            EMD Ref: <strong>{record.emdRefNo}</strong> • Remaining Balance:{' '}
            <strong className="text-amber-600 dark:text-amber-400">
              {formatCurrencyINR(remaining)}
            </strong>
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Follow-Up Status
            </label>
            <SelectBox
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={remaining <= 0}
              className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Pending">Pending</option>
              <option value="Follow-up Required">Follow-up Required</option>
              {remaining > 0 && (record.refundedAmount || 0) > 0 && (
                <option value="Partially Received">Partially Received</option>
              )}
            </SelectBox>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Next Follow-Up Date
            </label>
            <input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {isAdmin && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Responsible Tender Person
            </label>
            <SelectBox
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {users
                .filter((u) => u.role === ROLES.TENDER_PERSON || u.role === ROLES.ADMIN)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.office})
                  </option>
                ))}
            </SelectBox>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Follow-Up Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Department contact, letter dispatch number, or treasury remarks"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}

export function EmdRefundModal({ open, record, onRecordRefund, onClose }) {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [referenceNo, setReferenceNo] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !record) return
    const remaining = getEmdRemainingBalance(record)
    setAmount(remaining > 0 ? String(remaining) : '')
    setDate(new Date().toISOString().slice(0, 10))
    setReferenceNo('')
    setNotes('')
    setError('')
  }, [open, record])

  if (!record) return null

  const remaining = getEmdRemainingBalance(record)

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const res = onRecordRefund(record.id, {
      amount: Number(amount),
      date,
      referenceNo,
      notes,
    })
    if (!res.ok) {
      setError(res.error)
      return
    }
    onClose()
  }

  return (
    <FormModal
      open={open}
      title="Record EMD Refund Entry"
      subtitle={`Remaining Balance: ${formatCurrencyINR(remaining)}`}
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
            form="emd-refund-form"
            className="min-h-10 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
          >
            Save Refund Entry
          </button>
        </div>
      }
    >
      <form id="emd-refund-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Total EMD</p>
            <p className="mt-0.5 font-bold">{formatCurrencyINR(record.emdAmount)}</p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Refunded</p>
            <p className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrencyINR(record.refundedAmount || 0)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Remaining</p>
            <p className="mt-0.5 font-bold text-amber-600 dark:text-amber-400">
              {formatCurrencyINR(remaining)}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Refund Amount Received (₹) *
            </label>
            <input
              type="number"
              min="1"
              max={remaining}
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Enter partial amount to mark Partially Received, or full balance to mark Received.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Refund Received Date *
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Bank / UTR / Cheque Reference
          </label>
          <input
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder="e.g. NEFT-CR-884102"
            className="mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Bank credit remarks or tranche details"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}

export function EmdDetailModal({ open, record, ownerName, onClose }) {
  if (!record) return null
  const remaining = getEmdRemainingBalance(record)

  return (
    <FormModal
      open={open}
      title="EMD Recovery Details"
      subtitle={`${record.id} • ${record.tenderRefNo}`}
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Close
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge
            label={record.status}
            tone={
              record.status === 'Received'
                ? 'green'
                : record.status === 'Partially Received'
                  ? 'blue'
                  : record.status === 'Follow-up Required'
                    ? 'red'
                    : 'orange'
            }
          />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Responsible: <strong>{ownerName}</strong>
          </span>
        </div>

        <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1.5 dark:bg-slate-800/50">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {record.tenderTitle}
          </p>
          <p>
            <strong>Tender Ref:</strong> {record.tenderRefNo} •{' '}
            <strong>EMD Ref:</strong> {record.emdRefNo}
          </p>
          <p>
            <strong>Follow-up Date:</strong> {formatDateShort(record.followUpDate)} •{' '}
            <strong>Received Date:</strong> {formatDateShort(record.refundReceivedDate)}
          </p>
          {record.notes && (
            <p>
              <strong>Notes:</strong> {record.notes}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">EMD Amount</p>
            <p className="mt-1 font-bold">{formatCurrencyINR(record.emdAmount)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">Refunded</p>
            <p className="mt-1 font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrencyINR(record.refundedAmount || 0)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">Balance</p>
            <p className="mt-1 font-bold text-amber-600 dark:text-amber-400">
              {formatCurrencyINR(remaining)}
            </p>
          </div>
        </div>

        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
            <IndianRupee className="h-3.5 w-3.5" />
            <span>Refund Entries ({(record.refundEntries || []).length})</span>
          </p>
          {(!record.refundEntries || record.refundEntries.length === 0) ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No refund entries recorded yet.
            </p>
          ) : (
            <div className="space-y-2">
              {record.refundEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                      +{formatCurrencyINR(entry.amount)}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {entry.referenceNo} • {entry.notes || 'Recorded'}
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-slate-500 dark:text-slate-400">
                    <p>{formatDateShort(entry.date)}</p>
                    <p>{entry.recordedBy}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
            <History className="h-3.5 w-3.5" />
            <span>Activity History</span>
          </p>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {(record.history || []).map((h) => (
              <div
                key={h.id}
                className="rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{h.action}</span>
                  <span className="text-[11px] text-slate-500">
                    {formatDateTimeIN(h.timestamp)}
                  </span>
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                  {h.details}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  By {h.userName}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </FormModal>
  )
}
