/**
 * Strip HTML tags and dangerous characters from a string value.
 * Does NOT trim whitespace during typing — trimming happens only on submit.
 */
export function sanitizeText(value) {
  if (typeof value !== 'string') return ''
  return value
    .replace(/<[^>]*>/g, '')   // strip HTML tags
    .replace(/[<>'"]/g, '')    // strip remaining dangerous chars
    .slice(0, 2000)            // hard cap length
}

/**
 * Use ONLY on final submit before writing to Firestore.
 * Trims all string fields and sanitizes them.
 */
export function sanitizeRequestPayload(data) {
  const clean = {}
  for (const [key, val] of Object.entries(data)) {
    if (typeof val === 'string') {
      clean[key] = sanitizeText(val).trim()   // trim only on submit
    } else if (Array.isArray(val)) {
      clean[key] = val.map(v => (typeof v === 'string' ? sanitizeText(v).trim() : v))
    } else {
      clean[key] = val
    }
  }
  return clean
}