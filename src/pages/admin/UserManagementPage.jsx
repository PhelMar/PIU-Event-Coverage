import React, { useState, useEffect } from 'react'
import {
  collection, query, orderBy, limit,
  startAfter, getDocs, getCountFromServer,
  doc, updateDoc, where,
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import { ROLES, ROLE_LABELS } from '../../constants/roles'
import {
  CheckCircle, XCircle, Users, ShieldCheck,
  UserCog, ChevronLeft, ChevronRight,
  Search, ChevronDown,
} from 'lucide-react'

const PAGE_SIZE = 10

// ── Stat card ──────────────────────────────────────────────────────────────
function StatCard({ label, count, icon, color, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-white rounded-2xl border p-4 flex items-center gap-3
        transition-all hover:shadow-sm
        ${active ? 'border-[#59ab4a] ring-2 ring-indigo-100' : 'border-slate-200'}`}
    >
      <div className={`p-2.5 rounded-xl ${color}`}>{icon}</div>
      <div>
        <p className="text-xl font-bold text-slate-800">{count}</p>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
      </div>
    </button>
  )
}

export default function UserManagementPage() {
  const [users, setUsers]             = useState([])
  const [loading, setLoading]         = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount]   = useState(0)
  const [pageSnapshots, setPageSnapshots] = useState([null])
  const [error, setError]             = useState('')
  const [updating, setUpdating]       = useState(null)

  // Filters
  const [roleFilter, setRoleFilter]     = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch]             = useState('')
  const [searchInput, setSearchInput]   = useState('')

  // Stat counts
  const [counts, setCounts] = useState({
    total: 0, active: 0, pending: 0,
    admin: 0, staff: 0, user: 0,
  })

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // ── Build constraints ────────────────────────────────────────────────────
  const buildConstraints = (forCount = false) => {
    const c = [orderBy('createdAt', 'desc')]
    if (roleFilter !== 'all')   c.push(where('role',     '==', roleFilter))
    if (statusFilter === 'active')  c.push(where('isActive', '==', true))
    if (statusFilter === 'pending') c.push(where('isActive', '==', false))
    if (!forCount) c.push(limit(PAGE_SIZE))
    return c
  }

  // ── Fetch all counts for stat cards ──────────────────────────────────────
  const fetchCounts = async () => {
    try {
      const [total, active, pending, admin, staff, user] = await Promise.all([
        getCountFromServer(query(collection(db, 'users'))),
        getCountFromServer(query(collection(db, 'users'), where('isActive', '==', true))),
        getCountFromServer(query(collection(db, 'users'), where('isActive', '==', false))),
        getCountFromServer(query(collection(db, 'users'), where('role', '==', 'admin'))),
        getCountFromServer(query(collection(db, 'users'), where('role', '==', 'staff'))),
        getCountFromServer(query(collection(db, 'users'), where('role', '==', 'user'))),
      ])
      setCounts({
        total:   total.data().count,
        active:  active.data().count,
        pending: pending.data().count,
        admin:   admin.data().count,
        staff:   staff.data().count,
        user:    user.data().count,
      })
    } catch (err) {
      console.error('Counts error:', err)
    }
  }

  useEffect(() => { fetchCounts() }, [])

  // ── Fetch count for current filter ──────────────────────────────────────
  useEffect(() => {
    const run = async () => {
      try {
        const snap = await getCountFromServer(
          query(collection(db, 'users'), ...buildConstraints(true))
        )
        setTotalCount(snap.data().count)
        setCurrentPage(1)
        setPageSnapshots([null])
      } catch (err) {
        console.error('Filter count error:', err)
      }
    }
    run()
  }, [roleFilter, statusFilter])

  // ── Fetch page ───────────────────────────────────────────────────────────
  useEffect(() => {
    fetchPage(currentPage)
  }, [currentPage, roleFilter, statusFilter])

  const fetchPage = async (page) => {
    page === 1 ? setLoading(true) : setLoadingMore(true)
    setError('')
    try {
      const cursor      = pageSnapshots[page - 1]
      const constraints = buildConstraints()
      const q = cursor
        ? query(collection(db, 'users'), ...constraints.slice(0, -1), startAfter(cursor), limit(PAGE_SIZE))
        : query(collection(db, 'users'), ...constraints)

      const snap = await getDocs(q)
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })))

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
      setError('Failed to load users. Please try again.')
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

  // ── Handlers ─────────────────────────────────────────────────────────────
  const setActive = async (uid, value) => {
    setUpdating(uid)
    try {
      await updateDoc(doc(db, 'users', uid), { isActive: value })
      fetchPage(currentPage)
      fetchCounts()
    } catch (err) {
      console.error('Activate error:', err)
    } finally {
      setUpdating(null)
    }
  }

  const setRole = async (uid, role) => {
    setUpdating(uid)
    try {
      await updateDoc(doc(db, 'users', uid), { role })
      fetchPage(currentPage)
      fetchCounts()
    } catch (err) {
      console.error('Role error:', err)
    } finally {
      setUpdating(null)
    }
  }

  // ── Client-side search filter ────────────────────────────────────────────
  const handleSearch = (e) => {
    e.preventDefault()
    setSearch(searchInput.trim().toLowerCase())
  }

  const visibleUsers = search
    ? users.filter(u =>
        (u.displayName || '').toLowerCase().includes(search) ||
        (u.email || '').toLowerCase().includes(search)
      )
    : users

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
      <div>
        <h2 className="text-xl font-bold text-slate-800">User Management</h2>
        <p className="text-sm text-slate-500">Activate accounts, assign roles, and manage access</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="All Users"
          count={counts.total}
          icon={<Users size={16} className="text-slate-600" />}
          color="bg-slate-100"
          active={roleFilter === 'all' && statusFilter === 'all'}
          onClick={() => { setRoleFilter('all'); setStatusFilter('all') }}
        />
        <StatCard
          label="Active"
          count={counts.active}
          icon={<CheckCircle size={16} className="text-emerald-600" />}
          color="bg-emerald-50"
          active={statusFilter === 'active'}
          onClick={() => { setRoleFilter('all'); setStatusFilter('active') }}
        />
        <StatCard
          label="Pending"
          count={counts.pending}
          icon={<XCircle size={16} className="text-[#ddc774]" />}
          color="bg-[#fdf9ec]"
          active={statusFilter === 'pending'}
          onClick={() => { setRoleFilter('all'); setStatusFilter('pending') }}
        />
        <StatCard
          label="Admins"
          count={counts.admin}
          icon={<ShieldCheck size={16} className="text-[#0e4308]" />}
          color="bg-[#f0f7ef]"
          active={roleFilter === 'admin'}
          onClick={() => { setRoleFilter('admin'); setStatusFilter('all') }}
        />
        <StatCard
          label="Staff"
          count={counts.staff}
          icon={<UserCog size={16} className="text-blue-500" />}
          color="bg-blue-50"
          active={roleFilter === 'staff'}
          onClick={() => { setRoleFilter('staff'); setStatusFilter('all') }}
        />
        <StatCard
          label="Requestors"
          count={counts.user}
          icon={<Users size={16} className="text-violet-500" />}
          color="bg-violet-50"
          active={roleFilter === 'user'}
          onClick={() => { setRoleFilter('user'); setStatusFilter('all') }}
        />
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={searchInput}
            onChange={e => {
              setSearchInput(e.target.value)
              if (e.target.value === '') setSearch('')
            }}
            className="w-full pl-8 pr-3 py-2 text-sm border border-slate-300 rounded-lg
                       bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <Button type="submit" variant="secondary">Search</Button>
        {search && (
          <Button
            variant="ghost"
            onClick={() => { setSearch(''); setSearchInput('') }}
          >
            Clear
          </Button>
        )}
      </form>

      {/* Error */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}

      {visibleUsers.length === 0 && !loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-16 text-center">
          <Users size={32} className="text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">No users found.</p>
          {(roleFilter !== 'all' || statusFilter !== 'all' || search) && (
            <button
              onClick={() => {
                setRoleFilter('all')
                setStatusFilter('all')
                setSearch('')
                setSearchInput('')
              }}
              className="mt-2 text-xs text-[#0e4308] hover:underline"
            >
              Clear filters
            </button>
          )}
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
              <Users size={15} className="text-slate-400" />
              <span className="text-sm font-semibold text-slate-700">
                {search ? `${visibleUsers.length} result${visibleUsers.length !== 1 ? 's' : ''} for "${search}"` : `${totalCount} user${totalCount !== 1 ? 's' : ''}`}
              </span>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['#', 'Name', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleUsers.map((u, idx) => {
                  const isUpdating = updating === u.id
                  return (
                    <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-xs text-slate-400 font-medium">
                        {(currentPage - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      {/* Name + avatar */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#dceeda] flex items-center justify-center text-indigo-700 text-sm font-bold shrink-0">
                            {(u.displayName || u.email || '?')[0].toUpperCase()}
                          </div>
                          <span className="font-medium text-slate-800 whitespace-nowrap">
                            {u.displayName || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      {/* Role dropdown */}
                      <td className="px-4 py-3">
                        <div className="relative">
                          <select
                            value={u.role}
                            disabled={isUpdating}
                            onChange={e => setRole(u.id, e.target.value)}
                            className="appearance-none text-xs border border-slate-300 rounded-lg
                                       pl-2 pr-6 py-1.5 bg-white focus:ring-2 focus:ring-indigo-500
                                       disabled:opacity-50 cursor-pointer"
                          >
                            {Object.entries(ROLES).map(([, value]) => (
                              <option key={value} value={value}>{ROLE_LABELS[value]}</option>
                            ))}
                          </select>
                          <ChevronDown size={12} className="absolute right-2 top-2 text-slate-400 pointer-events-none" />
                        </div>
                      </td>
                      {/* Status badge */}
                      <td className="px-4 py-3">
                        <Badge className={u.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'}>
                          {u.isActive ? 'Active' : 'Pending'}
                        </Badge>
                      </td>
                      {/* Joined date */}
                      <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">
                        {formatDate(u.createdAt)}
                      </td>
                      {/* Actions */}
                      <td className="px-4 py-3">
                        {u.isActive ? (
                          <Button
                            variant="danger"
                            className="text-xs py-1 px-2.5"
                            loading={isUpdating}
                            onClick={() => setActive(u.id, false)}
                          >
                            <XCircle size={13} /> Deactivate
                          </Button>
                        ) : (
                          <Button
                            className="text-xs py-1 px-2.5"
                            loading={isUpdating}
                            onClick={() => setActive(u.id, true)}
                          >
                            <CheckCircle size={13} /> Activate
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* ── MOBILE CARDS ───────────────────────────────────────────── */}
          <div className="md:hidden space-y-3 relative">
            {loadingMore && (
              <div className="absolute inset-0 bg-slate-50/80 flex items-center justify-center z-10 rounded-2xl">
                <Spinner size={28} />
              </div>
            )}
            {visibleUsers.map((u, idx) => {
              const isUpdating = updating === u.id
              return (
                <div
                  key={u.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  {/* Card header */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#dceeda] flex items-center justify-center text-indigo-700 text-base font-bold shrink-0">
                      {(u.displayName || u.email || '?')[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-slate-800 text-sm">
                          {u.displayName || '—'}
                        </p>
                        <Badge className={u.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'}>
                          {u.isActive ? 'Active' : 'Pending'}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{u.email}</p>
                    </div>
                    <span className="text-xs text-slate-400 font-medium shrink-0">
                      #{(currentPage - 1) * PAGE_SIZE + idx + 1}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <p className="text-xs text-slate-400">
                      Joined {formatDate(u.createdAt)}
                    </p>
                  </div>

                  {/* Role + Actions */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-slate-500">Role</label>
                      <div className="relative">
                        <select
                          value={u.role}
                          disabled={isUpdating}
                          onChange={e => setRole(u.id, e.target.value)}
                          className="appearance-none w-full text-xs border border-slate-300
                                     rounded-lg pl-2 pr-6 py-2 bg-white focus:ring-2
                                     focus:ring-indigo-500 disabled:opacity-50"
                        >
                          {Object.entries(ROLES).map(([, value]) => (
                            <option key={value} value={value}>{ROLE_LABELS[value]}</option>
                          ))}
                        </select>
                        <ChevronDown size={12} className="absolute right-2 top-2.5 text-slate-400 pointer-events-none" />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-slate-500">Action</label>
                      {u.isActive ? (
                        <Button
                          variant="danger"
                          className="text-xs py-2 w-full justify-center"
                          loading={isUpdating}
                          onClick={() => setActive(u.id, false)}
                        >
                          <XCircle size={13} /> Deactivate
                        </Button>
                      ) : (
                        <Button
                          className="text-xs py-2 w-full justify-center"
                          loading={isUpdating}
                          onClick={() => setActive(u.id, true)}
                        >
                          <CheckCircle size={13} /> Activate
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* ── PAGINATION ──────────────────────────────────────────────── */}
          {totalPages > 1 && !search && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500 order-2 sm:order-1">
                Showing{' '}
                <span className="font-semibold text-slate-700">
                  {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, totalCount)}
                </span>
                {' '}of{' '}
                <span className="font-semibold text-slate-700">{totalCount}</span>
                {' '}users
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
    </div>
  )
}