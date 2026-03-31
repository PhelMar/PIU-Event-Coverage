import { useState, useEffect } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/config'

export function useStaffList() {
  const [staffList, setStaffList] = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    // Reading from your 'staff' collection directly
    const unsub = onSnapshot(collection(db, 'staff'), snap => {
      setStaffList(snap.docs.map(d => ({
        id:          d.id,
        displayName: d.data().name || d.data().displayName || 'Unnamed',
        email:       d.data().email || '',
        ...d.data(),
      })))
      setLoading(false)
    })
    return unsub
  }, [])

  return { staffList, loading }
}