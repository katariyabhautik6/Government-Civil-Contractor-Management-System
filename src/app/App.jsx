import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from '../components/auth/ProtectedRoute.jsx'
import LoadingState from '../components/common/LoadingState.jsx'
import AppLayout from '../components/layout/AppLayout.jsx'

const Accounts = lazy(() => import('../pages/Accounts.jsx'))
const Attendance = lazy(() => import('../pages/Attendance.jsx'))
const BillDetail = lazy(() => import('../pages/BillDetail.jsx'))
const Checklists = lazy(() => import('../pages/Checklists.jsx'))
const Closure = lazy(() => import('../pages/Closure.jsx'))
const Dashboard = lazy(() => import('../pages/Dashboard.jsx'))
const EMD = lazy(() => import('../pages/EMD.jsx'))
const Login = lazy(() => import('../pages/Login.jsx'))
const Projects = lazy(() => import('../pages/Projects.jsx'))
const Reports = lazy(() => import('../pages/Reports.jsx'))
const Settings = lazy(() => import('../pages/Settings.jsx'))
const SiteDetail = lazy(() => import('../pages/SiteDetail.jsx'))
const Sites = lazy(() => import('../pages/Sites.jsx'))
const Team = lazy(() => import('../pages/Team.jsx'))
const TenderDetail = lazy(() => import('../pages/TenderDetail.jsx'))
const Tenders = lazy(() => import('../pages/Tenders.jsx'))

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="p-4 sm:p-6">
          <LoadingState label="Loading module..." rows={4} />
        </div>
      }
    >
      <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute requiredPath="/">
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <ProtectedRoute requiredPath="/">
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="tenders"
          element={
            <ProtectedRoute requiredPath="/tenders">
              <Tenders />
            </ProtectedRoute>
          }
        />
        <Route
          path="tenders/:tenderId"
          element={
            <ProtectedRoute requiredPath="/tenders">
              <TenderDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="emd"
          element={
            <ProtectedRoute requiredPath="/emd">
              <EMD />
            </ProtectedRoute>
          }
        />
        <Route
          path="checklists"
          element={
            <ProtectedRoute requiredPath="/checklists">
              <Checklists />
            </ProtectedRoute>
          }
        />
        <Route
          path="projects"
          element={
            <ProtectedRoute requiredPath="/projects">
              <Projects />
            </ProtectedRoute>
          }
        />
        <Route
          path="sites"
          element={
            <ProtectedRoute requiredPath="/sites">
              <Sites />
            </ProtectedRoute>
          }
        />
        <Route
          path="sites/:projectId"
          element={
            <ProtectedRoute requiredPath="/sites">
              <SiteDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="accounts"
          element={
            <ProtectedRoute requiredPath="/accounts">
              <Accounts />
            </ProtectedRoute>
          }
        />
        <Route
          path="accounts/bills/:billId"
          element={
            <ProtectedRoute requiredPath="/accounts">
              <BillDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="attendance"
          element={
            <ProtectedRoute requiredPath="/attendance">
              <Attendance />
            </ProtectedRoute>
          }
        />
        <Route
          path="closure"
          element={
            <ProtectedRoute requiredPath="/closure">
              <Closure />
            </ProtectedRoute>
          }
        />
        <Route
          path="team"
          element={
            <ProtectedRoute requiredPath="/team">
              <Team />
            </ProtectedRoute>
          }
        />
        <Route
          path="reports"
          element={
            <ProtectedRoute requiredPath="/reports">
              <Reports />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute requiredPath="/settings">
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      </Routes>
    </Suspense>
  )
}
