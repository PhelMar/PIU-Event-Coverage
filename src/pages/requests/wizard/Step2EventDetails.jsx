import React, { useState } from 'react'
import Input from '../../../components/ui/Input'
import Button from '../../../components/ui/Button'
import { sanitizeText } from '../../../lib/sanitize'
import { validateEventDate, validateRequired, validateTimeRange } from '../../../lib/validators'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '../../../firebase/config'
import { format, addDays } from 'date-fns'

const getMinDate = () => format(addDays(new Date(), 1), 'yyyy-MM-dd')
const getMaxDate = () => format(addDays(new Date(), 730), 'yyyy-MM-dd')

export default function Step2EventDetails({ data, setData, onNext, onBack }) {
  const [errors, setErrors]     = useState({})
  const [checking, setChecking] = useState(false)
  const [conflictMsg, setConflictMsg] = useState('')

  const handle = (e) => {
    const { name, value } = e.target
    setData(d => ({ ...d, [name]: value.replace(/<[^>]*>/g, '') }))
  }

  const handleTextarea = (e) => {
    const { name, value } = e.target
    setData(d => ({ ...d, [name]: value.replace(/<[^>]*>/g, '').slice(0, 2000) }))
  }

  // ── Conflict check ────────────────────────────────────────────────────────
  // Step 1: query only by venue + date (2-field query, no index needed)
  // Step 2: filter time overlap in JS
  const checkConflict = async () => {
    const { venue, eventDate, timeFrom, timeTo } = data
    if (!venue || !eventDate || !timeFrom || !timeTo) return null

    try {
      // Query by venue + date only first
      const q = query(
        collection(db, 'requests'),
        where('venue',     '==', venue.trim()),
        where('eventDate', '==', eventDate),
        where('status',    'in', ['pending', 'approved'])
      )
      const snap = await getDocs(q)

      if (snap.empty) return null

      // Filter time overlap in JavaScript
      const overlapping = snap.docs.find(doc => {
        const d = doc.data()
        const existingFrom = d.timeFrom
        const existingTo   = d.timeTo

        // Two ranges overlap if one starts before the other ends
        // Overlap condition: NOT (newTo <= existingFrom OR newFrom >= existingTo)
        const overlaps = !(timeTo <= existingFrom || timeFrom >= existingTo)
        return overlaps
      })

      if (overlapping) {
        const d = overlapping.data()
        return `"${d.title || 'Another event'}" is already booked at this venue on ${eventDate} from ${d.timeFrom} to ${d.timeTo}.`
      }

      return null
    } catch (err) {
      console.error('Conflict check failed:', err.message)
      // If query fails (e.g. missing index), block submission and show error
      return 'Could not verify availability. Please try again or contact support.'
    }
  }

  const validate = () => {
    const e = {}
    const requiredFields = {
      title:     'Event Title',
      venue:     'Venue / Location',
      eventDate: 'Event Date',
      timeFrom:  'Start Time',
      timeTo:    'End Time',
    }
    Object.entries(requiredFields).forEach(([field, label]) => {
      const err = validateRequired(data[field], label)
      if (err) e[field] = err
    })

    const dateErr = validateEventDate(data.eventDate)
    if (dateErr) e.eventDate = dateErr

    const timeErr = validateTimeRange(data.timeFrom, data.timeTo)
    if (timeErr) e.timeTo = timeErr

    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleNext = async () => {
    setConflictMsg('')
    if (!validate()) return

    setChecking(true)
    const conflict = await checkConflict()
    setChecking(false)

    if (conflict) {
      setConflictMsg(conflict)
      return
    }

    onNext()
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-800 mb-1">Event Details</h2>
      <p className="text-sm text-slate-500 mb-6">
        Provide complete details about the event requiring media coverage.
      </p>

      <div className="space-y-5">

        <Input
          label="Event Title"
          name="title"
          placeholder="e.g. Annual Leadership Summit 2025"
          value={data.title || ''}
          onChange={handle}
          error={errors.title}
        />

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Event Description</label>
          <textarea
            name="description"
            rows={3}
            placeholder="Brief overview of the event, its purpose, and expected outcomes…"
            value={data.description || ''}
            onChange={handleTextarea}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white
                       focus:outline-none focus:ring-2 focus:ring-[#59ab4a] resize-none
                       placeholder-slate-400"
          />
        </div>

        {/* Date + Time */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Event Date</label>
            <input
              type="date"
              name="eventDate"
              value={data.eventDate || ''}
              min={getMinDate()}
              max={getMaxDate()}
              onChange={handle}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-white
                          focus:outline-none focus:ring-2 focus:ring-[#59ab4a]
                          ${errors.eventDate ? 'border-red-400' : 'border-slate-300'}`}
            />
            {errors.eventDate && <p className="text-xs text-red-500">{errors.eventDate}</p>}
            <p className="text-xs text-slate-400">Min: {getMinDate()}</p>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Time From</label>
            <input
              type="time"
              name="timeFrom"
              value={data.timeFrom || ''}
              onChange={handle}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-white
                          focus:outline-none focus:ring-2 focus:ring-[#59ab4a]
                          ${errors.timeFrom ? 'border-red-400' : 'border-slate-300'}`}
            />
            {errors.timeFrom && <p className="text-xs text-red-500">{errors.timeFrom}</p>}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Time To</label>
            <input
              type="time"
              name="timeTo"
              value={data.timeTo || ''}
              onChange={handle}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-white
                          focus:outline-none focus:ring-2 focus:ring-[#59ab4a]
                          ${errors.timeTo ? 'border-red-400' : 'border-slate-300'}`}
            />
            {errors.timeTo && <p className="text-xs text-red-500">{errors.timeTo}</p>}
          </div>
        </div>

        {/* Conflict error banner */}
        {conflictMsg && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2 items-start">
            <span className="text-red-500 mt-0.5 shrink-0">⚠️</span>
            <div>
              <p className="text-sm font-semibold text-red-700">Scheduling Conflict Detected</p>
              <p className="text-sm text-red-600 mt-0.5">{conflictMsg}</p>
              <p className="text-xs text-red-400 mt-1">
                Please choose a different venue, date, or time slot.
              </p>
            </div>
          </div>
        )}

        {/* Venue */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Venue / Location</label>
          <input
            type="text"
            name="venue"
            placeholder="e.g. Main Auditorium, Building A, 2nd Floor"
            value={data.venue || ''}
            onChange={handle}
            className={`w-full px-3 py-2 text-sm rounded-lg border bg-white
                        focus:outline-none focus:ring-2 focus:ring-[#59ab4a]
                        ${errors.venue ? 'border-red-400' : 'border-slate-300'}`}
          />
          {errors.venue && <p className="text-xs text-red-500">{errors.venue}</p>}
        </div>

        {/* Participants */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">
            Expected Number of Participants
          </label>
          <input
            type="number"
            name="participants"
            placeholder="e.g. 200"
            min="0"
            value={data.participants || ''}
            onChange={handle}
            className="w-full sm:w-48 px-3 py-2 text-sm rounded-lg border border-slate-300
                       bg-white focus:outline-none focus:ring-2 focus:ring-[#59ab4a]"
          />
        </div>

        {/* Guests of Honor */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">
            Guest(s) of Honor / Key Speaker(s)
          </label>
          <p className="text-xs text-slate-400 -mt-0.5 mb-1">
            Please include their positions or designations.
          </p>
          <textarea
            name="guests"
            rows={3}
            placeholder={`e.g.\n• Dr. Juan dela Cruz — University President\n• Engr. Maria Santos — Guest Speaker, DOST`}
            value={data.guests || ''}
            onChange={handleTextarea}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white
                       focus:outline-none focus:ring-2 focus:ring-[#59ab4a] resize-none
                       placeholder-slate-400"
          />
        </div>

        {/* External Partners */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">
            External Partners / Sponsors
          </label>
          <p className="text-xs text-slate-400 -mt-0.5 mb-1">
            List any organizations, agencies, or companies involved.
          </p>
          <textarea
            name="externalPartners"
            rows={3}
            placeholder={`e.g.\n• Department of Science and Technology (DOST)\n• Philippine Red Cross — Davao Chapter`}
            value={data.externalPartners || ''}
            onChange={handleTextarea}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white
                       focus:outline-none focus:ring-2 focus:ring-[#59ab4a] resize-none
                       placeholder-slate-400"
          />
        </div>

      </div>

      <div className="flex justify-between mt-6">
        <Button variant="secondary" onClick={onBack}>← Back</Button>
        <Button onClick={handleNext} loading={checking}>
          {checking ? 'Checking availability…' : 'Next →'}
        </Button>
      </div>
    </div>
  )
}