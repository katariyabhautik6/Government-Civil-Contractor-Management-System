import { ROLES } from '../app/permissions.js'
import PageHeader from '../components/layout/PageHeader.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import AccountsDashboard from './dashboards/AccountsDashboard.jsx'
import AdminDashboard from './dashboards/AdminDashboard.jsx'
import SiteManagerDashboard from './dashboards/SiteManagerDashboard.jsx'
import TenderDashboard from './dashboards/TenderDashboard.jsx'

export default function Dashboard() {
  const { currentUser, currentRole, roleMeta } = useAuth()

  const renderRoleDashboard = () => {
    switch (currentRole) {
      case ROLES.TENDER_PERSON:
        return <TenderDashboard />
      case ROLES.ACCOUNTS_PERSON:
        return <AccountsDashboard />
      case ROLES.SITE_MANAGER:
        return <SiteManagerDashboard />
      case ROLES.ADMIN:
      default:
        return <AdminDashboard />
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {currentRole !== ROLES.ADMIN && (
        <PageHeader
          title={`${roleMeta?.label || 'Workspace'} Dashboard`}
          description={`${currentUser?.name} (${currentUser?.designation}) • ${currentUser?.office} Office`}
        />
      )}

      {renderRoleDashboard()}
    </div>
  )
}
