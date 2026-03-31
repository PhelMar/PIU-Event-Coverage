import React from 'react'
import Button from '../../../components/ui/Button'
import { COVERAGE_TYPES } from '../../../constants/coverageTypes'

export default function Step3CoverageType({ data, setData, onNext, onBack }) {
  const [error, setError] = React.useState('')

  const toggle = (id) => {
    setData(d => {
      const current = d.coverageTypes || []
      return {
        ...d,
        coverageTypes: current.includes(id)
          ? current.filter(x => x !== id)
          : [...current, id],
      }
    })
  }

  const handleNext = () => {
    if (!data.coverageTypes?.length) {
      setError('Please select at least one coverage type.')
      return
    }
    setError('')
    onNext()
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-800 mb-1">Coverage Type</h2>
      <p className="text-sm text-slate-500 mb-6">Select all types of coverage needed for this event.</p>

      <div className="grid grid-cols-2 gap-3">
        {COVERAGE_TYPES.map(({ id, label }) => {
          const selected = data.coverageTypes?.includes(id)
          return (
            <label
              key={id}
              className={`
                flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer
                transition-all select-none
                ${selected
                  ? 'border-[#0e4308] bg-[#f0f7ef] text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}
              `}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={!!selected}
                onChange={() => toggle(id)}
              />
              <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0
                ${selected ? 'border-[#0e4308] bg-[#0e4308]' : 'border-slate-300'}`}>
                {selected && (
                  <svg viewBox="0 0 12 12" fill="none" className="w-3 h-3">
                    <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <span className="text-sm font-medium">{label}</span>
            </label>
          )
        })}
      </div>

      {error && <p className="text-sm text-red-500 mt-3">{error}</p>}

      <div className="flex justify-between mt-6">
        <Button variant="secondary" onClick={onBack}>← Back</Button>
        <Button onClick={handleNext}>Next →</Button>
      </div>
    </div>
  )
}