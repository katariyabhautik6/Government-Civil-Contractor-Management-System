import { useEffect, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { ROLES } from '../../app/permissions.js'
import {
  BID_STAGES,
  TENDER_OUTCOMES,
  validateTenderInput,
} from '../../services/tenderWorkflow.js'
import FormModal from '../modals/FormModal.jsx'
import SelectBox from '../common/SelectBox.jsx'

const EMPTY_FORM = {
  title: '',
  department: '',
  description: '',
  referenceNo: '',
  location: '',
  office: 'Mumbai',
  category: 'Road',
  estimatedValue: '',
  emdAmount: '',
  emdRefNo: '',
  expenses: '0',
  submissionDate: new Date().toISOString().slice(0, 10),
  deadlineDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  assignedTo: '',
  bidStage: 'Not Started',
  outcome: 'In Process',
  notes: '',
}

export default function TenderFormModal({
  open,
  initialTender = null,
  tenderPersons = [],
  isAdmin = false,
  onSave,
  onClose,
}) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})

  const activeTenderEmployees = tenderPersons.filter(
    (u) => u.role === ROLES.TENDER_PERSON && u.active !== false
  )

  useEffect(() => {
    if (!open) return
    if (initialTender) {
      setForm({
        title: initialTender.title || initialTender.tenderName || '',
        department: initialTender.department || '',
        description: initialTender.description || '',
        referenceNo: initialTender.referenceNo || initialTender.referenceNumber || '',
        location: initialTender.location || '',
        office: initialTender.office || 'Mumbai',
        category: initialTender.category || 'Road',
        estimatedValue: String(initialTender.estimatedValue ?? ''),
        emdAmount: String(initialTender.emdAmount ?? ''),
        emdRefNo: initialTender.emdRefNo || initialTender.emdReference || '',
        expenses: String(initialTender.expenses ?? '0'),
        submissionDate: initialTender.submissionDate || '',
        deadlineDate: initialTender.deadlineDate || initialTender.submissionDate || '',
        assignedTo: initialTender.assignedTo || '',
        bidStage: initialTender.bidStage || 'Not Started',
        outcome: initialTender.outcome || 'In Process',
        notes: initialTender.notes || '',
      })
    } else {
      setForm({
        ...EMPTY_FORM,
        assignedTo: activeTenderEmployees[0]?.id || '',
      })
    }
    setErrors({})
  }, [open, initialTender])

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      ...form,
      estimatedValue: Number(form.estimatedValue || 0),
      emdAmount: Number(form.emdAmount || 0),
      expenses: Number(form.expenses || 0),
    }

    const check = validateTenderInput(payload, {
      allowUnassigned: Boolean(initialTender && isAdmin),
    })
    if (!check.valid) {
      setErrors(check.errors)
      return
    }

    onSave(payload)
  }

  const inputClass =
    'mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:disabled:bg-slate-800'

  const labelClass =
    'block text-xs font-semibold text-slate-700 dark:text-slate-300'

  return (
    <FormModal
      open={open}
      title={initialTender ? 'Update Tender' : 'Create New Tender'}
      subtitle={
        initialTender
          ? `Tender ID: ${initialTender.id} • Ref: ${initialTender.referenceNo}`
          : 'Auto-generates Tender ID and saves immediately to localStorage'
      }
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="tender-form"
            className="min-h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            {initialTender ? 'Save Changes' : 'Create Tender'}
          </button>
        </div>
      }
    >
      <form id="tender-form" onSubmit={handleSubmit} className="space-y-4">
        {Object.keys(errors).length > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Please fix the highlighted validation errors below.</span>
          </div>
        )}

        <div>
          <label className={labelClass}>Tender Name *</label>
          <input
            type="text"
            value={form.title}
            disabled={!isAdmin && Boolean(initialTender)}
            onChange={(e) => setField('title', e.target.value)}
            placeholder="e.g. Western Express Service Road Resurfacing"
            className={inputClass}
          />
          {errors.title && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {errors.title}
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>Tender Description</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setField('description', e.target.value)}
            placeholder="Scope of civil work, package summary, or tender authority brief"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Reference Number *</label>
            <input
              type="text"
              value={form.referenceNo}
              disabled={!isAdmin && Boolean(initialTender)}
              onChange={(e) => setField('referenceNo', e.target.value)}
              placeholder="e.g. PWD/MUM/2026/RD-501"
              className={inputClass}
            />
            {errors.referenceNo && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.referenceNo}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Department / Authority</label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setField('department', e.target.value)}
              placeholder="e.g. BMC / PWD / SMC"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Work Category</label>
            <SelectBox
              value={form.category}
              onChange={(e) => setField('category', e.target.value)}
              className={inputClass}
            >
              <option value="Road">Road</option>
              <option value="Drainage">Drainage</option>
              <option value="Building">Building</option>
              <option value="Other">Other</option>
            </SelectBox>
          </div>

          <div>
            <label className={labelClass}>Office / Region</label>
            <SelectBox
              value={form.office}
              onChange={(e) => setField('office', e.target.value)}
              className={inputClass}
            >
              <option value="Mumbai">Mumbai</option>
              <option value="Gujarat">Gujarat</option>
              <option value="Other">Other</option>
            </SelectBox>
          </div>

          <div>
            <label className={labelClass}>Tender Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setField('location', e.target.value)}
              placeholder="City / Site area"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Estimated Value (₹)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={form.estimatedValue}
              onChange={(e) => setField('estimatedValue', e.target.value)}
              placeholder="0"
              className={inputClass}
            />
            {errors.estimatedValue && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.estimatedValue}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>EMD Amount (₹)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={form.emdAmount}
              onChange={(e) => setField('emdAmount', e.target.value)}
              placeholder="0"
              className={inputClass}
            />
            {errors.emdAmount && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.emdAmount}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Tender Expenses (₹)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={form.expenses}
              onChange={(e) => setField('expenses', e.target.value)}
              placeholder="0"
              className={inputClass}
            />
            {errors.expenses && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.expenses}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>EMD Transaction / Ref No.</label>
            <input
              type="text"
              value={form.emdRefNo}
              onChange={(e) => setField('emdRefNo', e.target.value)}
              placeholder="e.g. DD-SBI-881209 / BG-HDFC-..."
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>
              Assigned Tender Person {initialTender && isAdmin ? '' : '*'}
            </label>
            <SelectBox
              value={form.assignedTo}
              disabled={!isAdmin}
              onChange={(e) => setField('assignedTo', e.target.value)}
              className={inputClass}
            >
              <option value="">
                {initialTender && isAdmin
                  ? 'Unassigned (Remove Assignment)'
                  : 'Select Tender Person'}
              </option>
              {activeTenderEmployees.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name} ({person.office})
                </option>
              ))}
            </SelectBox>
            {errors.assignedTo && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.assignedTo}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Submission Date *</label>
            <input
              type="date"
              value={form.submissionDate}
              onChange={(e) => setField('submissionDate', e.target.value)}
              className={inputClass}
            />
            {errors.submissionDate && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.submissionDate}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Deadline Date</label>
            <input
              type="date"
              value={form.deadlineDate}
              onChange={(e) => setField('deadlineDate', e.target.value)}
              className={inputClass}
            />
            {errors.deadlineDate && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.deadlineDate}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Bid Stage</label>
            <SelectBox
              value={form.bidStage}
              onChange={(e) => setField('bidStage', e.target.value)}
              className={inputClass}
            >
              {BID_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </SelectBox>
          </div>

          <div>
            <label className={labelClass}>Tender Outcome</label>
            <SelectBox
              value={form.outcome}
              onChange={(e) => setField('outcome', e.target.value)}
              className={inputClass}
            >
              {TENDER_OUTCOMES.map((outcome) => (
                <option key={outcome} value={outcome}>
                  {outcome}
                </option>
              ))}
            </SelectBox>
            {errors.outcome && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.outcome}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className={labelClass}>Notes</label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setField('notes', e.target.value)}
            placeholder="Bid remarks, BOQ clarifications, or follow-up context"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}
