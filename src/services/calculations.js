// Reusable calculations across dashboards, projects, accounts, and reports.

export function clampPercentage(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return 0
  return Math.min(100, Math.max(0, numeric))
}

export function sanitizeMoney(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric < 0) return 0
  return numeric
}

export function calculateDurationMonths(startDate, endDate) {
  if (!startDate || !endDate) return null
  const start = new Date(startDate)
  const end = new Date(endDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null
  if (end < start) return null
  const yearDiff = end.getFullYear() - start.getFullYear()
  const monthDiff = end.getMonth() - start.getMonth()
  const dayDiff = end.getDate() - start.getDate()
  const approxMonths = yearDiff * 12 + monthDiff + (dayDiff >= 15 ? 1 : 0)
  return Math.max(1, approxMonths)
}

export function calculateMonthlyTarget(contractValue, durationMonths) {
  const value = sanitizeMoney(contractValue)
  const months = Number(durationMonths)
  if (!Number.isFinite(months) || months <= 0) return 0
  return value / months
}

export function getMonthlyFinancialTarget(contractValue, durationMonths) {
  const value = Number(contractValue)
  const months = Number(durationMonths)
  if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(months) || months <= 0) {
    return { available: false, value: 0 }
  }
  return { available: true, value: value / months }
}

export function getTotalContractValue(projects = []) {
  return projects.reduce(
    (sum, project) => sum + sanitizeMoney(project?.contractValue),
    0
  )
}

export function getActiveProjectCount(projects = []) {
  return projects.filter(
    (project) =>
      project?.status === 'Active' ||
      project?.status === 'Delayed' ||
      project?.status === 'At Risk' ||
      project?.status === 'Closure Pending'
  ).length
}

export function getProjectDashboardStats(projects = []) {
  let active = 0
  let planning = 0
  let delayed = 0
  let completed = 0
  let onHold = 0
  let closed = 0

  for (const p of projects) {
    if (p?.status === 'Planning') planning += 1
    else if (p?.status === 'On Hold') onHold += 1
    else if (p?.status === 'Completed') completed += 1
    else if (p?.status === 'Closed') closed += 1
    else if (p?.status === 'Delayed' || p?.status === 'At Risk') delayed += 1
    else active += 1

    if (p?.isDelayed && p?.status !== 'Delayed' && p?.status !== 'At Risk') {
      delayed += 1
    }
  }

  return {
    total: projects.length,
    active,
    planning,
    delayed,
    completed,
    onHold,
    closed,
    totalContractValue: getTotalContractValue(projects),
    avgPhysical: getAveragePhysicalProgress(projects),
    avgFinancial: getAverageFinancialProgress(projects),
  }
}

export function getTenderStats(tenders = [], referenceDate = new Date()) {
  const stats = {
    total: tenders.length,
    notStarted: 0,
    submitted: 0,
    pendingSubmissions: 0,
    inProcess: 0,
    won: 0,
    lost: 0,
    totalValue: 0,
    totalEmdAmount: 0,
    totalExpenses: 0,
    upcomingDeadlines: 0,
  }

  const today = new Date(referenceDate)
  today.setHours(0, 0, 0, 0)
  const plus14 = new Date(today)
  plus14.setDate(today.getDate() + 14)

  for (const tender of tenders) {
    if (tender?.bidStage === 'Not Started') stats.notStarted += 1
    if (tender?.bidStage === 'Submitted') stats.submitted += 1
    if (
      tender?.bidStage === 'Not Started' &&
      tender?.outcome !== 'Won' &&
      tender?.outcome !== 'Lost'
    ) {
      stats.pendingSubmissions += 1
    }
    if (tender?.outcome === 'Won') stats.won += 1
    else if (tender?.outcome === 'Lost') stats.lost += 1
    else stats.inProcess += 1

    stats.totalValue += sanitizeMoney(tender?.estimatedValue)
    stats.totalEmdAmount += sanitizeMoney(tender?.emdAmount)
    stats.totalExpenses += sanitizeMoney(tender?.expenses)

    const deadlineStr = tender?.deadlineDate || tender?.submissionDate
    if (deadlineStr && tender?.outcome !== 'Won' && tender?.outcome !== 'Lost') {
      const d = new Date(deadlineStr)
      if (!Number.isNaN(d.getTime())) {
        d.setHours(0, 0, 0, 0)
        if (d >= today && d <= plus14) {
          stats.upcomingDeadlines += 1
        }
      }
    }
  }

  return stats
}

export function isEmdSettled(record) {
  return record?.status === 'Received' || record?.status === 'Refunded'
}

export function getEmdRemainingBalance(record) {
  const total = sanitizeMoney(record?.emdAmount)
  const refunded = sanitizeMoney(record?.refundedAmount)
  return Math.max(0, total - refunded)
}

export function getTotalEmdPending(emdRecords = []) {
  const pendingItems = emdRecords.filter((item) => !isEmdSettled(item))
  const totalAmount = pendingItems.reduce(
    (sum, item) => sum + getEmdRemainingBalance(item),
    0
  )
  return {
    count: pendingItems.length,
    totalAmount,
    items: pendingItems,
  }
}

export function getEmdDashboardSummary(emdRecords = [], referenceDate = new Date()) {
  const today = new Date(referenceDate)
  today.setHours(0, 0, 0, 0)

  let pendingAmount = 0
  let receivedAmount = 0
  let partialCount = 0
  let followUpsDue = 0
  let overdueCount = 0
  let pendingCount = 0
  let receivedCount = 0

  for (const rec of emdRecords) {
    const total = sanitizeMoney(rec?.emdAmount)
    const refunded = sanitizeMoney(rec?.refundedAmount)
    const balance = Math.max(0, total - refunded)

    receivedAmount += isEmdSettled(rec) && refunded === 0 ? total : refunded

    if (isEmdSettled(rec)) {
      receivedCount += 1
    } else {
      pendingCount += 1
      pendingAmount += balance
      if (rec?.status === 'Partially Received' || (refunded > 0 && balance > 0)) {
        partialCount += 1
      }
      if (rec?.status === 'Follow-up Required') {
        followUpsDue += 1
      }
      if (rec?.followUpDate) {
        const fd = new Date(rec.followUpDate)
        if (!Number.isNaN(fd.getTime())) {
          fd.setHours(0, 0, 0, 0)
          if (fd < today) overdueCount += 1
          else if (fd.getTime() === today.getTime() && rec?.status !== 'Follow-up Required') {
            followUpsDue += 1
          }
        }
      }
    }
  }

  return {
    totalRecords: emdRecords.length,
    pendingCount,
    receivedCount,
    pendingAmount,
    receivedAmount,
    partialCount,
    followUpsDue,
    overdueCount,
  }
}

export function getChecklistEvaluation(checklist, referenceDate = new Date()) {
  const items = Array.isArray(checklist?.items) ? checklist.items : []
  const today = new Date(referenceDate)
  today.setHours(0, 0, 0, 0)

  let completed = 0
  let pending = 0
  let requiredTotal = 0
  let requiredCompleted = 0
  let overdue = 0

  for (const item of items) {
    const isCompleted = item?.status === 'Completed'
    const isRequired = item?.required !== false

    if (isCompleted) completed += 1
    else pending += 1

    if (isRequired) {
      requiredTotal += 1
      if (isCompleted) requiredCompleted += 1
    }

    if (!isCompleted && item?.dueDate) {
      const dd = new Date(item.dueDate)
      if (!Number.isNaN(dd.getTime())) {
        dd.setHours(0, 0, 0, 0)
        if (dd < today) overdue += 1
      }
    }
  }

  const isReady = items.length > 0 && requiredCompleted === requiredTotal

  return {
    total: items.length,
    completed,
    pending,
    requiredTotal,
    requiredCompleted,
    overdue,
    isReady,
    overallStatus: isReady ? 'GREEN / READY' : 'RED / PENDING',
  }
}

export function getPendingChecklistSummary(checklists = [], referenceDate = new Date()) {
  let pendingItemsCount = 0
  let totalItemsCount = 0
  let incompleteChecklistsCount = 0
  let overdueItemsCount = 0

  for (const checklist of checklists) {
    const evalResult = getChecklistEvaluation(checklist, referenceDate)
    totalItemsCount += evalResult.total
    pendingItemsCount += evalResult.pending
    overdueItemsCount += evalResult.overdue
    if (!evalResult.isReady) incompleteChecklistsCount += 1
  }

  return {
    pendingItemsCount,
    totalItemsCount,
    incompleteChecklistsCount,
    overdueItemsCount,
  }
}

export function getBillingSummary(bills = [], payments = []) {
  let totalBilled = 0
  let pendingCount = 0
  let partialCount = 0
  let receivedCount = 0
  let finalBillsPendingCount = 0

  for (const bill of bills) {
    const amount = sanitizeMoney(bill?.amount)
    const received = sanitizeMoney(bill?.receivedAmount)
    totalBilled += amount

    if (received >= amount && amount > 0) {
      receivedCount += 1
    } else if (received > 0) {
      partialCount += 1
    } else {
      pendingCount += 1
    }

    if (bill?.isFinalBill && received < amount) {
      finalBillsPendingCount += 1
    }
  }

  const activePayments = Array.isArray(payments)
    ? payments.filter((p) => !p?.isReversed)
    : []

  const totalCollectedFromPayments = activePayments.length
    ? activePayments.reduce((sum, p) => sum + sanitizeMoney(p?.amount), 0)
    : bills.reduce((sum, b) => sum + sanitizeMoney(b?.receivedAmount), 0)

  const outstandingAmount = Math.max(
    0,
    bills.reduce(
      (sum, b) =>
        sum + Math.max(0, sanitizeMoney(b?.amount) - sanitizeMoney(b?.receivedAmount)),
      0
    )
  )

  return {
    totalBillsCount: bills.length,
    pendingCount,
    partialCount,
    receivedCount,
    totalBilled,
    totalCollected: totalCollectedFromPayments,
    outstandingAmount,
    finalBillsPendingCount,
  }
}

export function getAveragePhysicalProgress(projects = []) {
  if (!projects.length) return 0
  const sum = projects.reduce(
    (acc, project) => acc + clampPercentage(project?.physicalProgress),
    0
  )
  return Math.round(sum / projects.length)
}

export function getAverageFinancialProgress(projects = []) {
  if (!projects.length) return 0
  const sum = projects.reduce(
    (acc, project) => acc + clampPercentage(project?.financialProgress),
    0
  )
  return Math.round(sum / projects.length)
}

export function getDelayedProjects(projects = []) {
  const items = projects.filter(
    (project) =>
      Boolean(project?.isDelayed) ||
      project?.status === 'Delayed' ||
      project?.status === 'At Risk'
  )
  return {
    count: items.length,
    items,
  }
}

export function getProjectBillingBreakdown(project, bills = [], payments = []) {
  const projectBills = bills.filter((b) => b.projectId === project?.id)
  const billedAmount = projectBills.reduce(
    (sum, b) => sum + sanitizeMoney(b.amount),
    0
  )
  const projectPayments = payments.filter(
    (p) => p.projectId === project?.id && !p.isReversed
  )
  const collectedAmount = projectPayments.length
    ? projectPayments.reduce((sum, p) => sum + sanitizeMoney(p.amount), 0)
    : projectBills.reduce((sum, b) => sum + sanitizeMoney(b.receivedAmount), 0)
  const outstandingAmount = Math.max(
    0,
    projectBills.reduce(
      (sum, b) =>
        sum + Math.max(0, sanitizeMoney(b.amount) - sanitizeMoney(b.receivedAmount)),
      0
    )
  )

  return {
    billedAmount,
    collectedAmount,
    outstandingAmount,
    billCount: projectBills.length,
    physicalProgressPct: clampPercentage(project?.physicalProgress),
    financialProgressPct: clampPercentage(project?.financialProgress),
  }
}

export function getProjectWiseFinancialSummary(
  projects = [],
  bills = [],
  payments = [],
  closures = []
) {
  return projects.map((project) => {
    const breakdown = getProjectBillingBreakdown(project, bills, payments)
    const contractValue = sanitizeMoney(project.contractValue)
    const remainingContractValue = Math.max(0, contractValue - breakdown.billedAmount)
    const closure = closures.find((c) => c.projectId === project.id) || null
    const finalBill = bills.find((b) => b.projectId === project.id && b.isFinalBill) || null

    const finalBillStatus = closure
      ? closure.finalBillStatus
      : finalBill
        ? finalBill.status === 'Received'
          ? 'Received'
          : finalBill.status === 'Partial'
            ? 'Partially Received'
            : 'Submitted'
        : 'Not Submitted'

    return {
      project,
      contractValue,
      billedAmount: breakdown.billedAmount,
      collectedAmount: breakdown.collectedAmount,
      outstandingAmount: breakdown.outstandingAmount,
      remainingContractValue,
      billCount: breakdown.billCount,
      financialProgressPct: breakdown.financialProgressPct,
      physicalProgressPct: breakdown.physicalProgressPct,
      finalBillStatus,
    }
  })
}

export function getMonthlyBillingTargetComparison(
  project,
  bills = [],
  monthKey = new Date().toISOString().slice(0, 7)
) {
  const targetInfo = getMonthlyFinancialTarget(
    project?.contractValue,
    project?.durationMonths
  )
  const actualBilled = bills
    .filter(
      (b) =>
        b.projectId === project?.id &&
        typeof b.billDate === 'string' &&
        b.billDate.startsWith(monthKey)
    )
    .reduce((sum, b) => sum + sanitizeMoney(b.amount), 0)

  if (!targetInfo.available) {
    return {
      available: false,
      monthKey,
      target: 0,
      actualBilled,
      achievedPct: 0,
      variance: 0,
    }
  }

  const achievedPct = Math.round((actualBilled / targetInfo.value) * 100)
  const variance = actualBilled - targetInfo.value

  return {
    available: true,
    monthKey,
    target: targetInfo.value,
    actualBilled,
    achievedPct,
    variance,
  }
}

export function getMonthlyPhysicalHistory(project, progressUpdates = []) {
  const updates = progressUpdates
    .filter((u) => u.projectId === project?.id && u.date)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))

  const monthMap = new Map()
  const targetPct =
    project?.monthlyPhysicalTarget !== null &&
    project?.monthlyPhysicalTarget !== undefined &&
    project?.monthlyPhysicalTarget !== ''
      ? clampPercentage(project.monthlyPhysicalTarget)
      : null

  for (const upd of updates) {
    const monthKey = upd.date.slice(0, 7)
    const entry = monthMap.get(monthKey) || {
      monthKey,
      label: new Intl.DateTimeFormat('en-IN', {
        month: 'short',
        year: 'numeric',
      }).format(new Date(`${monthKey}-01`)),
      actualPct: 0,
      overallPhysicalPct: 0,
      targetPct,
      updatesCount: 0,
    }

    entry.updatesCount += 1
    entry.overallPhysicalPct = clampPercentage(upd.physicalProgress)

    if (
      upd.monthlyPhysicalActual !== null &&
      upd.monthlyPhysicalActual !== undefined &&
      upd.monthlyPhysicalActual !== ''
    ) {
      entry.actualPct = Math.min(
        entry.overallPhysicalPct,
        Math.max(entry.actualPct, clampPercentage(upd.monthlyPhysicalActual))
      )
    }

    monthMap.set(monthKey, entry)
  }

  return Array.from(monthMap.values())
    .map((m) => {
      let status = 'Not Set'
      let difference = 0
      if (m.targetPct !== null && m.targetPct > 0) {
        difference = m.actualPct - m.targetPct
        status = m.actualPct >= m.targetPct ? 'Achieved' : 'Behind Target'
      }
      return { ...m, difference, status }
    })
    .sort((a, b) => b.monthKey.localeCompare(a.monthKey))
}

export function getMonthlyPhysicalTargetStatus(
  project,
  progressUpdates = [],
  monthKey = new Date().toISOString().slice(0, 7)
) {
  const targetPct =
    project?.monthlyPhysicalTarget !== null &&
    project?.monthlyPhysicalTarget !== undefined &&
    project?.monthlyPhysicalTarget !== '' &&
    Number(project?.monthlyPhysicalTarget) > 0
      ? clampPercentage(project.monthlyPhysicalTarget)
      : null

  const history = getMonthlyPhysicalHistory(project, progressUpdates)
  const monthEntry = history.find((h) => h.monthKey === monthKey)
  const actualPct = monthEntry ? monthEntry.actualPct : 0

  if (targetPct === null) {
    return {
      monthKey,
      targetPct: null,
      actualPct,
      difference: 0,
      status: 'Not Set',
    }
  }

  const difference = actualPct - targetPct
  const status = actualPct >= targetPct ? 'Achieved' : 'Behind Target'

  return {
    monthKey,
    targetPct,
    actualPct,
    difference,
    status,
  }
}

export function evaluateProjectDelays(
  projects = [],
  progressUpdates = [],
  bills = [],
  referenceDate = new Date()
) {
  const today = new Date(referenceDate)
  today.setHours(0, 0, 0, 0)
  const todayISO = today.toISOString().slice(0, 10)
  const currentMonthKey = todayISO.slice(0, 7)

  const alerts = []

  for (const project of projects) {
    if (project.status === 'Completed' || project.status === 'Closed' || project.status === 'Planning') {
      continue
    }

    const reasons = []
    let severity = 'orange'

    // 1. End date passed while not Completed/Closed
    if (project.endDate && project.endDate < todayISO) {
      reasons.push(`Past scheduled end date (${project.endDate})`)
      severity = 'red'
    }

    // 2. No recent site update (> 14 days or never updated)
    const projectUpdates = progressUpdates
      .filter((u) => u.projectId === project.id)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    const latestUpdate = projectUpdates[0] || null
    const latestDateStr = latestUpdate?.date || project.lastUpdated

    if (!latestDateStr) {
      reasons.push('No site progress update recorded yet')
    } else {
      const ld = new Date(latestDateStr)
      if (!Number.isNaN(ld.getTime())) {
        ld.setHours(0, 0, 0, 0)
        const daysSince = Math.floor((today - ld) / 86400000)
        if (daysSince > 14) {
          reasons.push(`No site update in ${daysSince} days`)
          if (daysSince > 21) severity = 'red'
        }
      }
    }

    // 3. Behind configured monthly physical target
    const physicalTarget = getMonthlyPhysicalTargetStatus(
      project,
      progressUpdates,
      currentMonthKey
    )
    if (physicalTarget.status === 'Behind Target' && project.status === 'Active') {
      reasons.push(
        `Behind monthly physical target (${physicalTarget.actualPct}% vs ${physicalTarget.targetPct}%)`
      )
    }

    // 4. Pending issues logged in latest update or explicit Delayed status
    if (latestUpdate?.issues && String(latestUpdate.issues).trim()) {
      reasons.push(`Issue: ${String(latestUpdate.issues).trim()}`)
      severity = 'red'
    } else if (project.status === 'Delayed' || project.isDelayed) {
      reasons.push('Project flagged as Delayed')
      severity = 'red'
    }

    if (reasons.length > 0) {
      alerts.push({
        project,
        reasons,
        severity,
        responsibleManagerId: project.siteManagerId,
        lastUpdated: latestDateStr || null,
        requiredAction:
          latestUpdate?.issues
            ? 'Resolve site blocker & submit update'
            : 'Submit site progress & review target',
      })
    }
  }

  return alerts
}

export function getMonthlyBillingSummary(bills = [], payments = []) {
  const monthMap = new Map()

  const toMonthKey = (dateStr) => {
    if (!dateStr) return null
    const d = new Date(dateStr)
    if (Number.isNaN(d.getTime())) return null
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const label = new Intl.DateTimeFormat('en-IN', {
      month: 'short',
      year: 'numeric',
    }).format(d)
    return { key: `${year}-${month}`, label }
  }

  for (const bill of bills) {
    const info = toMonthKey(bill?.billDate)
    if (!info) continue
    const entry = monthMap.get(info.key) || {
      key: info.key,
      label: info.label,
      billed: 0,
      collected: 0,
    }
    entry.billed += sanitizeMoney(bill?.amount)
    monthMap.set(info.key, entry)
  }

  for (const payment of payments) {
    if (payment?.isReversed) continue
    const info = toMonthKey(payment?.date)
    if (!info) continue
    const entry = monthMap.get(info.key) || {
      key: info.key,
      label: info.label,
      billed: 0,
      collected: 0,
    }
    entry.collected += sanitizeMoney(payment?.amount)
    monthMap.set(info.key, entry)
  }

  return Array.from(monthMap.values()).sort((a, b) => a.key.localeCompare(b.key))
}
