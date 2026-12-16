import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Sparkles } from 'lucide-react'
import { ROLES } from '../../app/permissions.js'
import { calculateDurationMonths } from '../../services/calculations.js'
import {
  PROJECT_STATUSES,
  validateProjectInput,
} from '../../services/projectWorkflow.js'
import FormModal from '../modals/FormModal.jsx'
import SelectBox from '../common/SelectBox.jsx'

const EMPTY_FORM = {
  tenderId: '',
  tenderRefNo: '',
  name: '',
  department: '',
  category: 'Road',
  address: '',
  city: '',
  state: '',
  office: 'Mumbai',
  workOrderNo: '',
  contractValue: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
  durationMonths: '12',
  siteManagerId: '',
  status: 'Active',
  monthlyPhysicalTarget: '',
  notes: '',
}

export default function ProjectFormModal({
  open,
  initialProject = null,
  initialTenderId = '',
  existingProjects = [],
  wonTenders = [],
  users = [],
  onSave,
  onClose,
}) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [durationManual, setDurationManual] = useState(false)
  const [errors, setErrors] = useState({})

  const siteManagers = useMemo(
    () => users.filter((u) => u.role === ROLES.SITE_MANAGER && u.active !== false),
    [users]
  )

  const linkedTenderIds = useMemo(
    () =>
      new Set(
        existingProjects
          .filter((p) => p.tenderId && p.id !== initialProject?.id)
          .map((p) => p.tenderId)
      ),
    [existingProjects, initialProject]
  )

  const availableWonTenders = useMemo(
    () => wonTenders.filter((t) => !linkedTenderIds.has(t.id)),
    [wonTenders, linkedTenderIds]
  )

  useEffect(() => {
    if (!open) return
    if (initialProject) {
      setForm({
        tenderId: initialProject.tenderId || '',
        tenderRefNo: initialProject.tenderRefNo || '',
        name: initialProject.name || '',
        department: initialProject.department || '',
        category: initialProject.category || 'Road',
        address: initialProject.address || '',
        city: initialProject.city || '',
        state: initialProject.state || '',
        office: initialProject.office || 'Mumbai',
        workOrderNo: initialProject.workOrderNo || '',
        contractValue: String(initialProject.contractValue ?? ''),
        startDate: initialProject.startDate || '',
        endDate: initialProject.endDate || '',
        durationMonths: String(initialProject.durationMonths ?? '12'),
        siteManagerId: initialProject.siteManagerId || '',
        status: initialProject.status || 'Active',
        monthlyPhysicalTarget:
          initialProject.monthlyPhysicalTarget === null ||
          initialProject.monthlyPhysicalTarget === undefined
            ? ''
            : String(initialProject.monthlyPhysicalTarget),
        notes: initialProject.notes || '',
      })
      setDurationManual(true)
    } else {
      const start = EMPTY_FORM.startDate
      const end = EMPTY_FORM.endDate
      const calcDur = calculateDurationMonths(start, end) || 12
      const presetTender = initialTenderId
        ? wonTenders.find((t) => t.id === initialTenderId && !linkedTenderIds.has(t.id))
        : null
      if (presetTender) {
        const locParts = String(presetTender.location || '').split(',')
        setForm({
          ...EMPTY_FORM,
          tenderId: presetTender.id,
          tenderRefNo: presetTender.referenceNo || '',
          name: presetTender.title || '',
          department: presetTender.department || '',
          category: presetTender.category || 'Road',
          office: presetTender.office || 'Mumbai',
          city: locParts[0]?.trim() || '',
          state:
            locParts[1]?.trim() ||
            (presetTender.office === 'Gujarat'
              ? 'Gujarat'
              : presetTender.office === 'Mumbai'
                ? 'Maharashtra'
                : ''),
          contractValue: String(presetTender.estimatedValue || ''),
          workOrderNo: `WO/${presetTender.office?.slice(0, 3).toUpperCase() || 'PRJ'}/2026`,
          notes: presetTender.notes || '',
          durationMonths: String(calcDur),
          siteManagerId: siteManagers[0]?.id || '',
        })
      } else {
        setForm({
          ...EMPTY_FORM,
          durationMonths: String(calcDur),
          siteManagerId: siteManagers[0]?.id || '',
        })
      }
      setDurationManual(false)
    }
    setErrors({})
  }, [open, initialProject, initialTenderId, siteManagers])

  const setField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      if ((key === 'startDate' || key === 'endDate') && !durationManual) {
        const autoDur = calculateDurationMonths(next.startDate, next.endDate)
        if (autoDur !== null) {
          next.durationMonths = String(autoDur)
        }
      }
      return next
    })
    setErrors((prev) => {
      if (!prev[key]) return prev
      const copy = { ...prev }
      delete copy[key]
      return copy
    })
  }

  const handlePrefillFromTender = (tenderId) => {
    if (!tenderId) {
      setForm((prev) => ({ ...prev, tenderId: '', tenderRefNo: '' }))
      return
    }
    const tender = wonTenders.find((t) => t.id === tenderId)
    if (!tender) return

    const locParts = String(tender.location || '').split(',')
    setForm((prev) => ({
      ...prev,
      tenderId: tender.id,
      tenderRefNo: tender.referenceNo || '',
      name: tender.title || prev.name,
      department: tender.department || prev.department,
      category: tender.category || prev.category,
      office: tender.office || prev.office,
      city: locParts[0]?.trim() || prev.city,
      state:
        locParts[1]?.trim() ||
        (tender.office === 'Gujarat'
          ? 'Gujarat'
          : tender.office === 'Mumbai'
            ? 'Maharashtra'
            : prev.state),
      contractValue: String(tender.estimatedValue || prev.contractValue || ''),
      workOrderNo:
        prev.workOrderNo || `WO/${tender.office?.slice(0, 3).toUpperCase() || 'PRJ'}/2026`,
      notes: tender.notes || prev.notes,
    }))
    setErrors((prev) => {
      const copy = { ...prev }
      delete copy.tenderId
      return copy
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const check = validateProjectInput(form, existingProjects, initialProject?.id)
    if (!check.valid) {
      setErrors(check.errors)
      return
    }
    onSave({
      ...form,
      tenderId: form.tenderId || null,
      contractValue: Number(form.contractValue || 0),
      durationMonths: Number(form.durationMonths || 1),
      monthlyPhysicalTarget:
        form.monthlyPhysicalTarget === '' ? null : Number(form.monthlyPhysicalTarget),
    })
  }

  const inputClass =
    'mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
  const labelClass =
    'block text-xs font-semibold text-slate-700 dark:text-slate-300'

  return (
    <FormModal
      open={open}
      title={initialProject ? 'Edit Work Order / Project' : 'Create Work Order / Project'}
      subtitle={
        initialProject
          ? `Project ID: ${initialProject.id} • WO: ${initialProject.workOrderNo}`
          : 'Create directly or prefill from an unlinked Won Tender'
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
            form="project-form"
            className="min-h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            {initialProject ? 'Save Project' : 'Create Project'}
          </button>
        </div>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="space-y-4">
        {Object.keys(errors).length > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Please fix the highlighted validation errors below.</span>
          </div>
        )}

        {/* Won Tender Prefill */}
        {!initialProject && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 dark:border-blue-800/70 dark:bg-blue-500/10">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-blue-800 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Link &amp; Prefill from Won Tender (Optional)</span>
            </label>
            <SelectBox
              value={form.tenderId}
              onChange={(e) => handlePrefillFromTender(e.target.value)}
              className="mt-1.5 w-full min-h-10 rounded-xl border border-blue-200 bg-white px-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">Create standalone work order (no linked tender)</option>
              {availableWonTenders.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.referenceNo} — {t.title}
                </option>
              ))}
            </SelectBox>
            {errors.tenderId && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.tenderId}
              </p>
            )}
          </div>
        )}

        <div>
          <label className={labelClass}>Project Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setField('name', e.target.value)}
            placeholder="e.g. Western Express Highway Service Road"
            className={inputClass}
          />
          {errors.name && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name}</p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Work Order Reference No. *</label>
            <input
              type="text"
              value={form.workOrderNo}
              onChange={(e) => setField('workOrderNo', e.target.value)}
              placeholder="e.g. WO/PWD/MUM/2026-22"
              className={inputClass}
            />
            {errors.workOrderNo && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.workOrderNo}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Department / Client Name *</label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setField('department', e.target.value)}
              placeholder="e.g. PWD Maharashtra / SMC"
              className={inputClass}
            />
            {errors.department && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.department}
              </p>
            )}
          </div>
        </div>

        {form.tenderRefNo && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Preserved Tender Ref: <strong className="font-mono">{form.tenderRefNo}</strong>
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Category</label>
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
            <label className={labelClass}>Region / Office</label>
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
            <label className={labelClass}>Project Status</label>
            <SelectBox
              value={form.status}
              onChange={(e) => setField('status', e.target.value)}
              className={inputClass}
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectBox>
          </div>
        </div>

        <div>
          <label className={labelClass}>Site Address</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setField('address', e.target.value)}
            placeholder="Street / chainage / plot number"
            className={inputClass}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>City</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setField('city', e.target.value)}
              placeholder="e.g. Thane, Surat, Ahmedabad"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>State</label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => setField('state', e.target.value)}
              placeholder="e.g. Maharashtra, Gujarat"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Contract Value (₹) *</label>
            <input
              type="number"
              min="0"
              step="1"
              value={form.contractValue}
              onChange={(e) => setField('contractValue', e.target.value)}
              placeholder="e.g. 180000000"
              className={inputClass}
            />
            {errors.contractValue && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.contractValue}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Assigned Site Manager *</label>
            <SelectBox
              value={form.siteManagerId}
              onChange={(e) => setField('siteManagerId', e.target.value)}
              className={inputClass}
            >
              <option value="">Select Site Manager</option>
              {siteManagers.map((sm) => (
                <option key={sm.id} value={sm.id}>
                  {sm.name} ({sm.office})
                </option>
              ))}
            </SelectBox>
            {errors.siteManagerId && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.siteManagerId}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Start Date *</label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setField('startDate', e.target.value)}
              className={inputClass}
            />
            {errors.startDate && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.startDate}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>End Date *</label>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setField('endDate', e.target.value)}
              className={inputClass}
            />
            {errors.endDate && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.endDate}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Duration (Months) *</label>
            <input
              type="number"
              min="1"
              step="1"
              value={form.durationMonths}
              onChange={(e) => {
                setDurationManual(true)
                setField('durationMonths', e.target.value)
              }}
              className={inputClass}
            />
            {errors.durationMonths && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.durationMonths}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className={labelClass}>
            Monthly Physical Progress Target (% per month — Optional)
          </label>
          <input
            type="number"
            min="0"
            max="100"
            step="1"
            value={form.monthlyPhysicalTarget}
            onChange={(e) => setField('monthlyPhysicalTarget', e.target.value)}
            placeholder="e.g. 10"
            className={inputClass}
          />
          {errors.monthlyPhysicalTarget && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {errors.monthlyPhysicalTarget}
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>Work Order Notes</label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setField('notes', e.target.value)}
            placeholder="Scope, mobilization remarks, or baseline conditions"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}
