import React, { useState, useEffect } from 'react'
import {
  collection, query, where, orderBy,
  limit, startAfter, getDocs, getCountFromServer,
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuth } from '../../hooks/useAuth'
import { useStaffList } from '../../hooks/useStaff'
import { updateRequestStatus } from '../../hooks/useRequests'
import Spinner from '../../components/ui/Spinner'
import Badge from '../../components/ui/Badge'
import Modal from '../../components/ui/Modal'
import { STATUS_COLORS, REQUEST_STATUS } from '../../constants/roles'
import { Link } from 'react-router-dom'
import {
  ClipboardList, Clock, CheckCircle2, XCircle,
  CalendarClock, ChevronDown, ActivitySquare,
  AlertCircle, ChevronLeft, ChevronRight,
  CalendarDays, MapPin, User, Building2,
} from 'lucide-react'

const PAGE_SIZE = 8

// ── Status icons ───────────────────────────────────────────────────────────
const STATUS_ICONS = {
  pending:  <Clock size={14} className="text-[#ddc774]" />,
  approved: <CheckCircle2 size={14} className="text-emerald-500" />,
  declined: <XCircle size={14} className="text-red-500" />,
  deferred: <CalendarClock size={14} className="text-blue-500" />,
}

// ── Stat card ──────────────────────────────────────────────────────────────
function StatCard({ label, count, icon, color }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
      <div className={`p-2.5 rounded-xl ${color}`}>{icon}</div>
      <div>
        <p className="text-xl font-bold text-slate-800">{count}</p>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
      </div>
    </div>
  )
}

// ── Activity log ───────────────────────────────────────────────────────────
function ActivityLog({ logs = [] }) {
  if (!logs.length) {
    return <p className="text-xs text-slate-400 italic py-2">No activity recorded yet.</p>
  }
  const sorted = [...logs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
  const roleColor = {
    admin: 'bg-[#dceeda] text-indigo-700',
    staff: 'bg-emerald-100 text-emerald-700',
    user:  'bg-slate-100 text-slate-600',
  }
  return (
    <ol className="relative border-l border-slate-200 space-y-4 ml-2">
      {sorted.map((log, idx) => (
        <li key={idx} className="ml-4">
          <span className="absolute -left-1.5 mt-1 w-3 h-3 rounded-full border-2 border-white bg-indigo-400" />
          <div className="flex flex-wrap items-center gap-2 mb-0.5">
            <span className="text-xs font-semibold text-slate-700">{log.action}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${roleColor[log.role] || 'bg-slate-100 text-slate-500'}`}>
              {log.role}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            By <span className="font-medium text-slate-700">{log.by}</span>
            {' · '}
            {new Date(log.timestamp).toLocaleString('en-PH', {
              month: 'short', day: 'numeric',
              hour: '2-digit', minute: '2-digit',
            })}
          </p>
        </li>
      ))}
    </ol>
  )
}

// ── Main ───────────────────────────────────────────────────────────────────
export default function StaffDashboard() {
  const { currentUser, userProfile }         = useAuth()
  const { staffList, loading: staffLoading } = useStaffList()

  const [requests, setRequests]           = useState([])
  const [loading, setLoading]             = useState(true)
  const [loadingMore, setLoadingMore]     = useState(false)
  const [currentPage, setCurrentPage]     = useState(1)
  const [totalCount, setTotalCount]       = useState(0)
  const [pageSnapshots, setPageSnapshots] = useState([null])
  const [error, setError]                 = useState('')

  const [selectedRequest, setSelectedRequest] = useState(null)
  const [logModal, setLogModal]               = useState(false)
  const [updating, setUpdating]               = useState(null)
  const [statusFilter, setStatusFilter]       = useState('all')

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // ── Fetch count ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser) return
    fetchCount()
  }, [currentUser, statusFilter])

  const fetchCount = async () => {
    try {
      const constraints = buildConstraints(true)
      const snap = await getCountFromServer(query(collection(db, 'requests'), ...constraints))
      setTotalCount(snap.data().count)
      // Reset pagination when filter changes
      setCurrentPage(1)
      setPageSnapshots([null])
    } catch (err) {
      console.error('Count error:', err)
    }
  }

  // ── Build query constraints ──────────────────────────────────────────────
  // Staff sees pending OR assigned to them
  const buildConstraints = (forCount = false) => {
    const constraints = [orderBy('createdAt', 'desc')]
    if (statusFilter !== 'all') {
      constraints.push(where('status', '==', statusFilter))
    }
    if (!forCount) constraints.push(limit(PAGE_SIZE))
    return constraints
  }

  // ── Fetch page ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser) return
    fetchPage(currentPage)
  }, [currentPage, currentUser, statusFilter])

  const fetchPage = async (page) => {
    page === 1 ? setLoading(true) : setLoadingMore(true)
    setError('')
    try {
      const cursor      = pageSnapshots[page - 1]
      const constraints = buildConstraints()

      const q = cursor
        ? query(collection(db, 'requests'), ...constraints.slice(0, -1), startAfter(cursor), limit(PAGE_SIZE))
        : query(collection(db, 'requests'), ...constraints)

      const snap = await getDocs(q)
      const all  = snap.docs.map(d => ({ id: d.id, ...d.data() }))

      // Client-side filter: staff sees pending + assigned to them + acted on
      const visible = all.filter(r => {
        if (r.status === 'pending') return true
        if (r.assignedStaff === currentUser?.uid) return true
        return (r.activityLog || []).some(log => log.byUid === currentUser?.uid)
      })

      setRequests(visible)

      if (snap.docs.length > 0) {
        const last = snap.docs[snap.docs.length - 1]
        setPageSnapshots(prev => {
          const updated = [...prev]
          updated[page] = last
          return updated
        })
      }
    } catch (err) {
      console.error('Fetch error:', err)
      setError('Failed to load requests. Please try again.')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  const goToPage = (page) => {
    if (page < 1 || page > totalPages || page === currentPage) return
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ── Stats (from current loaded requests) ─────────────────────────────────
  const stats = {
    pending:  requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    declined: requests.filter(r => r.status === 'declined').length,
    deferred: requests.filter(r => r.status === 'deferred').length,
  }

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleStatusChange = async (requestId, newStatus, currentStatus) => {
    if (newStatus === currentStatus) return
    setUpdating(requestId)
    try {
      await updateRequestStatus(
        requestId,
        { status: newStatus },
        {
          action: `Status changed "${currentStatus}" → "${newStatus}"`,
          by:    userProfile?.displayName || 'Staff',
          byUid: currentUser?.uid,
          role:  'staff',
        }
      )
      // Refresh current page
      fetchPage(currentPage)
    } catch (err) {
      console.error('Status update failed:', err)
    } finally {
      setUpdating(null)
    }
  }

  const handleAssign = async (requestId, staffUid, currentAssigned) => {
    if (staffUid === currentAssigned) return
    setUpdating(requestId)
    const member = staffList.find(s => s.id === staffUid)
    try {
      await updateRequestStatus(
        requestId,
        { assignedStaff: staffUid || null },
        {
          action: staffUid
            ? `Assigned to ${member?.displayName || member?.name || 'Staff'}`
            : 'Staff assignment removed',
          by:    userProfile?.displayName || 'Staff',
          byUid: currentUser?.uid,
          role:  'staff',
        }
      )
      fetchPage(currentPage)
    } catch (err) {
      console.error('Assign failed:', err)
    } finally {
      setUpdating(null)
    }
  }

  const getAssignedName = (uid) => {
    if (!uid) return null
    if (uid === currentUser?.uid) return `${userProfile?.displayName || 'You'} (You)`
    const found = staffList.find(s => s.id === uid)
    return found?.displayName || found?.name || found?.email || 'Unknown'
  }

  const openLog = (request) => {
    setSelectedRequest(request)
    setLogModal(true)
  }

  const formatDate = (ts) => ts?.toDate
    ? ts.toDate().toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—'

  // ── Pagination pills ─────────────────────────────────────────────────────
  const pagePills = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
    .reduce((acc, p, i, arr) => {
      if (i > 0 && p - arr[i - 1] > 1) acc.push('...')
      acc.push(p)
      return acc
    }, [])

  if (loading) return <Spinner className="py-20" />

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-800">Staff Dashboard</h2>
        <p className="text-sm text-slate-500">
          Manage coverage requests assigned to you or pending review
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Pending"  count={stats.pending}
          icon={<Clock size={18} className="text-amber-600" />}  color="bg-[#fdf9ec]" />
        <StatCard label="Approved" count={stats.approved}
          icon={<CheckCircle2 size={18} className="text-emerald-600" />} color="bg-emerald-50" />
        <StatCard label="Declined" count={stats.declined}
          icon={<XCircle size={18} className="text-red-500" />}  color="bg-red-50" />
        <StatCard label="Deferred" count={stats.deferred}
          icon={<CalendarClock size={18} className="text-blue-500" />} color="bg-blue-50" />
      </div>

      {/* Status filter tabs */}
      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'approved', 'declined', 'deferred'].map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border capitalize
              ${statusFilter === s
                ? 'bg-[#0e4308] text-white border-[#0e4308]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-[#59ab4a] hover:text-[#0e4308]'
              }`}
          >
            {s === 'all' ? 'All' : s}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}

      {requests.length === 0 && !loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-16 text-center">
          <AlertCircle size={32} className="text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">No requests found.</p>
        </div>
      ) : (
        <>
          {/* ── DESKTOP TABLE ──────────────────────────────────────────── */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden relative">
            {loadingMore && (
              <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10">
                <Spinner size={28} />
              </div>
            )}
            <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
              <ClipboardList size={15} className="text-slate-400" />
              <span className="text-sm font-semibold text-slate-700">
                Requests · {totalCount} total
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    {['#', 'Event', 'Date & Time', 'Venue', 'Requestor', 'Status', 'Update', 'Assign Staff', 'Log', ''].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((r, idx) => {
                    const isLoading    = updating === r.id
                    const assignedName = getAssignedName(r.assignedStaff)
                    return (
                      <tr key={r.id} className={`hover:bg-slate-50 transition-colors
                        ${r.assignedStaff === currentUser?.uid ? 'bg-[#f0f7ef]/20' : ''}`}>
                        <td className="px-4 py-3 text-xs text-slate-400 font-medium">
                          {(currentPage - 1) * PAGE_SIZE + idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800 whitespace-nowrap">{r.title}</p>
                          <p className="text-xs text-slate-400">{r.campus}</p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="text-slate-700">{r.eventDate}</p>
                          <p className="text-xs text-slate-400">{r.timeFrom} – {r.timeTo}</p>
                        </td>
                        <td className="px-4 py-3 max-w-[130px]">
                          <p className="text-slate-600 truncate" title={r.venue}>{r.venue}</p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="text-slate-700">{r.name}</p>
                          <p className="text-xs text-slate-400">{r.office}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {STATUS_ICONS[r.status]}
                            <Badge className={STATUS_COLORS[r.status]}>{r.status}</Badge>
                          </div>
                        </td>
                        {/* Status dropdown */}
                        <td className="px-4 py-3">
                          <div className="relative">
                            <select
                              value={r.status}
                              disabled={isLoading}
                              onChange={e => handleStatusChange(r.id, e.target.value, r.status)}
                              className="appearance-none text-xs border border-slate-300 rounded-lg
                                         pl-2 pr-6 py-1.5 bg-white focus:ring-2 focus:ring-[#59ab4a]
                                         disabled:opacity-50 cursor-pointer"
                            >
                              {Object.values(REQUEST_STATUS).map(s => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <ChevronDown size={12} className="absolute right-2 top-2 text-slate-400 pointer-events-none" />
                          </div>
                        </td>
                        {/* Assign dropdown */}
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <div className="relative">
                              <select
                                value={r.assignedStaff || ''}
                                disabled={isLoading || staffLoading}
                                onChange={e => handleAssign(r.id, e.target.value, r.assignedStaff)}
                                className="appearance-none text-xs border border-slate-300 rounded-lg
                                           pl-2 pr-6 py-1.5 bg-white focus:ring-2 focus:ring-[#59ab4a]
                                           disabled:opacity-50 cursor-pointer max-w-[150px]"
                              >
                                <option value="">— Unassigned —</option>
                                {staffList.map(s => (
                                  <option key={s.id} value={s.id}>
                                    {s.displayName || s.name || s.email}
                                    {s.id === currentUser?.uid ? ' (You)' : ''}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown size={12} className="absolute right-2 top-2 text-slate-400 pointer-events-none" />
                            </div>
                            {assignedName && (
                              <p className="text-xs text-[#0e4308] font-medium pl-1 truncate max-w-[150px]">
                                ✓ {assignedName}
                              </p>
                            )}
                          </div>
                        </td>
                        {/* Log */}
                        <td className="px-4 py-3">
                          <button
                            onClick={() => openLog(r)}
                            className="flex items-center gap-1 text-xs text-slate-500 hover:text-[#0e4308] transition-colors font-medium"
                          >
                            <ActivitySquare size={14} />
                            {r.activityLog?.length || 0}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <Link to={`/requests/${r.id}`} className="text-[#0e4308] hover:underline text-xs font-medium whitespace-nowrap">
                            View →
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── MOBILE CARDS ───────────────────────────────────────────── */}
          <div className="md:hidden space-y-3 relative">
            {loadingMore && (
              <div className="absolute inset-0 bg-slate-50/80 flex items-center justify-center z-10 rounded-2xl">
                <Spinner size={28} />
              </div>
            )}
            {requests.map((r, idx) => {
              const isLoading    = updating === r.id
              const assignedName = getAssignedName(r.assignedStaff)
              return (
                <div key={r.id} className={`bg-white rounded-2xl border border-slate-200 p-4 space-y-3
                  ${r.assignedStaff === currentUser?.uid ? 'border-indigo-200 bg-[#f0f7ef]/20' : ''}`}>

                  {/* Card header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs text-slate-400 font-medium">
                          #{(currentPage - 1) * PAGE_SIZE + idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          {STATUS_ICONS[r.status]}
                          <Badge className={STATUS_COLORS[r.status]}>{r.status}</Badge>
                        </div>
                      </div>
                      <p className="font-bold text-slate-800 text-sm leading-tight">{r.title}</p>
                      {r.campus && <p className="text-xs text-slate-400 mt-0.5">{r.campus}</p>}
                    </div>
                    <Link
                      to={`/requests/${r.id}`}
                      className="shrink-0 text-xs text-[#0e4308] font-semibold hover:underline"
                    >
                      View →
                    </Link>
                  </div>

                  {/* Event info */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <CalendarDays size={13} className="text-slate-400 shrink-0" />
                      <span>{r.eventDate}
                        {r.timeFrom && <span className="text-slate-400"> · {r.timeFrom} – {r.timeTo}</span>}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <MapPin size={13} className="text-slate-400 shrink-0" />
                      <span className="truncate">{r.venue}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <User size={13} className="text-slate-400 shrink-0" />
                      <span>{r.name}
                        {r.office && <span className="text-slate-400"> · {r.office}</span>}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    {/* Status */}
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-slate-500">Update Status</label>
                      <div className="relative">
                        <select
                          value={r.status}
                          disabled={isLoading}
                          onChange={e => handleStatusChange(r.id, e.target.value, r.status)}
                          className="appearance-none w-full text-xs border border-slate-300 rounded-lg
                                     pl-2 pr-6 py-2 bg-white focus:ring-2 focus:ring-[#59ab4a]
                                     disabled:opacity-50"
                        >
                          {Object.values(REQUEST_STATUS).map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                        <ChevronDown size={12} className="absolute right-2 top-2.5 text-slate-400 pointer-events-none" />
                      </div>
                    </div>

                    {/* Assign */}
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-slate-500">Assign Staff</label>
                      <div className="relative">
                        <select
                          value={r.assignedStaff || ''}
                          disabled={isLoading || staffLoading}
                          onChange={e => handleAssign(r.id, e.target.value, r.assignedStaff)}
                          className="appearance-none w-full text-xs border border-slate-300 rounded-lg
                                     pl-2 pr-6 py-2 bg-white focus:ring-2 focus:ring-[#59ab4a]
                                     disabled:opacity-50"
                        >
                          <option value="">Unassigned</option>
                          {staffList.map(s => (
                            <option key={s.id} value={s.id}>
                              {s.displayName || s.name || s.email}
                              {s.id === currentUser?.uid ? ' (You)' : ''}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={12} className="absolute right-2 top-2.5 text-slate-400 pointer-events-none" />
                      </div>
                      {assignedName && (
                        <p className="text-xs text-[#0e4308] font-medium truncate">✓ {assignedName}</p>
                      )}
                    </div>
                  </div>

                  {/* Log button */}
                  <button
                    onClick={() => openLog(r)}
                    className="flex items-center gap-1.5 text-xs text-slate-500
                               hover:text-[#0e4308] transition-colors font-medium"
                  >
                    <ActivitySquare size={14} />
                    {r.activityLog?.length || 0} activity log{r.activityLog?.length !== 1 ? 's' : ''}
                  </button>

                </div>
              )
            })}
          </div>

          {/* ── PAGINATION ──────────────────────────────────────────────── */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500 order-2 sm:order-1">
                Showing{' '}
                <span className="font-semibold text-slate-700">
                  {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, totalCount)}
                </span>
                {' '}of{' '}
                <span className="font-semibold text-slate-700">{totalCount}</span>
                {' '}requests
              </p>
              <div className="flex items-center gap-1 order-1 sm:order-2">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1 || loadingMore}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100
                             disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={15} />
                </button>
                {pagePills.map((p, i) =>
                  p === '...' ? (
                    <span key={`e-${i}`} className="px-2 text-slate-400 text-sm">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => goToPage(p)}
                      disabled={loadingMore}
                      className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors
                        disabled:cursor-not-allowed
                        ${p === currentPage
                          ? 'bg-[#0e4308] text-white'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                    >
                      {p}
                    </button>
                  )
                )}
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages || loadingMore}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100
                             disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Activity Log Modal */}
      <Modal
        open={logModal}
        onClose={() => { setLogModal(false); setSelectedRequest(null) }}
        title={`Activity Log — ${selectedRequest?.title || ''}`}
      >
        {selectedRequest && (
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <Badge className={STATUS_COLORS[selectedRequest.status]}>{selectedRequest.status}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Event Date</span>
                <span className="font-medium text-slate-700">{selectedRequest.eventDate}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Time</span>
                <span className="font-medium text-slate-700">
                  {selectedRequest.timeFrom} – {selectedRequest.timeTo}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Venue</span>
                <span className="font-medium text-slate-700 text-right max-w-[200px] truncate">
                  {selectedRequest.venue}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Requestor</span>
                <span className="font-medium text-slate-700">{selectedRequest.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Assigned To</span>
                <span className="font-medium text-slate-700">
                  {getAssignedName(selectedRequest.assignedStaff) || 'Unassigned'}
                </span>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                Activity Timeline
              </p>
              <ActivityLog logs={selectedRequest.activityLog} />
            </div>
          </div>
        )}
      </Modal>

    </div>
  )
}