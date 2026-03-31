import React, { useState } from 'react'
import { useAllRequests } from '../../hooks/useRequests'
import Spinner from '../../components/ui/Spinner'
import Badge from '../../components/ui/Badge'
import Modal from '../../components/ui/Modal'
import { STATUS_COLORS } from '../../constants/roles'
import {
  format, startOfMonth, endOfMonth,
  eachDayOfInterval, isSameDay, addMonths, subMonths,
  getDay, isToday as checkToday,
} from 'date-fns'
import {
  ChevronLeft, ChevronRight, CalendarDays,
  Clock, MapPin, User, Building2, CalendarX,
} from 'lucide-react'

// ── Status dot colors ──────────────────────────────────────────────────────
const STATUS_DOT = {
  pending:  'bg-amber-400',
  approved: 'bg-emerald-400',
  declined: 'bg-red-400',
  deferred: 'bg-blue-400',
}

// ── Event pill colors by status ────────────────────────────────────────────
const EVENT_PILL = {
  pending:  'bg-amber-50 text-amber-800 border border-[#ddc774]',
  approved: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  declined: 'bg-red-50 text-red-700 border border-red-200',
  deferred: 'bg-blue-50 text-blue-800 border border-blue-200',
}

export default function CalendarPage() {
  const { requests, loading } = useAllRequests()
  const [current, setCurrent]       = useState(new Date())
  const [selectedDay, setSelectedDay] = useState(null)
  const [modalOpen, setModalOpen]   = useState(false)

  const monthStart = startOfMonth(current)
  const monthEnd   = endOfMonth(current)
  const days       = eachDayOfInterval({ start: monthStart, end: monthEnd })
  const startPad   = getDay(monthStart)

  const eventsOn = (day) =>
    requests.filter(r => r.eventDate === format(day, 'yyyy-MM-dd'))

  const handleDayClick = (day) => {
    setSelectedDay(day)
    setModalOpen(true)
  }

  const selectedEvents = selectedDay ? eventsOn(selectedDay) : []

  // ── Legend counts for current month ───────────────────────────────────────
  const monthStr = format(current, 'yyyy-MM')
  const monthRequests = requests.filter(r => r.eventDate?.startsWith(monthStr))
  const legend = {
    pending:  monthRequests.filter(r => r.status === 'pending').length,
    approved: monthRequests.filter(r => r.status === 'approved').length,
    declined: monthRequests.filter(r => r.status === 'declined').length,
    deferred: monthRequests.filter(r => r.status === 'deferred').length,
  }

  return (
    <div className="space-y-4">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            {format(current, 'MMMM yyyy')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Click any date to view bookings
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrent(d => subMonths(d, 1))}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => setCurrent(new Date())}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors"
          >
            Today
          </button>
          <button
            onClick={() => setCurrent(d => addMonths(d, 1))}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* ── Legend ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3">
        {Object.entries(legend).map(([status, count]) => (
          <div key={status} className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${STATUS_DOT[status]}`} />
            <span className="text-xs text-slate-500 capitalize">{status}</span>
            <span className="text-xs font-semibold text-slate-700">({count})</span>
          </div>
        ))}
      </div>

      {loading ? <Spinner className="py-20" /> : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">

          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {d}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7">

            {/* Empty padding cells */}
            {Array.from({ length: startPad }).map((_, i) => (
              <div
                key={`pad-${i}`}
                className="min-h-24 border-b border-r border-slate-100 bg-slate-50/40"
              />
            ))}

            {days.map(day => {
              const events  = eventsOn(day)
              const isToday = checkToday(day)
              const hasEvents = events.length > 0

              return (
                <div
                  key={day.toString()}
                  onClick={() => handleDayClick(day)}
                  className={`
                    min-h-24 border-b border-r border-slate-100 p-2
                    cursor-pointer transition-colors group
                    ${isToday ? 'bg-[#f0f7ef]/60' : 'hover:bg-slate-50'}
                    ${hasEvents ? 'hover:bg-[#f0f7ef]/40' : ''}
                  `}
                >
                  {/* Day number */}
                  <div className="flex items-center justify-between mb-1">
                    <span className={`
                      inline-flex items-center justify-center w-6 h-6 rounded-full
                      text-xs font-semibold transition-colors
                      ${isToday
                        ? 'bg-[#0e4308] text-white'
                        : 'text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-700'}
                    `}>
                      {format(day, 'd')}
                    </span>
                    {/* dot indicator if has events */}
                    {hasEvents && !isToday && (
                      <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[events[0].status] || 'bg-slate-400'}`} />
                    )}
                  </div>

                  {/* Event pills */}
                  <div className="space-y-0.5">
                    {events.slice(0, 2).map(e => (
                      <div
                        key={e.id}
                        className={`
                          text-xs px-1.5 py-0.5 rounded-md truncate font-medium
                          ${EVENT_PILL[e.status] || 'bg-slate-100 text-slate-700'}
                        `}
                        title={e.title}
                      >
                        {e.title}
                      </div>
                    ))}
                    {events.length > 2 && (
                      <div className="text-xs text-indigo-500 font-medium pl-1">
                        +{events.length - 2} more
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Day Detail Modal ────────────────────────────────────────────────── */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelectedDay(null) }}
        title={
          selectedDay
            ? format(selectedDay, 'EEEE, MMMM d, yyyy')
            : 'Day Details'
        }
      >
        {selectedDay && (
          <div className="space-y-4">

            {/* Date badge */}
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <div className="p-2 bg-[#f0f7ef] rounded-xl">
                <CalendarDays size={16} className="text-[#0e4308]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {format(selectedDay, 'MMMM d, yyyy')}
                </p>
                <p className="text-xs text-slate-400">
                  {selectedEvents.length === 0
                    ? 'No bookings on this day'
                    : `${selectedEvents.length} booking${selectedEvents.length > 1 ? 's' : ''} scheduled`}
                </p>
              </div>
            </div>

            {/* No events state */}
            {selectedEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="p-4 bg-slate-50 rounded-2xl mb-3">
                  <CalendarX size={28} className="text-slate-300" />
                </div>
                <p className="text-sm font-medium text-slate-500">
                  No events booked on this day
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  This date is available for scheduling
                </p>
              </div>
            ) : (
              // Event cards
              <div className="space-y-3">
                {selectedEvents.map(e => (
                  <div
                    key={e.id}
                    className="rounded-xl border border-slate-200 overflow-hidden"
                  >
                    {/* Card header */}
                    <div className={`px-4 py-3 flex items-start justify-between gap-3
                      ${e.status === 'approved' ? 'bg-emerald-50'
                      : e.status === 'pending'  ? 'bg-amber-50'
                      : e.status === 'declined' ? 'bg-red-50'
                      : 'bg-blue-50'}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">
                          {e.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">{e.office}</p>
                      </div>
                      <Badge className={`${STATUS_COLORS[e.status]} shrink-0`}>
                        {e.status}
                      </Badge>
                    </div>

                    {/* Card body */}
                    <div className="px-4 py-3 space-y-2 bg-white">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Clock size={13} className="text-slate-400 shrink-0" />
                        <span>{e.timeFrom} – {e.timeTo}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <MapPin size={13} className="text-slate-400 shrink-0" />
                        <span className="truncate">{e.venue}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <User size={13} className="text-slate-400 shrink-0" />
                        <span>{e.name}</span>
                        {e.position && (
                          <span className="text-slate-400">· {e.position}</span>
                        )}
                      </div>
                      {e.campus && (
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Building2 size={13} className="text-slate-400 shrink-0" />
                          <span>{e.campus}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        )}
      </Modal>

    </div>
  )
}