import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, CalendarDays, PlusCircle,
  Users, LogOut, Camera, ClipboardList, X,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

const navItem = (to, Icon, label) => ({ to, Icon, label })

const navByRole = {
  admin: [
    navItem('/dashboard',    LayoutDashboard, 'Dashboard'),
    navItem('/calendar',     CalendarDays,    'Calendar'),
    navItem('/admin/users',  Users,           'Users'),
  ],
  staff: [
    navItem('/dashboard',    LayoutDashboard, 'Dashboard'),
    navItem('/calendar',     CalendarDays,    'Calendar'),
    navItem('/requests',     ClipboardList,   'Requests'),
  ],
  user: [
    navItem('/dashboard',    LayoutDashboard, 'My Requests'),
    navItem('/requests/new', PlusCircle,      'New Request'),
    navItem('/calendar',     CalendarDays,    'Calendar'),
  ],
}

export default function Sidebar({ open, onClose }) {
  const { userProfile, logout } = useAuth()
  const role  = userProfile?.role || 'user'
  const items = navByRole[role] || []

  return (
    <>
      {/* Mobile overlay backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside className={`
        fixed top-0 left-0 z-30 h-full w-64 bg-[#03052b] text-slate-100
        flex flex-col transition-transform duration-300 ease-in-out
        lg:static lg:translate-x-0 lg:z-auto
        ${open ? 'translate-x-0' : '-translate-x-full'}
      `}>

        {/* Logo + close button */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#1a3a15]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#0e4308] rounded-xl shrink-0">
              <Camera size={18} />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">PIU Coverage</p>
              <p className="text-xs text-slate-400 capitalize">{role}</p>
            </div>
          </div>
          {/* Close button — mobile only */}
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg hover:bg-[#1a3a15] transition-colors text-slate-400 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {items.map(({ to, Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                ${isActive
                  ? 'bg-[#0e4308] text-white'
                  : 'text-slate-400 hover:bg-[#1a3a15] hover:text-white'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User info + logout */}
        <div className="px-4 py-4 border-t border-[#1a3a15]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-[#0e4308] flex items-center justify-center text-white text-sm font-bold shrink-0">
              {userProfile?.displayName?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-slate-300 truncate">
                {userProfile?.displayName || 'User'}
              </p>
              <p className="text-xs text-slate-500 truncate">{userProfile?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400
                       hover:text-white hover:bg-[#1a3a15] rounded-lg transition-colors"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}