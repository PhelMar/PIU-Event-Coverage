export const ROLES = {
  ADMIN: 'admin',
  STAFF: 'staff',
  USER:  'user',
}

export const ROLE_LABELS = {
  admin: 'Administrator',
  staff: 'Staff',
  user:  'Requestor',
}

export const REQUEST_STATUS = {
  PENDING:  'pending',
  APPROVED: 'approved',
  DEFERRED: 'deferred',
  DECLINED: 'declined',
}

export const STATUS_COLORS = {
  pending:  'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  deferred: 'bg-blue-100 text-blue-800',
  declined: 'bg-red-100 text-red-800',
}