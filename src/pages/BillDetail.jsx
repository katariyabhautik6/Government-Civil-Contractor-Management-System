import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  History,
  IndianRupee,
  PlusCircle,
  RotateCcw,
} from 'lucide-react'
import {
  PaymentEntryModal,
  ReversePaymentModal,
} from '../components/accounts/AccountModals.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StatusBadge from '../components/common/StatusBadge.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import { sanitizeMoney } from '../services/calculations.js'
import {
  formatCurrencyINR,
  formatDateShort,
  formatDateTimeIN,
} from '../utils/formatters.js'

export default function BillDetail() {
  const { billId } = useParams()
  const { currentUser } = useAuth()
  const {
    bills,
    payments,
    projects,
    recordBillPayment,
    reverseBillPayment,
  } = useData()

  const bill = bills.find((b) => b.id === billId) || null
  const project = bill
    ? projects.find((p) => p.id === bill.projectId) || null
    : null

  const billPayments = useMemo(
    () => payments.filter((p) => p.billId === billId),
    [payments, billId]
  )

  const [paymentModalOpen, setPaymentModalOpen] = useState(false)
  const [reverseTarget, setReverseTarget] = useState(null)
  const [banner, setBanner] = useState('')

  if (!bill) {
    return (
      <EmptyState
        title="Bill Not Found"
        description={`No bill found for ID "${billId}".`}
        action={
          <Link
            to="/accounts"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 min-h-10 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Accounts</span>
          </Link>
        }
      />
    )
  }

  const balance = Math.max(
    0,
    sanitizeMoney(bill.amount) - sanitizeMoney(bill.receivedAmount)
  )

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/accounts"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Accounts &amp; Bills</span>
        </Link>
      </div>

      <PageHeader
        title={bill.billNo}
        description={`${bill.id} • ${project ? `${project.name} (${project.workOrderNo})` : bill.projectId}`}
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              label={bill.status}
              tone={
                bill.status === 'Received'
                  ? 'green'
                  : bill.status === 'Partial'
                    ? 'orange'
                    : 'red'
              }
              size="xs"
            />
            {bill.isFinalBill && (
              <StatusBadge label="Final Bill" tone="blue" size="xs" />
            )}
          </div>
        }
        actions={
          balance > 0 && (
            <button
              type="button"
              onClick={() => setPaymentModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 min-h-11 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Record Payment</span>
            </button>
          )
        }
      />

      {banner && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner('')}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Financial Summary Cards */}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Bill Amount</p>
          <p className="mt-1 text-xl font-bold">{formatCurrencyINR(bill.amount)}</p>
          <p className="mt-1 text-xs text-slate-500">
            Bill Date: {formatDateShort(bill.billDate)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Received</p>
          <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrencyINR(bill.receivedAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Valid entries: {billPayments.filter((p) => !p.isReversed).length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Remaining Balance</p>
          <p className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400">
            {formatCurrencyINR(balance)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Created by: {bill.createdBy || 'Accounts'}
          </p>
        </div>
      </div>

      {/* Bill Metadata */}
      {(bill.description || bill.notes) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs space-y-1 dark:border-slate-800 dark:bg-slate-900">
          {bill.description && (
            <p className="text-slate-800 dark:text-slate-200">
              <strong>Description:</strong> {bill.description}
            </p>
          )}
          {bill.notes && (
            <p className="text-slate-600 dark:text-slate-400">
              <strong>Notes:</strong> {bill.notes}
            </p>
          )}
        </div>
      )}

      {/* Payment History Timeline */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm sm:text-base font-semibold">
              Payment History ({billPayments.length})
            </h2>
          </div>
        </div>

        {billPayments.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No payments have been recorded against this bill yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {billPayments.map((p) => (
              <div
                key={p.id}
                className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border p-3 text-xs ${
                  p.isReversed
                    ? 'border-red-200 bg-red-50/50 dark:border-red-900/40 dark:bg-red-500/10'
                    : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-bold ${
                        p.isReversed
                          ? 'line-through text-red-600 dark:text-red-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {formatCurrencyINR(p.amount)}
                    </span>
                    <StatusBadge
                      label={p.isReversed ? 'Reversed (Audit)' : p.method || 'RTGS'}
                      tone={p.isReversed ? 'red' : 'green'}
                      size="xs"
                    />
                    <span className="font-mono text-[11px] text-slate-500">
                      {p.id}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    Ref: <strong>{p.referenceNo}</strong> • Date:{' '}
                    {formatDateShort(p.date)} • By{' '}
                    {p.recordedByName || 'Accounts'}
                  </p>
                  {p.notes && (
                    <p className="text-slate-500 dark:text-slate-400">{p.notes}</p>
                  )}
                  {p.isReversed && (
                    <p className="text-red-700 dark:text-red-300">
                      <strong>Reversal Reason:</strong> {p.reversalReason} (By{' '}
                      {p.reversedBy})
                    </p>
                  )}
                </div>

                {!p.isReversed && (
                  <button
                    type="button"
                    onClick={() => setReverseTarget(p)}
                    className="inline-flex items-center gap-1 self-start sm:self-center rounded-xl border border-red-200 bg-white px-3 min-h-9 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:bg-slate-900 dark:text-red-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reverse</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bill Audit History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <History className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm sm:text-base font-semibold">Bill Audit Log</h2>
        </div>

        {(!bill.history || bill.history.length === 0) ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Created on {formatDateTimeIN(bill.createdAt)}.
          </p>
        ) : (
          <div className="space-y-2">
            {bill.history.map((h) => (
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
        )}
      </section>

      <PaymentEntryModal
        open={paymentModalOpen}
        bill={bill}
        onRecordPayment={(payload) => {
          const res = recordBillPayment(payload, currentUser)
          if (res.ok) {
            setBanner(`Recorded payment of ${formatCurrencyINR(payload.amount)}.`)
          }
          return res
        }}
        onClose={() => setPaymentModalOpen(false)}
      />

      <ReversePaymentModal
        open={Boolean(reverseTarget)}
        payment={reverseTarget}
        onReverse={(paymentId, reason) => {
          const res = reverseBillPayment(paymentId, reason, currentUser)
          if (res.ok) {
            setBanner('Payment reversed with audit trail preserved.')
          }
          return res
        }}
        onClose={() => setReverseTarget(null)}
      />
    </div>
  )
}
