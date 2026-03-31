import React, { useEffect, useState } from 'react'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '../../../firebase/config'
import { useAuth } from '../../../hooks/useAuth'
import Input from '../../../components/ui/Input'
import Button from '../../../components/ui/Button'
import Spinner from '../../../components/ui/Spinner'
import { validateEmail, validateRequired } from '../../../lib/validators'

export default function Step1Requestor({ data, setData, onNext }) {
  const { currentUser, userProfile } = useAuth()
  const [errors, setErrors]     = useState({})
  const [campuses, setCampuses] = useState([])
  const [loadingCampuses, setLoadingCampuses] = useState(true)

  // ── Pull campuses from Firestore ──────────────────────────────────────────
  useEffect(() => {
    async function fetchCampuses() {
      try {
        const q    = query(collection(db, 'campuses'), where('isActive', '==', true))
        const snap = await getDocs(q)
        setCampuses(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      } catch (err) {
        console.error('Failed to load campuses:', err)
      } finally {
        setLoadingCampuses(false)
      }
    }
    fetchCampuses()
  }, [])

  // ── Pre-fill locked fields from auth profile ──────────────────────────────
  useEffect(() => {
    if (!userProfile) return
    setData(d => ({
      ...d,
      name:  d.name  || userProfile.displayName || '',
      email: d.email || userProfile.email       || '',
    }))
  }, [userProfile])

  // ── Only allow edits on non-locked fields ─────────────────────────────────
  const handle = (e) => {
    const { name, value } = e.target
    // name and email are locked — pulled from auth, cannot be changed
    if (name === 'name' || name === 'email') return
    setData(d => ({ ...d, [name]: value }))
  }

  const handleCampus = (e) => {
    const selected = campuses.find(c => c.id === e.target.value)
    if (!selected) {
      setData(d => ({ ...d, campusId: '', campus: '' }))
      return
    }
    // Store both id (for reference) and name (for display/query)
    setData(d => ({ ...d, campusId: selected.id, campus: selected.name }))
  }

  const validate = () => {
    const e = {}
    const required = { office: 'Office', position: 'Position', campus: 'Campus' }
    Object.entries(required).forEach(([field, label]) => {
      const err = validateRequired(data[field], label)
      if (err) e[field] = err
    })
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleNext = () => { if (validate()) onNext() }

  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-800 mb-1">Requestor Information</h2>
      <p className="text-sm text-slate-500 mb-6">
        Your name and email are pulled from your account and cannot be changed.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        {/* Locked — from Firebase Auth profile */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Full Name</label>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500 cursor-not-allowed">
            <span className="flex-1">{data.name || '—'}</span>
            <span className="text-xs text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded font-medium">
              Locked
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Email Address</label>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500 cursor-not-allowed">
            <span className="flex-1">{data.email || '—'}</span>
            <span className="text-xs text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded font-medium">
              Locked
            </span>
          </div>
        </div>

        {/* Editable fields */}
        <Input
          label="Office / Department"
          name="office"
          placeholder="e.g. Office of Student Affairs"
          value={data.office || ''}
          onChange={handle}
          error={errors.office}
        />

        <Input
          label="Position / Designation"
          name="position"
          placeholder="e.g. Director"
          value={data.position || ''}
          onChange={handle}
          error={errors.position}
        />

        {/* Campus — pulled from Firestore */}
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-sm font-medium text-slate-700">Campus</label>

          {loadingCampuses ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50">
              <Spinner size={14} />
              <span className="text-sm text-slate-400">Loading campuses…</span>
            </div>
          ) : (
            <select
              name="campusId"
              value={data.campusId || ''}
              onChange={handleCampus}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white
                         focus:outline-none focus:ring-2 focus:ring-[#59ab4a]"
            >
              <option value="">Select campus…</option>
              {campuses.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}

          {errors.campus && <p className="text-xs text-red-500">{errors.campus}</p>}
        </div>

      </div>

      <div className="flex justify-end mt-6">
        <Button onClick={handleNext}>Next →</Button>
      </div>
    </div>
  )
}