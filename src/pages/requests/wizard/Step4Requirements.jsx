import React, { useState } from 'react'
import Input from '../../../components/ui/Input'
import Button from '../../../components/ui/Button'
import { sanitizeText } from '../../../lib/sanitize'
import { SDG_GOALS } from '../../../constants/coverageTypes'
import { X } from 'lucide-react'

export default function Step4Requirements({ data, setData, onBack, onSubmit, submitting }) {
  const [errors, setErrors]   = useState({})
  const [sdgInput, setSdgInput] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)

  // ── SDG Tag logic ─────────────────────────────────────────────────────────
  const selectedSdgs = data.sdgAlignment || []

  const filteredSuggestions = SDG_GOALS.filter(g =>
    g.toLowerCase().includes(sdgInput.toLowerCase()) &&
    !selectedSdgs.includes(g)
  )

  const addSdg = (goal) => {
    setData(d => ({ ...d, sdgAlignment: [...(d.sdgAlignment || []), goal] }))
    setSdgInput('')
    setShowSuggestions(false)
  }

  const removeSdg = (goal) => {
    setData(d => ({ ...d, sdgAlignment: (d.sdgAlignment || []).filter(g => g !== goal) }))
  }

  // ── Posting deadline: must be AFTER the event date + time ─────────────────
  // We get eventDate + timeTo from parent data (set in Step 2)
  // Posting deadline date must be >= eventDate
  // If same date as event, posting time isn't tracked here so we just allow same day
  const minPostingDate = data.eventDate || ''

  // ── Generic handle ────────────────────────────────────────────────────────
  const handle = (e) => {
    const { name, value } = e.target
    setData(d => ({ ...d, [name]: sanitizeText(value) }))
  }

  const validate = () => {
    const e = {}
    if (!data.postingDeadline) {
      e.postingDeadline = 'Posting deadline is required.'
    } else if (minPostingDate && data.postingDeadline < minPostingDate) {
      e.postingDeadline = 'Posting deadline cannot be before the event date.'
    }
    if (!selectedSdgs.length) {
      e.sdgAlignment = 'Please select at least one SDG alignment.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (validate()) onSubmit()
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-800 mb-1">Requirements</h2>
      <p className="text-sm text-slate-500 mb-6">Final details for the coverage request.</p>

      <div className="space-y-5">

        {/* Hashtags */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Hashtags</label>
          <p className="text-xs text-slate-400 -mt-0.5 mb-1">
            Separate with commas. e.g. #PIUEvent, #LeadershipSummit
          </p>
          <input
            type="text"
            name="hashtags"
            placeholder="#PIUEvent, #LeadershipSummit"
            value={data.hashtags || ''}
            onChange={handle}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white
                       focus:outline-none focus:ring-2 focus:ring-[#59ab4a]"
          />
        </div>

        {/* SDG Alignment — typeable multi-select with tags */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">SDG Alignment</label>
          <p className="text-xs text-slate-400 -mt-0.5 mb-1">
            Type to search and select one or more SDGs.
          </p>

          {/* Selected tags */}
          {selectedSdgs.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {selectedSdgs.map(g => (
                <span
                  key={g}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#dceeda]
                             text-indigo-700 text-xs font-medium rounded-full"
                >
                  {g}
                  <button
                    type="button"
                    onClick={() => removeSdg(g)}
                    className="hover:text-indigo-900 transition-colors"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Search input */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search SDG…"
              value={sdgInput}
              onChange={e => { setSdgInput(e.target.value); setShowSuggestions(true) }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-white
                         focus:outline-none focus:ring-2 focus:ring-[#59ab4a]
                         ${errors.sdgAlignment ? 'border-red-400' : 'border-slate-300'}`}
            />

            {/* Dropdown suggestions */}
            {showSuggestions && filteredSuggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200
                              rounded-xl shadow-lg max-h-48 overflow-y-auto">
                {filteredSuggestions.map(g => (
                  <button
                    key={g}
                    type="button"
                    onMouseDown={() => addSdg(g)}
                    className="w-full text-left px-4 py-2.5 text-sm text-slate-700
                               hover:bg-[#f0f7ef] hover:text-indigo-700 transition-colors"
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
          </div>
          {errors.sdgAlignment && (
            <p className="text-xs text-red-500">{errors.sdgAlignment}</p>
          )}
        </div>

        {/* Posting Deadline — min is event date, so must be same day or after */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Posting Deadline</label>
          <p className="text-xs text-slate-400 -mt-0.5 mb-1">
            Must be on or after the event date
            {minPostingDate ? ` (${minPostingDate})` : ''}.
          </p>
          <input
            type="date"
            name="postingDeadline"
            value={data.postingDeadline || ''}
            min={minPostingDate}
            onChange={handle}
            className={`w-full sm:w-56 px-3 py-2 text-sm rounded-lg border bg-white
                        focus:outline-none focus:ring-2 focus:ring-[#59ab4a]
                        ${errors.postingDeadline ? 'border-red-400' : 'border-slate-300'}`}
          />
          {errors.postingDeadline && (
            <p className="text-xs text-red-500">{errors.postingDeadline}</p>
          )}
        </div>

        {/* Program Flow */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Program Flow Available?</label>
          <div className="flex gap-6 mt-1">
            {['Yes', 'No'].map(opt => (
              <label key={opt} className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="radio"
                  name="programFlow"
                  value={opt}
                  checked={data.programFlow === opt}
                  onChange={handle}
                  className="accent-indigo-600 w-4 h-4"
                />
                <span className="text-sm text-slate-700">{opt}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Google Drive Link */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">
            Google Drive Link <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <p className="text-xs text-slate-400 -mt-0.5 mb-1">
            Link to program flow, reference files, or supporting documents.
          </p>
          <input
            type="url"
            name="driveLink"
            placeholder="https://drive.google.com/…"
            value={data.driveLink || ''}
            onChange={handle}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white
                       focus:outline-none focus:ring-2 focus:ring-[#59ab4a]"
          />
        </div>

      </div>

      <div className="flex justify-between mt-6">
        <Button variant="secondary" onClick={onBack}>← Back</Button>
        <Button onClick={handleSubmit} loading={submitting}>
          Submit Request
        </Button>
      </div>
    </div>
  )
}