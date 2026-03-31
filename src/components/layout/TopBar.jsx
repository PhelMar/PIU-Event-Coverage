import React from 'react'
import { useAuth } from '../../hooks/useAuth'
import { Bell, Menu } from 'lucide-react'

export default function TopBar({ title, onMenuClick }) {
  const { userProfile } = useAuth()

  return (
    <header className="h-16 flex items-center justify-between px-4 sm:px-6 bg-white border-b border-slate-200 shrink-0">
      <div className="flex items-center gap-3">
        {/* Hamburger — mobile only */}
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-500"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <h1 className="text-base sm:text-lg font-semibold text-slate-800 truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button className="p-2 rounded-lg hover:bg-slate-100 transition-colors relative">
          <Bell size={18} className="text-slate-500" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[#0e4308] flex items-center justify-center text-white text-sm font-bold shrink-0">
            {userProfile?.displayName?.[0]?.toUpperCase() || 'U'}
          </div>
          <span className="hidden sm:block text-sm font-medium text-slate-700 max-w-[120px] truncate">
            {userProfile?.displayName || 'User'}
          </span>
        </div>
      </div>
    </header>
  )
}