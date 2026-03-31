import React, { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { getAuth, sendEmailVerification } from 'firebase/auth'
import Button from '../../components/ui/Button'
import { Camera, Mail, RefreshCw, CheckCircle2, ArrowLeft } from 'lucide-react'

export default function VerifyEmailPage() {
  const location = useLocation()
  const navigate  = useNavigate()
  const email     = location.state?.email || ''

  const [resending, setResending]   = useState(false)
  const [resent, setResent]         = useState(false)
  const [resentError, setResentError] = useState('')

  const handleResend = async () => {
  setResending(true)
  setResent(false)
  setResentError('')
  try {
    const auth        = getAuth()
    const currentUser = auth.currentUser

    if (currentUser && !currentUser.emailVerified) {
      await sendEmailVerification(currentUser, {
        url:             `${window.location.origin}/login?verified=true`,
        handleCodeInApp: false,
      })
      setResent(true)
    } else {
      // User is not signed in — tell them to log in again to resend
      setResentError('Please go back to Sign In and log in again to resend the verification email.')
    }
  } catch (err) {
    console.error('Resend error:', err)
    if (err.code === 'auth/too-many-requests') {
      setResentError('Too many requests. Please wait a few minutes before trying again.')
    } else {
      setResentError('Failed to resend. Please go back and try signing in again.')
    }
  } finally {
    setResending(false)
  }
}

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#03052b] to-[#0e4308] flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-[#0e4308] rounded-2xl mb-4 shadow-lg shadow-indigo-900/40">
            <Camera size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            PIU Event Coverage
          </h1>
          <p className="text-slate-400 text-sm mt-1">Email Verification Required</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">

          {/* Email icon */}
          <div className="flex justify-center mb-5">
            <div className="p-5 bg-[#f0f7ef] rounded-full">
              <Mail size={36} className="text-[#0e4308]" />
            </div>
          </div>

          <h2 className="text-xl font-bold text-slate-800 mb-2">
            Verify your email address
          </h2>
          <p className="text-slate-500 text-sm mb-1">
            We sent a verification link to:
          </p>
          <p className="font-semibold text-[#0e4308] text-sm mb-5 break-all">
            {email || 'your email address'}
          </p>

          {/* Steps */}
          <div className="bg-slate-50 rounded-xl p-4 text-left space-y-3 mb-6">
            {[
              'Open your email inbox',
              'Click the verification link we sent you',
              'Come back here and sign in',
              'Wait for admin approval to access the system',
            ].map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#0e4308] text-white text-xs
                                flex items-center justify-center shrink-0 mt-0.5 font-bold">
                  {i + 1}
                </div>
                <p className="text-sm text-slate-600">{step}</p>
              </div>
            ))}
          </div>

          {/* Resent success */}
          {resent && (
            <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200
                            rounded-xl mb-4 text-sm text-emerald-700">
              <CheckCircle2 size={16} className="shrink-0" />
              Verification email resent! Please check your inbox.
            </div>
          )}

          {resentError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl mb-4 text-sm text-red-600">
              {resentError}
            </div>
          )}

          <div className="space-y-3">
            {/* Back to login */}
            <Link to="/login">
              <Button className="w-full">
                <ArrowLeft size={16} />
                Back to Sign In
              </Button>
            </Link>

            {/* Resend */}
            <Button
              variant="secondary"
              className="w-full"
              loading={resending}
              onClick={handleResend}
            >
              <RefreshCw size={15} />
              Didn't receive it? Resend
            </Button>
          </div>

          <p className="text-xs text-slate-400 mt-5">
            Check your spam/junk folder if you don't see it in your inbox.
          </p>
        </div>

        <p className="text-center text-xs text-slate-500 mt-5">
          Davao de Oro State College · Media Coverage System
        </p>
      </div>
    </div>
  )
}