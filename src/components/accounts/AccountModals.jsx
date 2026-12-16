import { useEffect, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { sanitizeMoney } from '../../services/calculations.js'
import {
  PAYMENT_METHODS,
  validateBillInput,
} from '../../services/operationsWorkflow.js'
import { formatCurrencyINR } from '../../utils/formatters.js'
import FormModal from '../modals/FormModal.jsx'
import SelectBox from '../common/SelectBox.jsx'

export function BillFormModal({
  open,
  initialBill = null,
  projects = [],
  onSave,
  onClose,
}) {
  const [billNo, setBillNo] = useState('')
  const [projectId, setProjectId] = useState('')
  const [billDate, setBillDate] = useState(new Date().toISOString().slice(0, 10))
  const [amount, setAmount] = useState('')
  const [isFinalBill, setIsFinalBill] = useState(false)
  const [description, setDescription] = useState('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    if (initialBill) {
      setBillNo(initialBill.billNo || '')
      setProjectId(initialBill.projectId || '')
      setBillDate(initialBill.billDate || '')
      setAmount(String(initialBill.amount ?? ''))
      setIsFinalBill(Boolean(initialBill.isFinalBill))
      setDescription(initialBill.description || '')
      setNotes(initialBill.notes || '')
    } else {
      setBillNo('')
      setProjectId(projects[0]?.id || '')
      setBillDate(new Date().toISOString().slice(0, 10))
      setAmount('')
      setIsFinalBill(false)
      setDescription('')
      setNotes('')
    }
    setErrors({})
  }, [open, initialBill, projects])

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      billNo,
      projectId,
      billDate,
      amount: Number(amount),
      isFinalBill,
      description,
      notes,
    }
    const check = validateBillInput(payload, initialBill)
    if (!check.valid) {
      setErrors(check.errors)
      return
    }
    onSave(payload)
  }

  const inputClass =
    'mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
  const labelClass =
    'block text-xs font-semibold text-slate-700 dark:text-slate-300'

  return (
    <FormModal
      open={open}
      title={initialBill ? 'Edit Bill' : 'Create Project Bill'}
      subtitle={
        initialBill
          ? `Bill ID: ${initialBill.id} • Received: ${formatCurrencyINR(initialBill.receivedAmount)}`
          : 'Auto-generates Bill ID and links to selected Work Order'
      }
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
            form="bill-form"
            className="min-h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            {initialBill ? 'Save Bill' : 'Create Bill'}
          </button>
        </div>
      }
    >
      <form id="bill-form" onSubmit={handleSubmit} className="space-y-4">
        {Object.keys(errors).length > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Please fix the validation errors below.</span>
          </div>
        )}

        <div>
          <label className={labelClass}>Linked Project *</label>
          <SelectBox
            value={projectId}
            disabled={Boolean(initialBill)}
            onChange={(e) => setProjectId(e.target.value)}
            className={inputClass}
          >
            <option value="">Select Project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.workOrderNo} — {p.name}
              </option>
            ))}
          </SelectBox>
          {errors.projectId && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {errors.projectId}
            </p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Bill Number *</label>
            <input
              type="text"
              value={billNo}
              onChange={(e) => setBillNo(e.target.value)}
              placeholder="e.g. RA-03/PWD/401"
              className={inputClass}
            />
            {errors.billNo && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.billNo}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Bill Date *</label>
            <input
              type="date"
              value={billDate}
              onChange={(e) => setBillDate(e.target.value)}
              className={inputClass}
            />
            {errors.billDate && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.billDate}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 items-center">
          <div>
            <label className={labelClass}>Bill Amount (₹) *</label>
            <input
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 15000000"
              className={inputClass}
            />
            {errors.amount && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.amount}
              </p>
            )}
          </div>

          <label className="flex items-center gap-2.5 pt-5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={isFinalBill}
              onChange={(e) => setIsFinalBill(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <span>Mark as Project Final Bill</span>
          </label>
        </div>

        <div>
          <label className={labelClass}>Bill Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. 3rd RA Bill — PQC Concreting Km 2–5"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Department submission or audit notes"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}

export function PaymentEntryModal({ open, bill, onRecordPayment, onClose }) {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [referenceNo, setReferenceNo] = useState('')
  const [method, setMethod] = useState(PAYMENT_METHODS[0])
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open || !bill) return
    const balance = Math.max(
      0,
      sanitizeMoney(bill.amount) - sanitizeMoney(bill.receivedAmount)
    )
    setAmount(balance > 0 ? String(balance) : '')
    setDate(new Date().toISOString().slice(0, 10))
    setReferenceNo('')
    setMethod(PAYMENT_METHODS[0])
    setNotes('')
    setErrors({})
  }, [open, bill])

  if (!bill) return null

  const balance = Math.max(
    0,
    sanitizeMoney(bill.amount) - sanitizeMoney(bill.receivedAmount)
  )

  const handleSubmit = (e) => {
    e.preventDefault()
    setErrors({})
    const res = onRecordPayment({
      billId: bill.id,
      amount: Number(amount),
      date,
      referenceNo,
      method,
      notes,
    })
    if (!res.ok) {
      setErrors(res.errors || { amount: 'Unable to record payment.' })
      return
    }
    onClose()
  }

  const inputClass =
    'mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'

  return (
    <FormModal
      open={open}
      title="Record Payment Against Bill"
      subtitle={`${bill.billNo} • Remaining Balance: ${formatCurrencyINR(balance)}`}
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
            form="payment-entry-form"
            className="min-h-10 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
          >
            Record Payment
          </button>
        </div>
      }
    >
      <form id="payment-entry-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Bill Amount</p>
            <p className="mt-0.5 font-bold">{formatCurrencyINR(bill.amount)}</p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Received</p>
            <p className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrencyINR(bill.receivedAmount)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Balance</p>
            <p className="mt-0.5 font-bold text-amber-600 dark:text-amber-400">
              {formatCurrencyINR(balance)}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Payment Amount (₹) *
            </label>
            <input
              type="number"
              min="1"
              max={balance}
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={inputClass}
            />
            {errors.amount && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.amount}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Received Date *
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
            {errors.date && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.date}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Payment Reference / UTR *
            </label>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. UTR-HDFC-774102"
              className={inputClass}
            />
            {errors.referenceNo && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.referenceNo}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Payment Method
            </label>
            <SelectBox
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className={inputClass}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </SelectBox>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Partial tranche notes, TDS deduction remarks, etc."
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}

export function ReversePaymentModal({ open, payment, onReverse, onClose }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setReason('')
    setError('')
  }, [open, payment])

  if (!payment) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    const res = onReverse(payment.id, reason)
    if (!res.ok) {
      setError(res.error)
      return
    }
    onClose()
  }

  return (
    <FormModal
      open={open}
      title="Reverse Payment (Audit Trail)"
      subtitle={`${payment.id} • ${formatCurrencyINR(payment.amount)} (${payment.referenceNo})`}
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
            form="reverse-payment-form"
            className="min-h-10 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
          >
            Confirm Reversal
          </button>
        </div>
      }
    >
      <form id="reverse-payment-form" onSubmit={handleSubmit} className="space-y-3">
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Payment history is never silently deleted. Reversing marks this entry
          as reversed with an audit reason and recalculates the bill balance.
        </p>
        {error && (
          <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </p>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Audit Reason for Reversal *
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Cheque bounced / entered wrong UTR amount"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}
