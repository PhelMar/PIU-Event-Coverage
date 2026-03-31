import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  collection, query, where, orderBy,
  limit, startAfter, getDocs, getCountFromServer,
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuth } from '../../hooks/useAuth'
import Spinner from '../../components/ui/Spinner'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import { STATUS_COLORS } from '../../constants/roles'
import {
  PlusCircle, ChevronLeft, ChevronRight,
  ClipboardList, CalendarDays, MapPin, Clock,
} from 'lucide-react'

const PAGE_SIZE = 8

export default function UserDashboard() {
  const { currentUser, userProfile } = useAuth()

  const [requests, setRequests]       = useState([])
  const [loading, setLoading]         = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount]   = useState(0)
  const [pageSnapshots, setPageSnapshots] = useState([null])
  const [error, setError]             = useState('')

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // ── Fetch total count ────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser) return
    async function fetchCount() {
      try {
        const snap = await getCountFromServer(
          query(collection(db, 'requests'), where('requestorId', '==', currentUser.uid))
        )
        setTotalCount(snap.data().count)
      } catch (err) {
        console.error('Count fetch failed:', err)
      }
    }
    fetchCount()
  }, [currentUser])

  // ── Fetch page ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser) return
    fetchPage(currentPage)
  }, [currentPage, currentUser])

  const fetchPage = async (page) => {
    page === 1 ? setLoading(true) : setLoadingMore(true)
    setError('')
    try {
      const cursor = pageSnapshots[page - 1]
      const base   = [
        collection(db, 'requests'),
        where('requestorId', '==', currentUser.uid),
        orderBy('createdAt', 'desc'),
        limit(PAGE_SIZE),
      ]
      const q = cursor
        ? query(...base.slice(0, -1), startAfter(cursor), limit(PAGE_SIZE))
        : query(...base)

      const snap = await getDocs(q)
      setRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })))

      if (snap.docs.length > 0) {
        const last = snap.docs[snap.docs.length - 1]
        setPageSnapshots(prev => {
          const updated = [...prev]
          updated[page] = last
          return updated
        })
      }
    } catch (err) {
      console.error('Fetch failed:', err)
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

  // ── Pagination pills ─────────────────────────────────────────────────────
  const pagePills = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
    .reduce((acc, p, i, arr) => {
      if (i > 0 && p - arr[i - 1] > 1) acc.push('...')
      acc.push(p)
      return acc
    }, [])

  const formatDate = (ts) => ts?.toDate
    ? ts.toDate().toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—'

  if (loading) return <Spinner className="py-20" />

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Welcome, {userProfile?.displayName}
          </h2>
          <p className="text-sm text-slate-500">
            Your submitted coverage requests
            {totalCount > 0 && (
              <span className="ml-1 text-slate-400">· {totalCount} total</span>
            )}
          </p>
        </div>
        <Link to="/requests/new">
          <Button className="w-full sm:w-auto">
            <PlusCircle size={16} />
            New Request
          </Button>
        </Link>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Empty state */}
      {requests.length === 0 && currentPage === 1 && !loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="p-4 bg-slate-50 rounded-2xl inline-flex mb-4">
            <ClipboardList size={28} className="text-slate-300" />
          </div>
          <p className="text-slate-500 font-medium">No requests yet</p>
          <p className="text-slate-400 text-sm mt-1">
            Submit your first coverage request to get started.
          </p>
          <Link to="/requests/new">
            <Button className="mt-4">
              <PlusCircle size={15} />
              New Request
            </Button>
          </Link>
        </div>
      ) : (
        <>
          {/* ── DESKTOP TABLE (hidden on mobile) ───────────────────────── */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden relative">
            {loadingMore && (
              <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10">
                <Spinner size={28} />
              </div>
            )}
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['#', 'Event Title', 'Date', 'Venue', 'Status', 'Submitted', ''].map(h => (
                    <th
                      key={h}
                      className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 text-xs font-medium">
                      {(currentPage - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{r.title}</p>
                      <p className="text-xs text-slate-400">{r.campus}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      <p>{r.eventDate}</p>
                      <p className="text-xs text-slate-400">{r.timeFrom} – {r.timeTo}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[160px]">
                      <p className="truncate" title={r.venue}>{r.venue}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={STATUS_COLORS[r.status]}>{r.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">
                      {formatDate(r.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/requests/${r.id}`}
                        className="text-[#0e4308] hover:underline text-xs font-medium whitespace-nowrap"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── MOBILE CARDS (hidden on desktop) ───────────────────────── */}
          <div className="md:hidden space-y-3 relative">
            {loadingMore && (
              <div className="absolute inset-0 bg-slate-50/80 flex items-center justify-center z-10 rounded-2xl">
                <Spinner size={28} />
              </div>
            )}
            {requests.map((r, idx) => (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
              >
                {/* Card header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs text-slate-400 font-medium">
                        #{(currentPage - 1) * PAGE_SIZE + idx + 1}
                      </span>
                      <Badge className={STATUS_COLORS[r.status]}>{r.status}</Badge>
                    </div>
                    <p className="font-bold text-slate-800 text-sm leading-tight">
                      {r.title}
                    </p>
                    {r.campus && (
                      <p className="text-xs text-slate-400 mt-0.5">{r.campus}</p>
                    )}
                  </div>
                  <Link
                    to={`/requests/${r.id}`}
                    className="shrink-0 text-xs text-[#0e4308] font-semibold
                               hover:underline whitespace-nowrap"
                  >
                    View →
                  </Link>
                </div>

                {/* Card details */}
                <div className="grid grid-cols-1 gap-1.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <CalendarDays size={13} className="text-slate-400 shrink-0" />
                    <span>
                      {r.eventDate}
                      {r.timeFrom && (
                        <span className="text-slate-400 ml-1">
                          · {r.timeFrom} – {r.timeTo}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <MapPin size={13} className="text-slate-400 shrink-0" />
                    <span className="truncate">{r.venue}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Clock size={13} className="shrink-0" />
                    <span>Submitted {formatDate(r.createdAt)}</span>
                  </div>
                </div>
              </div>
            ))}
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
                      className={`
                        w-8 h-8 rounded-lg text-xs font-semibold transition-colors
                        disabled:cursor-not-allowed
                        ${p === currentPage
                          ? 'bg-[#0e4308] text-white'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-100'}
                      `}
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
    </div>
  )
}