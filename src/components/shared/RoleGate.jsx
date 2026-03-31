import React from 'react'
import { useAuth } from '../../hooks/useAuth'

/**
 * Renders children only when the current user's role matches.
 * Usage: <RoleGate roles={['admin', 'staff']}>...</RoleGate>
 */
export default function RoleGate({ roles = [], children }) {
  const { userProfile } = useAuth()
  if (!roles.includes(userProfile?.role)) return null
  return <>{children}</>
}