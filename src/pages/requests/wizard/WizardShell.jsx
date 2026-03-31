import React from 'react'
import { CheckCircle } from 'lucide-react'

const STEPS = ['Requestor Info', 'Event Details', 'Coverage Type', 'Requirements']

export default function WizardShell({ step, children }) {
  const progress = ((step) / STEPS.length) * 100

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress header */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          {STEPS.map((label, idx) => {
            const num      = idx + 1
            const isActive = num === step
            const isDone   = num < step
            return (
              <React.Fragment key={label}>
                <div className="flex flex-col items-center gap-1 flex-1">
                  <div className={`
                    w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold
                    transition-colors
                    ${isDone   ? 'bg-[#0e4308] text-white'
                    : isActive ? 'bg-[#dceeda] text-indigo-700 ring-2 ring-indigo-600'
                               : 'bg-slate-100 text-slate-400'}
                  `}>
                    {isDone ? <CheckCircle size={16} /> : num}
                  </div>
                  <span className={`text-xs font-medium hidden sm:block
                    ${isActive ? 'text-indigo-700' : isDone ? 'text-[#59ab4a]' : 'text-slate-400'}`}>
                    {label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`h-0.5 flex-1 mx-1 rounded transition-colors
                    ${idx < step - 1 ? 'bg-[#0e4308]' : 'bg-slate-200'}`}
                  />
                )}
              </React.Fragment>
            )
          })}
        </div>
        <div className="w-full bg-slate-200 rounded-full h-1.5">
          <div
            className="bg-[#0e4308] h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Step content */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        {children}
      </div>
    </div>
  )
}