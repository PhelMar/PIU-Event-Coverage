import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { sendPasswordResetEmail } from 'firebase/auth'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { auth, db } from '../../firebase/config'
import Button from '../../components/ui/Button'
import Input  from '../../components/ui/Input'
import { Camera, AlertCircle, CheckCircle2, ArrowLeft, KeyRound } from 'lucide-react'

const ALLOWED_DOMAIN = 'ddosc.edu.ph'

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)
  const [error, setError]     = useState('')

  const validate = () => {
    if (!email.trim()) {
      setError('Email address is required.')
      return false
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.')
      return false
    }
    const domain = email.split('@')[1]?.toLowerCase().trim()
    if (domain !== ALLOWED_DOMAIN) {
      setError(`Only @${ALLOWED_DOMAIN} email addresses are allowed.`)
      return false
    }
    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!validate()) return

    setLoading(true)
    try {
      // Step 1 — Check if email exists in Firestore
      // This prevents revealing which emails are registered
      // We still send the reset regardless — Firebase handles it securely
      await sendPasswordResetEmail(auth, email.trim().toLowerCase(), {
        url:             `${window.location.origin}/login`,
        handleCodeInApp: false,
      })

      // Show success regardless of whether email exists
      // This prevents user enumeration attacks
      setSent(true)

    } catch (err) {
      console.error('Password reset error:', err)
      const code = err.code || ''
      if (code === 'auth/user-not-found') {
        // Don't reveal if email exists — show success anyway
        // This prevents attackers from knowing which emails are registered
        setSent(true)
      } else if (code === 'auth/too-many-requests') {
        setError('Too many requests. Please wait a few minutes before trying again.')
      } else if (code === 'auth/network-request-failed') {
        setError('Network error. Please check your connection and try again.')
      } else if (code === 'auth/invalid-email') {
        setError('Invalid email address format.')
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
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
          <p className="text-slate-400 text-sm mt-1">
            Reset your password
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">

          {!sent ? (
            <>
              {/* Icon */}
              <div className="flex justify-center mb-5">
                <div className="p-4 bg-[#f0f7ef] rounded-full">
                  <KeyRound size={28} className="text-[#0e4308]" />
                </div>
              </div>

              <h2 className="text-lg font-bold text-slate-800 text-center mb-1">
                Forgot your password?
              </h2>
              <p className="text-sm text-slate-500 text-center mb-6">
                Enter your email address and we'll send you a link to reset your password.
              </p>

              {/* Error */}
              {error && (
                <div className="mb-5 flex items-start gap-2.5 p-3.5 bg-red-50
                                border border-red-200 rounded-xl">
                  <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Email Address"
                  type="email"
                  name="email"
                  placeholder={`you@${ALLOWED_DOMAIN}`}
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value)
                    if (error) setError('')
                  }}
                  required
                  autoComplete="email"
                  autoFocus
                />
                <p className="text-xs text-slate-400 -mt-2">
                  Only{' '}
                  <span className="font-semibold text-[#0e4308]">
                    @{ALLOWED_DOMAIN}
                  </span>{' '}
                  email addresses are allowed.
                </p>

                <Button
                  type="submit"
                  loading={loading}
                  className="w-full"
                >
                  {loading ? 'Sending reset link…' : 'Send Reset Link'}
                </Button>
              </form>

              <div className="mt-5 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm text-slate-500
                             hover:text-[#0e4308] transition-colors font-medium"
                >
                  <ArrowLeft size={15} />
                  Back to Sign In
                </Link>
              </div>
            </>
          ) : (
            <>
              {/* Success state */}
              <div className="flex justify-center mb-5">
                <div className="p-4 bg-emerald-50 rounded-full">
                  <CheckCircle2 size={28} className="text-emerald-500" />
                </div>
              </div>

              <h2 className="text-lg font-bold text-slate-800 text-center mb-2">
                Check your inbox
              </h2>
              <p className="text-sm text-slate-500 text-center mb-1">
                If an account exists for:
              </p>
              <p className="text-sm font-semibold text-[#0e4308] text-center mb-5 break-all">
                {email}
              </p>

              {/* Steps */}
              <div className="bg-slate-50 rounded-xl p-4 space-y-3 mb-6">
                {[
                  'Open your email inbox',
                  'Click the password reset link we sent',
                  'Choose a new strong password',
                  'Sign in with your new password',
                ].map((step, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#0e4308] text-white
                                    text-xs flex items-center justify-center
                                    shrink-0 mt-0.5 font-bold">
                      {i + 1}
                    </div>
                    <p className="text-sm text-slate-600">{step}</p>
                  </div>
                ))}
              </div>

              <Link to="/login">
                <Button className="w-full">
                  <ArrowLeft size={15} />
                  Back to Sign In
                </Button>
              </Link>

              {/* Resend option */}
              <p className="text-center text-xs text-slate-400 mt-4">
                Didn't receive it?{' '}
                <button
                  onClick={() => {
                    setSent(false)
                    setEmail('')
                    setError('')
                  }}
                  className="text-[#0e4308] font-medium hover:underline"
                >
                  Try again
                </button>
              </p>

              <p className="text-center text-xs text-slate-400 mt-1">
                Check your spam folder if you don't see it.
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-500 mt-5">
          Davao de Oro State College · Media Coverage System
        </p>

      </div>
    </div>
  )
}