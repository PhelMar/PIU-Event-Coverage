import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/shared/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import Button from './components/ui/Button'
import { Mail, ShieldX } from 'lucide-react'

import LoginPage          from './pages/auth/LoginPage'
import RegisterPage       from './pages/auth/RegisterPage'
import VerifyEmailPage    from './pages/auth/VerifyEmailPage'
import AdminDashboard     from './pages/dashboard/AdminDashboard'
import StaffDashboard     from './pages/dashboard/StaffDashboard'
import UserDashboard      from './pages/dashboard/UserDashboard'
import NewRequestPage     from './pages/requests/NewRequestPage'
import RequestsPage       from './pages/requests/RequestsPage'
import RequestDetailPage  from './pages/requests/RequestDetailPage'
import CalendarPage       from './pages/calendar/CalendarPage'
import UserManagementPage from './pages/admin/UserManagementPage'
import { useAuth }        from './hooks/useAuth'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'

// ── Role-based dashboard router ───────────────────────────────────────────
function DashboardRouter() {
  const { isAdmin, isStaff } = useAuth()
  if (isAdmin) return <AdminDashboard />
  if (isStaff) return <StaffDashboard />
  return <UserDashboard />
}

// ── Reusable static page wrapper ──────────────────────────────────────────
function StaticPage({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center
                    bg-gradient-to-br from-slate-900 to-indigo-950 p-4">
      <div className="bg-white rounded-2xl shadow-xl p-10 text-center max-w-md w-full">
        {children}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* ── Public routes ───────────────────────────────────────────── */}
          <Route path="/login"        element={<LoginPage />} />
          <Route path="/register"     element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />

          {/* ── Pending activation ──────────────────────────────────────── */}
          <Route
            path="/pending-activation"
            element={
              <StaticPage>
                <div className="p-4 bg-[#fdf9ec] rounded-full inline-flex mb-5">
                  <Mail size={32} className="text-[#ddc774]" />
                </div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">
                  Check Your Email
                </h2>
                <p className="text-slate-500 text-sm mb-5">
                  We sent a verification link to your email address.
                  Please verify your email first, then wait for admin approval.
                </p>

                {/* Steps */}
                <div className="bg-slate-50 rounded-xl p-4 text-left space-y-3 mb-6">
                  {[
                    'Check your inbox for a verification email',
                    'Click the verification link in the email',
                    'Wait for an administrator to activate your account',
                    'Sign in once your account is approved',
                  ].map((step, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-[#0e4308] text-white
                                      text-xs flex items-center justify-center
                                      shrink-0 mt-0.5 font-bold">
                        {i + 1}
                      </div>
                      <p className="text-sm text-slate-600">{step}</p>
                    </div>
                  ))}
                </div>

                <Link to="/login">
                  <Button variant="secondary" className="w-full">
                    Back to Sign In
                  </Button>
                </Link>

                <p className="text-xs text-slate-400 mt-4">
                  Check your spam folder if you don't see the email.
                </p>
              </StaticPage>
            }
          />

          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* ── Unauthorized ────────────────────────────────────────────── */}
          <Route
            path="/unauthorized"
            element={
              <StaticPage>
                <div className="p-4 bg-red-50 rounded-full inline-flex mb-5">
                  <ShieldX size={32} className="text-red-500" />
                </div>
                <h2 className="text-xl font-bold text-red-600 mb-2">
                  Access Denied
                </h2>
                <p className="text-slate-500 text-sm mb-6">
                  You don't have permission to view this page.
                </p>
                <Link to="/dashboard">
                  <Button variant="secondary" className="w-full">
                    Back to Dashboard
                  </Button>
                </Link>
              </StaticPage>
            }
          />

          {/* ── Protected routes — all wrapped inside AppLayout ─────────── */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardRouter />} />
            <Route path="/calendar"  element={<CalendarPage />} />

            <Route
              path="/requests/new"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <NewRequestPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/requests"
              element={
                <ProtectedRoute allowedRoles={['admin', 'staff']}>
                  <RequestsPage />
                </ProtectedRoute>
              }
            />

            <Route path="/requests/:id" element={<RequestDetailPage />} />

            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* ── Fallback ────────────────────────────────────────────────── */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}