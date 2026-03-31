import React from 'react'

export default function Input({
  label, error, className = '', ...props
}) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium text-slate-700">{label}</label>
      )}
      <input
        {...props}
        className={`
          w-full px-3 py-2 text-sm rounded-lg border
          bg-white text-slate-900 placeholder-slate-400
          border-slate-300 focus:outline-none focus:ring-2
          focus:ring-[#59ab4a] focus:border-[#59ab4a]
          disabled:bg-slate-50 disabled:text-slate-400
          transition-colors
          ${error ? 'border-red-400 focus:ring-red-400' : ''}
          ${className}
        `}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}