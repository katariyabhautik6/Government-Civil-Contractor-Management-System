export const ROLES = {
  ADMIN: 'admin',
  TENDER_PERSON: 'tender_person',
  ACCOUNTS_PERSON: 'accounts_person',
  SITE_MANAGER: 'site_manager',
}

export const ROLE_META = {
  [ROLES.ADMIN]: {
    id: ROLES.ADMIN,
    label: 'Admin / Owner',
    shortLabel: 'Admin',
    description:
      'Full company visibility across tenders, EMD refunds, checklists, work orders, billing, attendance, closure, team, and reports.',
  },
  [ROLES.TENDER_PERSON]: {
    id: ROLES.TENDER_PERSON,
    label: 'Tender Person',
    shortLabel: 'Tender',
    description:
      'Access only to assigned tenders, bid stages, tender expenses, and assigned EMD refund follow-ups.',
  },
  [ROLES.ACCOUNTS_PERSON]: {
    id: ROLES.ACCOUNTS_PERSON,
    label: 'Accounts Person',
    shortLabel: 'Accounts',
    description:
      'Access to project bills, received payments, outstanding balances, and final bill tracking.',
  },
  [ROLES.SITE_MANAGER]: {
    id: ROLES.SITE_MANAGER,
    label: 'Site Manager',
    shortLabel: 'Site Mgr',
    description:
      'Mobile-first workspace restricted strictly to assigned construction site(s), progress updates, and site attendance.',
  },
}

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: {
    routes: [
      '/',
      '/tenders',
      '/emd',
      '/checklists',
      '/projects',
      '/sites',
      '/accounts',
      '/attendance',
      '/closure',
      '/team',
      '/reports',
      '/settings',
    ],
    capabilities: {
      viewAllSites: true,
      viewAllTenders: true,
      createTenders: true,
      deleteTenders: true,
      assignTenders: true,
      manageTenders: true,
      manageEmd: true,
      assignEmd: true,
      configureChecklist: true,
      createProjects: true,
      updateSiteProgress: true,
      manageBills: true,
      manageAttendance: true,
      manageClosure: true,
      manageTeam: true,
      viewReports: true,
      resetDemoData: true,
    },
  },
  [ROLES.TENDER_PERSON]: {
    routes: ['/', '/tenders', '/emd', '/settings'],
    capabilities: {
      viewAssignedTendersOnly: true,
      updateBidStages: true,
      updateAssignedEmd: true,
    },
  },
  [ROLES.ACCOUNTS_PERSON]: {
    routes: ['/', '/accounts', '/projects', '/closure', '/reports', '/settings'],
    capabilities: {
      manageBills: true,
      recordPayments: true,
      supportFinalBill: true,
      viewFinancialReports: true,
    },
  },
  [ROLES.SITE_MANAGER]: {
    routes: ['/', '/sites', '/attendance', '/settings'],
    capabilities: {
      viewAssignedSitesOnly: true,
      updatePhysicalProgress: true,
      markSiteAttendance: true,
    },
  },
}

export function canAccessRoute(role, path) {
  const config = ROLE_PERMISSIONS[role]
  if (!config) return false
  return config.routes.includes(path)
}

export function hasCapability(role, capability) {
  const config = ROLE_PERMISSIONS[role]
  if (!config) return false
  return Boolean(config.capabilities?.[capability])
}

export function getAllowedRoutesForRole(role, allRoutes = []) {
  return allRoutes.filter((route) => canAccessRoute(role, route.path))
}

export function getVisibleTenders(tenders = [], user) {
  if (!user) return []
  if (user.role === ROLES.ADMIN) return tenders
  if (user.role === ROLES.TENDER_PERSON) {
    return tenders.filter((tender) => tender.assignedTo === user.id)
  }
  return []
}

export function getVisibleEmd(emdRecords = [], user) {
  if (!user) return []
  if (user.role === ROLES.ADMIN) return emdRecords
  if (user.role === ROLES.TENDER_PERSON) {
    return emdRecords.filter((record) => record.assignedTo === user.id)
  }
  return []
}

export function getVisibleProjects(projects = [], user) {
  if (!user) return []
  if (user.role === ROLES.ADMIN || user.role === ROLES.ACCOUNTS_PERSON) {
    return projects
  }
  if (user.role === ROLES.SITE_MANAGER) {
    return projects.filter((project) => project.siteManagerId === user.id)
  }
  return []
}

export function getVisibleNotifications(notifications = [], user) {
  if (!user) return []
  if (user.role === ROLES.ADMIN) return notifications
  return notifications.filter((item) => {
    const roleMatch =
      !Array.isArray(item.targetRoles) || item.targetRoles.includes(user.role)
    if (!roleMatch) return false
    if (
      user.role === ROLES.SITE_MANAGER ||
      user.role === ROLES.TENDER_PERSON ||
      user.role === ROLES.ACCOUNTS_PERSON
    ) {
      return !item.assignedUserId || item.assignedUserId === user.id
    }
    return true
  })
}
