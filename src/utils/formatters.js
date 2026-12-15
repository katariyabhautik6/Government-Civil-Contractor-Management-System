export function formatCurrencyINR(amount) {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(numeric)
}

export function formatCurrencyCompactINR(amount) {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return '₹0'
  const abs = Math.abs(numeric)
  const sign = numeric < 0 ? '-' : ''
  if (abs >= 1e7) {
    return `${sign}₹${(abs / 1e7).toFixed(2).replace(/\.00$/, '')} Cr`
  }
  if (abs >= 1e5) {
    return `${sign}₹${(abs / 1e5).toFixed(2).replace(/\.00$/, '')} L`
  }
  return formatCurrencyINR(numeric)
}

export function formatDateShort(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTimeIN(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatPercent(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return '0%'
  const clamped = Math.min(100, Math.max(0, numeric))
  return `${Math.round(clamped)}%`
}
