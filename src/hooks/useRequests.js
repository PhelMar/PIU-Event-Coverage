import { useState, useEffect } from 'react'
import {
  collection, query, where, orderBy,
  onSnapshot, addDoc, updateDoc,
  doc, serverTimestamp, arrayUnion,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from './useAuth'
import { sanitizeRequestPayload } from '../lib/sanitize'

export function useMyRequests() {
  const { currentUser } = useAuth()
  const [requests, setRequests] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    if (!currentUser) return
    const q = query(
      collection(db, 'requests'),
      where('requestorId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    )
    const unsub = onSnapshot(q, snap => {
      setRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
    return unsub
  }, [currentUser])

  return { requests, loading }
}

export function useAllRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    const q = query(collection(db, 'requests'), orderBy('createdAt', 'desc'))
    const unsub = onSnapshot(q, snap => {
      setRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
    return unsub
  }, [])

  return { requests, loading }
}

export async function submitRequest(payload) {
  const clean = sanitizeRequestPayload(payload)
  return addDoc(collection(db, 'requests'), {
    ...clean,
    status:        'pending',
    assignedStaff: null,
    activityLog:   [{
      action:    'Request submitted',
      by:        clean.name || 'Requestor',
      byUid:     clean.requestorId,
      role:      'user',
      timestamp: new Date().toISOString(),
    }],
    createdAt:  serverTimestamp(),
    updatedAt:  serverTimestamp(),
  })
}

/**
 * Update request fields and append an activity log entry atomically.
 * @param {string} requestId
 * @param {object} fields      - fields to update (status, assignedStaff, etc.)
 * @param {object} logEntry    - { action, by, byUid, role }
 */
export async function updateRequestStatus(requestId, fields, logEntry = null) {
  const payload = {
    ...fields,
    updatedAt: serverTimestamp(),
  }

  if (logEntry) {
    payload.activityLog = arrayUnion({
      ...logEntry,
      timestamp: new Date().toISOString(),
    })
  }

  return updateDoc(doc(db, 'requests', requestId), payload)
}