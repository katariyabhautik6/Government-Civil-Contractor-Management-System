import { ClipboardCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'
import { CHECKLIST_STATUSES } from '../../services/tenderWorkflow.js'
import { formatDateShort } from '../../utils/formatters.js'
import StatusBadge from '../common/StatusBadge.jsx'
import SelectBox from '../common/SelectBox.jsx'

export default function AssignedChecklistTasksCard() {
  const { currentUser } = useAuth()
  const { checklists, updateChecklistItem } = useData()

  if (!currentUser) return null

  const todayISO = new Date().toISOString().slice(0, 10)
  const myTasks = []

  for (const chk of checklists) {
    for (const item of chk.items || []) {
      if (item.assignedTo === currentUser.id && item.status !== 'Completed') {
        myTasks.push({
          checklistId: chk.id,
          projectTitle: chk.title,
          ...item,
        })
      }
    }
  }

  if (myTasks.length === 0) return null

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-amber-500" />
          <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            My Assigned Post-Award Checklist Tasks
          </h2>
        </div>
        <StatusBadge label={`${myTasks.length} Pending`} tone="orange" size="xs" />
      </div>

      <div className="mt-3 space-y-2.5">
        {myTasks.map((task) => {
          const isOverdue = task.dueDate && task.dueDate < todayISO
          return (
            <div
              key={task.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {task.title}
                  </p>
                  <StatusBadge
                    label={task.required !== false ? 'Required' : 'Optional'}
                    tone={task.required !== false ? 'blue' : 'neutral'}
                    size="xs"
                  />
                  {isOverdue && (
                    <StatusBadge label="Overdue" tone="red" size="xs" />
                  )}
                </div>
                <p className="mt-1 text-slate-500 dark:text-slate-400">
                  {task.projectTitle} • Due: {formatDateShort(task.dueDate)}
                </p>
              </div>

              <SelectBox
                aria-label={`Update status for ${task.title}`}
                value={task.status}
                onChange={(e) =>
                  updateChecklistItem(
                    task.checklistId,
                    task.id,
                    { status: e.target.value },
                    currentUser
                  )
                }
                className="min-h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 cursor-pointer"
              >
                {CHECKLIST_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </SelectBox>
            </div>
          )
        })}
      </div>
    </div>
  )
}
