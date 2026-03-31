import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import Spinner from '../ui/Spinner'

export default function ProtectedRoute({
  children,
  allowedRoles = [],
  requireActive = true,
}) {
  const { currentUser, userProfile, loading } = useAuth()
  const location = useLocation()

  // Still initializing Firebase auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={40} />
      </div>
    )
  }

  // Auth resolved but no user — go to login
  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Auth resolved, user exists, but profile not loaded from Firestore yet
  // Wait instead of redirecting to /pending-activation prematurely
  if (!userProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={40} />
      </div>
    )
  }

  // Profile loaded — now check isActive
  if (requireActive && !userProfile.isActive) {
    return <Navigate to="/pending-activation" replace />
  }

  // Check role access
  if (allowedRoles.length > 0 && !allowedRoles.includes(userProfile.role)) {
    return <Navigate to="/unauthorized" replace />
  }

  return children
}