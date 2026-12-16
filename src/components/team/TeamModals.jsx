import { useEffect, useState } from 'react'
import { AlertCircle, ArrowRightLeft, Briefcase, ClipboardCheck, FileSpreadsheet, IndianRupee } from 'lucide-react'
import { ROLE_META, ROLES } from '../../app/permissions.js'
import { validateEmployeeInput } from '../../services/operationsWorkflow.js'
import { formatDateShort } from '../../utils/formatters.js'
import StatusBadge from '../common/StatusBadge.jsx'
import FormModal from '../modals/FormModal.jsx'
import SelectBox from '../common/SelectBox.jsx'

export function EmployeeFormModal({
  open,
  initialEmployee = null,
  users = [],
  onSave,
  onClose,
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState(ROLES.SITE_MANAGER)
  const [office, setOffice] = useState('Mumbai')
  const [designation, setDesignation] = useState('')
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [createLogin, setCreateLogin] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    if (initialEmployee) {
      setName(initialEmployee.name || '')
      setEmail(initialEmployee.email || '')
      setPhone(initialEmployee.phone || '')
      setRole(initialEmployee.role || ROLES.SITE_MANAGER)
      setOffice(initialEmployee.office || 'Mumbai')
      setDesignation(initialEmployee.designation || '')
      setJoiningDate(initialEmployee.joiningDate || '')
      setNotes(initialEmployee.notes || '')
      setCreateLogin(false)
      setUsername('')
      setPassword('')
    } else {
      setName('')
      setEmail('')
      setPhone('')
      setRole(ROLES.SITE_MANAGER)
      setOffice('Mumbai')
      setDesignation('')
      setJoiningDate(new Date().toISOString().slice(0, 10))
      setNotes('')
      setCreateLogin(false)
      setUsername('')
      setPassword('')
    }
    setErrors({})
  }, [open, initialEmployee])

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      name,
      email,
      phone,
      role,
      office,
      designation,
      joiningDate,
      notes,
      createLogin,
      username,
      password,
    }
    const check = validateEmployeeInput(payload, users, initialEmployee)
    if (!check.valid) {
      setErrors(check.errors)
      return
    }
    onSave(payload)
    onClose()
  }

  const inputClass =
    'mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
  const labelClass =
    'block text-xs font-semibold text-slate-700 dark:text-slate-300'

  return (
    <FormModal
      open={open}
      title={initialEmployee ? 'Edit Employee' : 'Add New Employee'}
      subtitle={
        initialEmployee
          ? `Employee ID: ${initialEmployee.id}`
          : 'Auto-generates Employee ID and preserves assignments'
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
            form="employee-form"
            className="min-h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            {initialEmployee ? 'Save Changes' : 'Add Employee'}
          </button>
        </div>
      }
    >
      <form id="employee-form" onSubmit={handleSubmit} className="space-y-4">
        {Object.keys(errors).length > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Please fix the validation errors below.</span>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Suresh Patil"
              className={inputClass}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600">{errors.name}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>Designation</label>
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. Site Manager / Engineer"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Role *</label>
            <SelectBox
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={inputClass}
            >
              {Object.values(ROLE_META).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </SelectBox>
          </div>

          <div>
            <label className={labelClass}>Office / Region *</label>
            <SelectBox
              value={office}
              onChange={(e) => setOffice(e.target.value)}
              className={inputClass}
            >
              <option value="Mumbai">Mumbai</option>
              <option value="Gujarat">Gujarat</option>
              <option value="Mumbai & Gujarat">Mumbai &amp; Gujarat</option>
              <option value="Other">Other</option>
            </SelectBox>
          </div>

          <div>
            <label className={labelClass}>Joining Date</label>
            <input
              type="date"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Email (Optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@contractorpro.in"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Phone (Optional)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98..."
              className={inputClass}
            />
          </div>
        </div>

        {!initialEmployee && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3 dark:border-slate-800 dark:bg-slate-800/40">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={createLogin}
                onChange={(e) => setCreateLogin(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span>Create ContractorPro sign-in account for this employee</span>
            </label>

            {createLogin && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Username *</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. site4"
                    className={inputClass}
                  />
                  {errors.username && (
                    <p className="mt-1 text-xs text-red-600">{errors.username}</p>
                  )}
                </div>
                <div>
                  <label className={labelClass}>Password *</label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Set login password"
                    className={inputClass}
                  />
                  {errors.password && (
                    <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div>
          <label className={labelClass}>Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Specialties, site responsibilities, or remarks"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </form>
    </FormModal>
  )
}

export function EmployeeDetailModal({
  open,
  employee,
  assignedProjects = [],
  assignedTenders = [],
  assignedEmd = [],
  assignedChecklistItems = [],
  activeUsers = [],
  onReassignWork,
  onClose,
}) {
  const [reassignTo, setReassignTo] = useState('')

  useEffect(() => {
    if (!open || !employee) return
    const candidates = activeUsers.filter((u) => u.id !== employee.userId)
    setReassignTo(candidates[0]?.id || '')
  }, [open, employee, activeUsers])

  if (!employee) return null

  const totalPendingAssignments =
    assignedProjects.length +
    assignedTenders.length +
    assignedEmd.length +
    assignedChecklistItems.length

  return (
    <FormModal
      open={open}
      title={employee.name}
      subtitle={`${employee.id} • ${ROLE_META[employee.role]?.label || employee.role}`}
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
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            label={employee.active !== false ? 'Active' : 'Inactive'}
            tone={employee.active !== false ? 'green' : 'red'}
          />
          <StatusBadge label={employee.office} tone="blue" />
          <StatusBadge label={employee.designation || 'Staff'} tone="neutral" />
        </div>

        <div className="rounded-xl bg-slate-50 p-3.5 space-y-1 dark:bg-slate-800/50">
          <p>
            <strong>Email:</strong> {employee.email || '—'} • <strong>Phone:</strong>{' '}
            {employee.phone || '—'}
          </p>
          <p>
            <strong>Joined:</strong> {formatDateShort(employee.joiningDate)} •{' '}
            <strong>Login Account:</strong>{' '}
            {employee.userId ? `Linked (${employee.userId})` : 'Field Staff (No Login)'}
          </p>
          {employee.notes && (
            <p>
              <strong>Notes:</strong> {employee.notes}
            </p>
          )}
        </div>

        {/* Assignment Breakdown */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="flex items-center gap-1.5 font-semibold">
              <Briefcase className="h-3.5 w-3.5 text-blue-600" />
              <span>Sites ({assignedProjects.length})</span>
            </p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              {assignedProjects.map((p) => p.name).join(', ') || 'None'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="flex items-center gap-1.5 font-semibold">
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Tenders ({assignedTenders.length})</span>
            </p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              {assignedTenders.map((t) => t.referenceNo).join(', ') || 'None'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="flex items-center gap-1.5 font-semibold">
              <IndianRupee className="h-3.5 w-3.5 text-amber-500" />
              <span>EMD Tasks ({assignedEmd.length})</span>
            </p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              {assignedEmd.map((e) => e.tenderRefNo).join(', ') || 'None'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="flex items-center gap-1.5 font-semibold">
              <ClipboardCheck className="h-3.5 w-3.5 text-blue-600" />
              <span>Checklist Items ({assignedChecklistItems.length})</span>
            </p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              {assignedChecklistItems.map((i) => i.title).join(', ') || 'None'}
            </p>
          </div>
        </div>

        {/* Reassign Pending Work */}
        {employee.userId && totalPendingAssignments > 0 && activeUsers.length > 1 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5 dark:border-amber-900/50 dark:bg-amber-500/10">
            <p className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <ArrowRightLeft className="h-3.5 w-3.5" />
              <span>Reassign Open Work to Another Active Staff</span>
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <SelectBox
                value={reassignTo}
                onChange={(e) => setReassignTo(e.target.value)}
                className="flex-1 min-h-10 rounded-xl border border-amber-200 bg-white px-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {activeUsers
                  .filter((u) => u.id !== employee.userId)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({ROLE_META[u.role]?.shortLabel})
                    </option>
                  ))}
              </SelectBox>
              <button
                type="button"
                onClick={() => {
                  if (reassignTo) onReassignWork(employee.userId, reassignTo)
                }}
                className="min-h-10 rounded-xl bg-amber-600 px-3.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
              >
                Reassign All Open
              </button>
            </div>
          </div>
        )}
      </div>
    </FormModal>
  )
}
