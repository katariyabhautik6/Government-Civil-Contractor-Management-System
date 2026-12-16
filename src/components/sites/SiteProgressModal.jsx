import { useEffect, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { validateProgressUpdateInput } from '../../services/projectWorkflow.js'
import FormModal from '../modals/FormModal.jsx'
import SelectBox from '../common/SelectBox.jsx'

export default function SiteProgressModal({
  open,
  project = null,
  selectableProjects = [],
  currentUser,
  onSubmitUpdate,
  onClose,
}) {
  const [projectId, setProjectId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [physicalProgress, setPhysicalProgress] = useState('')
  const [financialProgress, setFinancialProgress] = useState('')
  const [monthlyPhysicalActual, setMonthlyPhysicalActual] = useState('')
  const [workCompleted, setWorkCompleted] = useState('')
  const [workPending, setWorkPending] = useState('')
  const [issues, setIssues] = useState('')
  const [nextTarget, setNextTarget] = useState('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})

  const activeProject =
    project || selectableProjects.find((p) => p.id === projectId) || null

  useEffect(() => {
    if (!open) return
    const target = project || selectableProjects[0] || null
    setProjectId(target?.id || '')
    setDate(new Date().toISOString().slice(0, 10))
    setPhysicalProgress(
      target ? String(target.physicalProgress ?? 0) : '0'
    )
    setFinancialProgress(
      target ? String(target.financialProgress ?? 0) : '0'
    )
    setMonthlyPhysicalActual('')
    setWorkCompleted('')
    setWorkPending('')
    setIssues('')
    setNextTarget('')
    setNotes('')
    setErrors({})
  }, [open, project, selectableProjects])

  const handleProjectChange = (nextId) => {
    setProjectId(nextId)
    const found = selectableProjects.find((p) => p.id === nextId)
    if (found) {
      setPhysicalProgress(String(found.physicalProgress ?? 0))
      setFinancialProgress(String(found.financialProgress ?? 0))
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      projectId: project ? project.id : projectId,
      date,
      physicalProgress,
      financialProgress,
      monthlyPhysicalActual,
      workCompleted,
      workPending,
      issues,
      nextTarget,
      notes,
    }
    const check = validateProgressUpdateInput(payload)
    if (!check.valid) {
      setErrors(check.errors)
      return
    }
    onSubmitUpdate(payload)
    onClose()
  }

  const inputClass =
    'mt-1 w-full min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
  const labelClass =
    'block text-xs font-semibold text-slate-700 dark:text-slate-300'

  return (
    <FormModal
      open={open}
      title="Submit Site Progress Update"
      subtitle={
        activeProject
          ? `${activeProject.name} (${activeProject.workOrderNo})`
          : 'Select an assigned site'
      }
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="site-progress-form"
            className="min-h-11 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Save Progress Update
          </button>
        </div>
      }
    >
      <form id="site-progress-form" onSubmit={handleSubmit} className="space-y-4">
        {Object.keys(errors).length > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Please fix the validation errors below.</span>
          </div>
        )}

        {!project && (
          <div>
            <label className={labelClass}>Project / Site *</label>
            <SelectBox
              value={projectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className={inputClass}
            >
              {selectableProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.workOrderNo})
                </option>
              ))}
            </SelectBox>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Update Date *</label>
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

          <div>
            <label className={labelClass}>Updated By</label>
            <input
              type="text"
              readOnly
              value={currentUser?.name || 'User'}
              className="mt-1 w-full min-h-11 rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            />
          </div>
        </div>

        {/* Separate Physical and Financial Percentages */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Physical Progress (%) *</label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={physicalProgress}
              onChange={(e) => setPhysicalProgress(e.target.value)}
              className={inputClass}
            />
            {errors.physicalProgress && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.physicalProgress}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Financial Progress (%) *</label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={financialProgress}
              onChange={(e) => setFinancialProgress(e.target.value)}
              className={inputClass}
            />
            {errors.financialProgress && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.financialProgress}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>This Month Physical (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={monthlyPhysicalActual}
              onChange={(e) => setMonthlyPhysicalActual(e.target.value)}
              placeholder={
                activeProject?.monthlyPhysicalTarget
                  ? `Target: ${activeProject.monthlyPhysicalTarget}%`
                  : 'Optional'
              }
              className={inputClass}
            />
            {errors.monthlyPhysicalActual && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.monthlyPhysicalActual}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Work Completed</label>
            <textarea
              rows={2}
              value={workCompleted}
              onChange={(e) => setWorkCompleted(e.target.value)}
              placeholder="Concrete poured, drain laid, etc."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label className={labelClass}>Work Pending</label>
            <textarea
              rows={2}
              value={workPending}
              onChange={(e) => setWorkPending(e.target.value)}
              placeholder="Remaining chainages or slabs"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Issues or Delays</label>
            <textarea
              rows={2}
              value={issues}
              onChange={(e) => setIssues(e.target.value)}
              placeholder="Utility clearance, weather, material shortage"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label className={labelClass}>Next Target</label>
            <textarea
              rows={2}
              value={nextTarget}
              onChange={(e) => setNextTarget(e.target.value)}
              placeholder="Next 7–15 day site target"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Site Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="General inspection notes"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}
