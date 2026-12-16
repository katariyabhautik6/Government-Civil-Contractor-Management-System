import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  History,
  IndianRupee,
  MapPin,
  Pencil,
  Plus,
  Save,
  ShieldAlert,
  User,
} from 'lucide-react'
import { ROLES } from '../app/permissions.js'
import StatusBadge from '../components/common/StatusBadge.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import BidStageStepper from '../components/tenders/BidStageStepper.jsx'
import TenderFormModal from '../components/tenders/TenderFormModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import {
  BID_STAGES,
  TENDER_OUTCOMES,
  validateTenderInput,
} from '../services/tenderWorkflow.js'
import {
  formatCurrencyCompactINR,
  formatCurrencyINR,
  formatDateShort,
  formatDateTimeIN,
} from '../utils/formatters.js'
import SelectBox from '../components/common/SelectBox.jsx'

export default function TenderDetail() {
  const { tenderId } = useParams()
  const navigate = useNavigate()
  const { currentUser, currentRole } = useAuth()
  const {
    tenders,
    emd,
    checklists,
    projects,
    users,
    getUserNameById,
    updateTender,
    startChecklistForTender,
  } = useData()

  const isAdmin = currentRole === ROLES.ADMIN
  const tender = useMemo(
    () => tenders.find((t) => t.id === tenderId) || null,
    [tenders, tenderId]
  )

  const canViewAndEdit = Boolean(
    tender && (isAdmin || tender.assignedTo === currentUser?.id)
  )

  const linkedEmd = useMemo(
    () => (tender ? emd.find((e) => e.tenderId === tender.id) || null : null),
    [emd, tender]
  )
  const linkedChecklist = useMemo(
    () => (tender ? checklists.find((c) => c.tenderId === tender.id) || null : null),
    [checklists, tender]
  )
  const linkedProject = useMemo(
    () => (tender ? projects.find((p) => p.tenderId === tender.id) || null : null),
    [projects, tender]
  )

  const tenderPersons = useMemo(
    () => users.filter((u) => u.role === ROLES.TENDER_PERSON && u.active !== false),
    [users]
  )

  // Inline Update States for Tender Person & Admin Workflow
  const [bidStage, setBidStage] = useState('')
  const [outcome, setOutcome] = useState('')
  const [emdAmount, setEmdAmount] = useState('')
  const [emdRefNo, setEmdRefNo] = useState('')
  const [addExpenseAmount, setAddExpenseAmount] = useState('')
  const [notes, setNotes] = useState('')

  const [errorMsg, setErrorMsg] = useState('')
  const [banner, setBanner] = useState(null)
  const [editModalOpen, setEditModalOpen] = useState(false)

  useEffect(() => {
    if (!tender) return
    setBidStage(tender.bidStage || 'Not Started')
    setOutcome(tender.outcome || 'In Process')
    setEmdAmount(String(tender.emdAmount ?? 0))
    setEmdRefNo(tender.emdRefNo || '')
    setNotes(tender.notes || '')
    setAddExpenseAmount('')
    setErrorMsg('')
  }, [tender])

  if (!tender) {
    return (
      <div className="space-y-4">
        <Link
          to="/tenders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Tenders</span>
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Tender Record Not Found
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            The requested tender ID ({tenderId}) does not exist in localStorage.
          </p>
        </div>
      </div>
    )
  }

  if (!canViewAndEdit) {
    return (
      <div className="space-y-4">
        <Link
          to="/tenders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Tenders</span>
        </Link>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-8 text-center dark:border-red-900/50 dark:bg-red-500/10">
          <ShieldAlert className="mx-auto h-10 w-10 text-red-600 dark:text-red-400" />
          <h2 className="mt-3 text-base font-bold text-red-900 dark:text-red-200">
            Access Restricted
          </h2>
          <p className="mt-1 text-xs text-red-700 dark:text-red-300">
            This tender is assigned to another Tender Person. You can only view and update tenders assigned to your Employee ID.
          </p>
        </div>
      </div>
    )
  }

  const runPatchUpdate = (patch, successMessage) => {
    setErrorMsg('')
    const merged = {
      ...tender,
      ...patch,
    }
    const check = validateTenderInput(merged, {
      allowUnassigned: Boolean(isAdmin && !merged.assignedTo),
    })
    if (!check.valid) {
      const firstErr = Object.values(check.errors)[0]
      setErrorMsg(firstErr || 'Validation failed. Please check inputs.')
      return false
    }

    const res = updateTender(tender.id, patch, currentUser)
    if (res.emdCreated) {
      setBanner({
        tone: 'orange',
        text: `Tender marked Lost. Linked EMD Recovery record created for ${formatCurrencyINR(merged.emdAmount)}.`,
      })
    } else if (patch.outcome === 'Won') {
      setBanner({
        tone: 'green',
        text: `Tender marked Won! Admin notified and Post-Award Checklist / Project Creation are now unlocked.`,
      })
    } else {
      setBanner({
        tone: 'green',
        text: successMessage,
      })
    }
    return true
  }

  const handleSaveStageAndResult = (e) => {
    e.preventDefault()
    runPatchUpdate(
      { bidStage, outcome },
      `Updated stage to "${bidStage}" and result to "${outcome}".`
    )
  }

  const handleSaveEmd = (e) => {
    e.preventDefault()
    const amt = Number(emdAmount)
    if (Number.isNaN(amt) || amt < 0) {
      setErrorMsg('EMD amount cannot be negative.')
      return
    }
    runPatchUpdate(
      { emdAmount: amt, emdRefNo: emdRefNo.trim() },
      'EMD amount and reference updated.'
    )
  }

  const handleAddExpense = (e) => {
    e.preventDefault()
    const extra = Number(addExpenseAmount)
    if (!addExpenseAmount || Number.isNaN(extra) || extra <= 0) {
      setErrorMsg('Enter a positive expense amount to add.')
      return
    }
    const nextTotal = Number(tender.expenses || 0) + extra
    const ok = runPatchUpdate(
      { expenses: nextTotal },
      `Added ₹${extra.toLocaleString('en-IN')} expense (Total: ${formatCurrencyINR(nextTotal)}).`
    )
    if (ok) setAddExpenseAmount('')
  }

  const handleSaveNotes = (e) => {
    e.preventDefault()
    runPatchUpdate({ notes }, 'Tender notes saved.')
  }

  const handleStartChecklist = () => {
    const res = startChecklistForTender(tender.id, currentUser)
    if (res.created) {
      setBanner({
        tone: 'green',
        text: 'Post-Award Checklist created with 10 default items.',
      })
    }
    navigate('/checklists')
  }

  const outcomeTone =
    tender.outcome === 'Won' ? 'green' : tender.outcome === 'Lost' ? 'red' : 'orange'

  const inputClass =
    'mt-1 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/tenders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isAdmin ? 'Back to All Tenders' : 'Back to My Tenders'}</span>
        </Link>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 min-h-9 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5 text-blue-600" />
            <span>Edit / Reassign</span>
          </button>
        )}
      </div>

      <PageHeader
        title={tender.title}
        description={`${tender.id} • ${tender.referenceNo} • ${tender.department || 'No Department'}`}
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge label={tender.outcome} tone={outcomeTone} size="xs" />
            <StatusBadge label={tender.bidStage} tone="blue" size="xs" />
          </div>
        }
      />

      {banner && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
            banner.tone === 'orange'
              ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-200'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Visual Bid Stage Progress */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
          Bid Stage Progress
        </p>
        <BidStageStepper stage={tender.bidStage} outcome={tender.outcome} />
      </div>

      {/* Key Summary Grid */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
            Estimated Value
          </p>
          <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            {formatCurrencyCompactINR(tender.estimatedValue)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {formatCurrencyINR(tender.estimatedValue)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
            EMD Amount
          </p>
          <p className="mt-1 text-base sm:text-lg font-bold text-amber-600 dark:text-amber-400">
            {formatCurrencyINR(tender.emdAmount)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            Ref: {tender.emdRefNo || '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
            Tender Expenses
          </p>
          <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            {formatCurrencyINR(tender.expenses)}
          </p>
          <p className="text-[11px] text-slate-500">Total recorded</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
            Assigned Employee
          </p>
          <p className="mt-1 text-sm font-bold flex items-center gap-1.5 text-slate-900 dark:text-slate-100">
            <User className="h-4 w-4 text-blue-600 shrink-0" />
            <span className="truncate">{getUserNameById(tender.assignedTo)}</span>
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            Created by: {tender.createdByName || getUserNameById(tender.createdBy)}
          </p>
        </div>
      </div>

      {/* Connected Workflows Bar (Won -> Checklist/Project | Lost -> EMD Recovery) */}
      {(tender.outcome === 'Won' || tender.outcome === 'Lost') && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 flex flex-wrap items-center justify-between gap-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs sm:text-sm">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              {tender.outcome === 'Won'
                ? 'Won Tender Next Steps'
                : 'Lost Tender — EMD Recovery Connected'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tender.outcome === 'Won'
                ? linkedProject
                  ? `Linked to Work Order ${linkedProject.workOrderNo} (${linkedProject.name})`
                  : 'Ready for Post-Award Checklist & Work Order / Project creation.'
                : linkedEmd
                  ? `Recovery ID: ${linkedEmd.id} • Status: ${linkedEmd.status}`
                  : 'No EMD recovery record linked (EMD amount is ₹0).'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tender.outcome === 'Won' && isAdmin && !linkedChecklist && (
              <button
                type="button"
                onClick={handleStartChecklist}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 min-h-10 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>Start Post-Award Checklist</span>
              </button>
            )}
            {tender.outcome === 'Won' && isAdmin && linkedChecklist && (
              <Link
                to="/checklists"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 min-h-10 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>View Post-Award Checklist</span>
              </Link>
            )}
            {tender.outcome === 'Won' && isAdmin && !linkedProject && (
              <Link
                to={`/projects?fromTender=${tender.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 min-h-10 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Briefcase className="h-4 w-4" />
                <span>Create Project from Tender</span>
              </Link>
            )}
            {tender.outcome === 'Won' && isAdmin && linkedProject && (
              <Link
                to={`/sites/${linkedProject.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 min-h-10 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-500/15 dark:text-blue-300"
              >
                <Briefcase className="h-4 w-4" />
                <span>Open Linked Site</span>
              </Link>
            )}
            {tender.outcome === 'Lost' && linkedEmd && (
              <Link
                to="/emd"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 min-h-10 text-xs font-semibold text-white hover:bg-amber-700"
              >
                <IndianRupee className="h-4 w-4" />
                <span>Open EMD Recovery ({linkedEmd.status})</span>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Main Two-Column Details + Update Workflow */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Complete Information + Activity History */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 text-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Complete Tender Information
            </h3>
            {tender.description && (
              <p className="rounded-xl bg-slate-50 p-3 text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                {tender.description}
              </p>
            )}
            <div className="space-y-2 text-slate-600 dark:text-slate-300">
              <p className="flex items-start justify-between gap-3">
                <span className="text-slate-500 shrink-0">Category / Office</span>
                <span className="font-semibold text-right min-w-0 break-words">
                  {tender.category} • {tender.office}
                </span>
              </p>
              <p className="flex items-start justify-between gap-3">
                <span className="text-slate-500 flex items-center gap-1 shrink-0">
                  <MapPin className="h-3.5 w-3.5" /> Location
                </span>
                <span className="font-semibold text-right min-w-0 break-words">
                  {tender.location || '—'}
                </span>
              </p>
              <p className="flex items-start justify-between gap-3">
                <span className="text-slate-500 flex items-center gap-1 shrink-0">
                  <Calendar className="h-3.5 w-3.5" /> Submission Date
                </span>
                <span className="font-semibold text-right">
                  {formatDateShort(tender.submissionDate)}
                </span>
              </p>
              <p className="flex items-start justify-between gap-3">
                <span className="text-slate-500 flex items-center gap-1 shrink-0">
                  <Calendar className="h-3.5 w-3.5" /> Deadline Date
                </span>
                <span className="font-semibold text-right">
                  {formatDateShort(tender.deadlineDate)}
                </span>
              </p>
              <p className="flex items-start justify-between gap-3">
                <span className="text-slate-500 shrink-0">Created At</span>
                <span className="text-right">{formatDateTimeIN(tender.createdAt)}</span>
              </p>
              <p className="flex items-start justify-between gap-3">
                <span className="text-slate-500 shrink-0">Last Updated By</span>
                <span className="font-semibold text-right min-w-0 break-words">
                  {tender.updatedByName || getUserNameById(tender.updatedBy)}
                </span>
              </p>
              <p className="flex items-start justify-between gap-3">
                <span className="text-slate-500 shrink-0">Last Updated At</span>
                <span className="text-right">
                  {formatDateTimeIN(tender.updatedAt || tender.createdAt)}
                </span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <History className="h-4 w-4 text-blue-600" />
              <span>Activity History</span>
            </h3>
            {(!tender.history || tender.history.length === 0) ? (
              <p className="text-xs text-slate-500">No activity recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {tender.history.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {h.action}
                      </span>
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
            )}
          </div>
        </div>

        {/* Right: 5 Inline Update Actions */}
        <div className="lg:col-span-7 space-y-4">
          {/* Action 3 & 5: Bid Stage & Tender Result */}
          <form
            onSubmit={handleSaveStageAndResult}
            className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Update Bid Stage &amp; Tender Result
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Bid Stage
                </label>
                <SelectBox
                  aria-label="Bid Stage"
                  value={bidStage}
                  onChange={(e) => setBidStage(e.target.value)}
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
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Tender Result
                </label>
                <SelectBox
                  aria-label="Tender Result"
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  className={inputClass}
                >
                  {TENDER_OUTCOMES.map((res) => (
                    <option key={res} value={res}>
                      {res}
                    </option>
                  ))}
                </SelectBox>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 min-h-10 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Stage &amp; Result</span>
              </button>
            </div>
          </form>

          {/* Action 1 & 2: Add Expense & Update EMD */}
          <div className="grid gap-4 sm:grid-cols-2">
            <form
              onSubmit={handleAddExpense}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Add Tender Expense
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Expense Amount to Add (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={addExpenseAmount}
                  onChange={(e) => setAddExpenseAmount(e.target.value)}
                  placeholder="e.g. 5000"
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Current total: {formatCurrencyINR(tender.expenses)}
                </p>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 min-h-10 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-500/15 dark:text-blue-300 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Expense</span>
              </button>
            </form>

            <form
              onSubmit={handleSaveEmd}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Update EMD Details
              </h3>
              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    EMD Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={emdAmount}
                    onChange={(e) => setEmdAmount(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    EMD Reference No.
                  </label>
                  <input
                    type="text"
                    value={emdRefNo}
                    onChange={(e) => setEmdRefNo(e.target.value)}
                    placeholder="e.g. BG-HDFC-..."
                    className={inputClass}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 min-h-10 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Update EMD</span>
              </button>
            </form>
          </div>

          {/* Action 4: Add / Update Notes */}
          <form
            onSubmit={handleSaveNotes}
            className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Notes &amp; Follow-Up Remarks
            </h3>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add bid clarifications, authority remarks, or submission notes..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 min-h-10 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Notes</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {isAdmin && (
        <TenderFormModal
          open={editModalOpen}
          initialTender={tender}
          tenderPersons={tenderPersons}
          isAdmin={isAdmin}
          onSave={(payload) => {
            updateTender(tender.id, payload, currentUser)
            setEditModalOpen(false)
            setBanner({
              tone: 'green',
              text: 'Tender details and assignment updated.',
            })
          }}
          onClose={() => setEditModalOpen(false)}
        />
      )}
    </div>
  )
}
