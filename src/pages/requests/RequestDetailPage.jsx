import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
import Spinner from '../../components/ui/Spinner'
import Badge from '../../components/ui/Badge'
import { STATUS_COLORS } from '../../constants/roles'
import { COVERAGE_TYPES } from '../../constants/coverageTypes'

export default function RequestDetailPage() {
  const { id } = useParams()
  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDoc(doc(db, 'requests', id)).then(snap => {
      if (snap.exists()) setRequest({ id: snap.id, ...snap.data() })
      setLoading(false)
    })
  }, [id])

  if (loading) return <Spinner size={40} className="mt-20" />
  if (!request) return <p className="text-center text-slate-500 mt-20">Request not found.</p>

  const coverageLabels = (request.coverageTypes || [])
    .map(id => COVERAGE_TYPES.find(c => c.id === id)?.label || id)

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{request.title}</h2>
          <p className="text-sm text-slate-500 mt-1">{request.office} · {request.campus}</p>
        </div>
        <Badge className={STATUS_COLORS[request.status]}>
          {request.status}
        </Badge>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
        {[
          ['Requestor', request.name],
          ['Position',  request.position],
          ['Email',     request.email],
          ['Date',      request.eventDate],
          ['Time',      `${request.timeFrom} – ${request.timeTo}`],
          ['Venue',     request.venue],
          ['Participants', request.participants],
          ['SDG',       request.sdgAlignment || '—'],
          ['Hashtags',  request.hashtags || '—'],
          ['Drive Link',request.driveLink || '—'],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="font-medium text-slate-500">{label}</dt>
            <dd className="text-slate-800 break-all">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6">
        <p className="text-sm font-medium text-slate-500 mb-2">Coverage Types</p>
        <div className="flex flex-wrap gap-2">
          {coverageLabels.map(l => (
            <span key={l} className="px-3 py-1 bg-[#f0f7ef] text-indigo-700 rounded-full text-xs font-medium">
              {l}
            </span>
          ))}
        </div>
      </div>

      {request.description && (
        <div className="mt-6">
          <p className="text-sm font-medium text-slate-500 mb-1">Description</p>
          <p className="text-sm text-slate-700">{request.description}</p>
        </div>
      )}
    </div>
  )
}