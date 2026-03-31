import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import Button from '../../components/ui/Button'
import Input  from '../../components/ui/Input'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { db, auth } from '../../firebase/config'
import { Camera, AlertCircle, Info, CheckCircle2 } from 'lucide-react'

const ALLOWED_DOMAIN = 'ddosc.edu.ph'

export default function LoginPage() {
  const { login }   = useAuth()
  const navigate    = useNavigate()
  const location    = useLocation()

  const [form, setForm]       = useState({ email: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  // ── Session / deactivation message ───────────────────────────────────
  const sessionMsg =
    location.state?.reason === 'inactivity'
      ? 'You were automatically logged out due to inactivity. Please sign in again.'
      : location.state?.reason === 'deactivated'
      ? 'Your account has been deactivated. Please contact your administrator.'
      : ''

  // ── Show success banner when redirected after email verification ──────
  const isJustVerified =
    new URLSearchParams(location.search).get('verified') === 'true'

  const handleChange = (e) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Step 1 — Firebase Auth login
      const cred = await login(form.email.trim(), form.password)

      // Step 2 — Check if email is verified in Firebase Auth
      // If not verified — sign out and show error with instructions
      if (!cred.user.emailVerified) {
        await signOut(auth)
        setError(
          'Your email address has not been verified yet. ' +
          'Please check your inbox and click the verification link, ' +
          'then try signing in again.'
        )
        return
      }

      // Step 3 — Fetch Firestore profile
      const userDocRef = doc(db, 'users', cred.user.uid)
      const snap       = await getDoc(userDocRef)

      if (!snap.exists()) {
        setError('Account record not found. Please contact your administrator.')
        return
      }

      const profile = snap.data()

      // Step 4 — Sync emailVerified to Firestore if not yet updated
      // Firebase Auth JWT token has email_verified = true at this point
      // Firestore rule checks request.auth.token.email_verified == true
      // so this updateDoc is allowed
      if (!profile.emailVerified && cred.user.emailVerified) {
        try {
          await updateDoc(userDocRef, { emailVerified: true })
          console.log('emailVerified synced to Firestore successfully.')
        } catch (syncErr) {
          // Log exact error for debugging
          console.error('Sync failed:', syncErr.code, syncErr.message)
          // Don't block login — show warning but continue
          // Admin can manually fix if needed
        }
      }

      // Step 5 — Check if admin has activated the account
      if (!profile.isActive) {
        navigate('/pending-activation', { replace: true })
        return
      }

      // Step 6 — All good, go to dashboard
      navigate('/dashboard', { replace: true })

    } catch (err) {
      console.error('Login error:', err)
      const code = err.code || ''

      if (code === 'auth/unauthorized-domain') {
        setError(`Only @${ALLOWED_DOMAIN} email addresses are allowed.`)
      } else if (
        code === 'auth/user-not-found'     ||
        code === 'auth/wrong-password'     ||
        code === 'auth/invalid-credential' ||
        code === 'auth/invalid-email'
      ) {
        setError('Invalid email or password. Please try again.')
      } else if (code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please wait a moment and try again.')
      } else if (code === 'auth/network-request-failed') {
        setError('Network error. Please check your connection and try again.')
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
            Sign in to your account
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">

          {/* Email just verified — success banner */}
          {isJustVerified && (
            <div className="mb-5 flex items-start gap-2.5 p-3.5 bg-emerald-50
                            border border-emerald-200 rounded-xl">
              <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
              <p className="text-sm text-emerald-700">
                Your email has been verified successfully!
                Please sign in to continue.
              </p>
            </div>
          )}

          {/* Session / deactivation notice */}
          {sessionMsg && (
            <div className="mb-5 flex items-start gap-2.5 p-3.5 bg-[#fdf9ec]
                            border border-[#ddc774] rounded-xl">
              <Info size={16} className="text-[#ddc774] shrink-0 mt-0.5" />
              <p className="text-sm text-amber-700">{sessionMsg}</p>
            </div>
          )}

          {/* Error message */}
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
              value={form.email}
              onChange={handleChange}
              required
              autoComplete="email"
              autoFocus
            />
            <div className="flex flex-col gap-1">
              <Input
                label="Password"
                type="password"
                name="password"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                required
                autoComplete="current-password"
              />
              {/* Domain reminder + forgot password link */}
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  Only{' '}
                  <span className="font-semibold text-[#0e4308]">
                    @{ALLOWED_DOMAIN}
                  </span>{' '}
                  accounts are allowed.
                </p>
                <Link
                  to="/forgot-password"
                  className="text-xs text-[#0e4308] font-medium hover:underline shrink-0"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <Button
              type="submit"
              loading={loading}
              className="w-full mt-2"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="text-[#0e4308] font-semibold hover:underline"
            >
              Register here
            </Link>
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-500 mt-5">
          Davao de Oro State College · Media Coverage System
        </p>

      </div>
    </div>
  )
}