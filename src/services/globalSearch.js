import {
  canAccessRoute,
  getVisibleEmd,
  getVisibleProjects,
  getVisibleTenders,
  ROLES,
} from '../app/permissions.js'

/**
 * Searches across permitted Tenders, Projects/Work Orders, Bills, EMD, and Employees
 * strictly enforcing role-based visibility so unauthorized records never appear.
 */
export function searchGlobalRecords(query, store, user) {
  const q = String(query || '').trim().toLowerCase()
  if (!q || !user) return []

  const results = []
  const role = user.role

  // Tenders (Admin & Tender Person only)
  if (canAccessRoute(role, '/tenders')) {
    const allowedTenders = getVisibleTenders(store?.tenders || [], user)
    for (const t of allowedTenders) {
      const hay = `${t.id} ${t.title} ${t.referenceNo} ${t.department || ''}`.toLowerCase()
      if (hay.includes(q)) {
        results.push({
          id: `sr_tnd_${t.id}`,
          type: 'Tender',
          title: t.title,
          subtitle: `${t.referenceNo} • ${t.outcome} (${t.bidStage})`,
          route: `/tenders/${t.id}`,
        })
      }
    }
  }

  // EMD Recovery (Admin & Tender Person only)
  if (canAccessRoute(role, '/emd')) {
    const allowedEmd = getVisibleEmd(store?.emd || [], user)
    for (const e of allowedEmd) {
      const hay = `${e.id} ${e.tenderTitle} ${e.tenderRefNo} ${e.emdRefNo}`.toLowerCase()
      if (hay.includes(q)) {
        results.push({
          id: `sr_emd_${e.id}`,
          type: 'EMD Recovery',
          title: e.tenderTitle,
          subtitle: `EMD Ref: ${e.emdRefNo} • ${e.status}`,
          route: '/emd',
        })
      }
    }
  }

  // Projects / Sites (Admin, Accounts Person, Site Manager — strictly filtered!)
  if (canAccessRoute(role, '/projects') || canAccessRoute(role, '/sites')) {
    const allowedProjects = getVisibleProjects(store?.projects || [], user)
    const targetBase = canAccessRoute(role, '/sites') ? '/sites' : '/projects'
    for (const p of allowedProjects) {
      const hay = `${p.id} ${p.name} ${p.workOrderNo} ${p.cityState || ''}`.toLowerCase()
      if (hay.includes(q)) {
        results.push({
          id: `sr_prj_${p.id}`,
          type: 'Project / Site',
          title: p.name,
          subtitle: `${p.id} • ${p.workOrderNo} • ${p.status}`,
          route: targetBase === '/sites' ? `/sites/${p.id}` : '/projects',
        })
      }
    }
  }

  // Bills (Admin & Accounts Person only)
  if (canAccessRoute(role, '/accounts')) {
    for (const b of store?.bills || []) {
      const hay = `${b.id} ${b.billNo} ${b.description || ''}`.toLowerCase()
      if (hay.includes(q)) {
        results.push({
          id: `sr_bil_${b.id}`,
          type: 'Bill',
          title: b.billNo,
          subtitle: `${b.id} • ${b.status}`,
          route: `/accounts/bills/${b.id}`,
        })
      }
    }
  }

  // Employees (Admin only)
  if (role === ROLES.ADMIN) {
    for (const emp of store?.employees || []) {
      const hay = `${emp.id} ${emp.name} ${emp.designation || ''}`.toLowerCase()
      if (hay.includes(q)) {
        results.push({
          id: `sr_emp_${emp.id}`,
          type: 'Employee',
          title: emp.name,
          subtitle: `${emp.designation || emp.role} • ${emp.office}`,
          route: '/team',
        })
      }
    }
  }

  return results.slice(0, 15)
}
