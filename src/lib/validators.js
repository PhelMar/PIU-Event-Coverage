import { addDays, parseISO, isValid, isBefore } from 'date-fns'

export function validateEventDate(dateStr) {
  if (!dateStr) return 'Event date is required.'
  const date = parseISO(dateStr)
  if (!isValid(date)) return 'Invalid date.'
  const minDate = addDays(new Date(), 1)
  if (isBefore(date, minDate)) {
    return 'Event date must be at least 1 days from today.'
  }
  return null
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? null
    : 'Please enter a valid email address.'
}

export function validateRequired(value, fieldName = 'This field') {
  if (!value || String(value).trim() === '') {
    return `${fieldName} is required.`
  }
  return null
}

export function validateTimeRange(from, to) {
  if (!from || !to) return 'Both start and end times are required.'
  if (from >= to) return 'End time must be after start time.'
  return null
}