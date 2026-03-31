import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { signOut } from 'firebase/auth'
import { auth } from '../../firebase/config'
import Button from '../../components/ui/Button'
import Input  from '../../components/ui/Input'
import { sanitizeText } from '../../lib/sanitize'
import { Camera, AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react'

const ALLOWED_DOMAIN = 'ddosc.edu.ph'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate     = useNavigate()

  const [form, setForm] = useState({
    displayName: '',
    email:       '',
    password:    '',
    confirm:     '',
  })
  const [errors, setErrors]   = useState({})
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass]       = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }))
  }

  // ── Client-side validation ────────────────────────────────────────────
  const validate = () => {
    const e = {}

    if (!form.displayName.trim()) {
      e.displayName = 'Full name is required.'
    } else if (form.displayName.trim().length < 2) {
      e.displayName = 'Name must be at least 2 characters.'
    }

    if (!form.email.trim()) {
      e.email = 'Email address is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Please enter a valid email address.'
    } else {
      const domain = form.email.split('@')[1]?.toLowerCase().trim()
      if (domain !== ALLOWED_DOMAIN) {
        e.email = `Only @${ALLOWED_DOMAIN} email addresses are allowed to register.`
      }
    }

    if (!form.password) {
      e.password = 'Password is required.'
    } else if (form.password.length < 8) {
      e.password = 'Password must be at least 8 characters.'
    } else if (!/[A-Z]/.test(form.password)) {
      e.password = 'Password must contain at least one uppercase letter.'
    } else if (!/[0-9]/.test(form.password)) {
      e.password = 'Password must contain at least one number.'
    }

    if (!form.confirm) {
      e.confirm = 'Please confirm your password.'
    } else if (form.password !== form.confirm) {
      e.confirm = 'Passwords do not match.'
    }

    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Password strength ─────────────────────────────────────────────────
  const getPasswordStrength = (pw) => {
    if (!pw) return null
    let score = 0
    if (pw.length >= 8)           score++
    if (/[A-Z]/.test(pw))         score++
    if (/[0-9]/.test(pw))         score++
    if (/[^A-Za-z0-9]/.test(pw))  score++
    if (pw.length >= 12)          score++
    if (score <= 1) return { label: 'Weak',   color: 'bg-red-400',    width: 'w-1/4' }
    if (score <= 2) return { label: 'Fair',   color: 'bg-amber-400',  width: 'w-2/4' }
    if (score <= 3) return { label: 'Good',   color: 'bg-blue-400',   width: 'w-3/4' }
    return              { label: 'Strong', color: 'bg-emerald-500', width: 'w-full' }
  }

  const strength = getPasswordStrength(form.password)

  // ── Submit ────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!validate()) return

    setLoading(true)
    let registrationSucceeded = false

    try {
      // Step 1 — Register the user
      await register(
        form.email.trim().toLowerCase(),
        form.password,
        sanitizeText(form.displayName)
      )

      // Step 2 — Mark success before navigating
      registrationSucceeded = true

      // Step 3 — Navigate to pending activation page
      navigate('/pending-activation', { replace: true })

    } catch (err) {
      // Only runs if register() itself failed — not for signOut
      console.error('Register error:', err)
      const code = err.code || ''
      if (code === 'auth/unauthorized-domain') {
        setErrors(prev => ({
          ...prev,
          email: `Only @${ALLOWED_DOMAIN} email addresses are allowed to register.`,
        }))
      } else if (code === 'auth/email-already-in-use') {
        setErrors(prev => ({
          ...prev,
          email: 'This email is already registered. Try signing in instead.',
        }))
      } else if (code === 'auth/weak-password') {
        setErrors(prev => ({
          ...prev,
          password: 'Password is too weak. Please choose a stronger one.',
        }))
      } else if (code === 'auth/network-request-failed') {
        setError('Network error. Please check your connection and try again.')
      } else if (code === 'auth/too-many-requests') {
        setError('Too many attempts. Please wait a moment and try again.')
      } else {
        setError('Registration failed. Please try again.')
      }
    } finally {
      setLoading(false)

      // Step 4 — Sign out OUTSIDE try/catch so it never triggers error state
      // Only sign out if registration actually succeeded
      if (registrationSucceeded) {
        try {
          await signOut(auth)
        } catch (signOutErr) {
          // Silent fail — user is already navigated away
          console.warn('SignOut after register failed silently:', signOutErr.message)
        }
      }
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
            Create your requestor account
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">

          {/* General error banner */}
          {error && (
            <div className="mb-5 flex items-start gap-2.5 p-3.5 bg-red-50
                            border border-red-200 rounded-xl">
              <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Full Name */}
            <Input
              label="Full Name"
              name="displayName"
              placeholder="Juan dela Cruz"
              value={form.displayName}
              onChange={handleChange}
              error={errors.displayName}
              autoFocus
              required
            />

            {/* Email */}
            <div className="flex flex-col gap-1">
              <Input
                label="Email Address"
                type="email"
                name="email"
                placeholder={`you@${ALLOWED_DOMAIN}`}
                value={form.email}
                onChange={handleChange}
                error={errors.email}
                required
                autoComplete="email"
              />
              <p className="text-xs text-slate-400">
                Only{' '}
                <span className="font-semibold text-[#0e4308]">
                  @{ALLOWED_DOMAIN}
                </span>{' '}
                email addresses are allowed.
              </p>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={handleChange}
                  required
                  autoComplete="new-password"
                  className={`w-full px-3 py-2 pr-10 text-sm rounded-lg border bg-white
                    text-slate-900 placeholder-slate-400
                    focus:outline-none focus:ring-2 focus:ring-[#59ab4a] focus:border-[#59ab4a]
                    transition-colors
                    ${errors.password ? 'border-red-400 focus:ring-red-400' : 'border-slate-300'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Strength bar */}
              {form.password && strength && (
                <div className="mt-1.5 space-y-1">
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div className={`h-1.5 rounded-full transition-all duration-300
                      ${strength.color} ${strength.width}`}
                    />
                  </div>
                  <p className={`text-xs font-medium
                    ${strength.label === 'Weak'   ? 'text-red-500'
                    : strength.label === 'Fair'   ? 'text-[#ddc774]'
                    : strength.label === 'Good'   ? 'text-blue-500'
                    : 'text-emerald-600'}`}>
                    {strength.label} password
                  </p>
                </div>
              )}
              {errors.password && (
                <p className="text-xs text-red-500">{errors.password}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  name="confirm"
                  placeholder="Repeat your password"
                  value={form.confirm}
                  onChange={handleChange}
                  required
                  autoComplete="new-password"
                  className={`w-full px-3 py-2 pr-10 text-sm rounded-lg border bg-white
                    text-slate-900 placeholder-slate-400
                    focus:outline-none focus:ring-2 focus:ring-[#59ab4a] focus:border-[#59ab4a]
                    transition-colors
                    ${errors.confirm ? 'border-red-400 focus:ring-red-400' : 'border-slate-300'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(v => !v)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Match indicator */}
              {form.confirm && form.password && (
                <div className={`flex items-center gap-1.5 text-xs font-medium mt-0.5
                  ${form.password === form.confirm ? 'text-emerald-600' : 'text-red-500'}`}>
                  <CheckCircle2 size={12} />
                  {form.password === form.confirm
                    ? 'Passwords match'
                    : 'Passwords do not match'}
                </div>
              )}
              {errors.confirm && (
                <p className="text-xs text-red-500">{errors.confirm}</p>
              )}
            </div>

            {/* Password requirements checklist */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-1.5">
                Password requirements:
              </p>
              <ul className="space-y-1">
                {[
                  { label: 'At least 8 characters',     met: form.password.length >= 8 },
                  { label: 'One uppercase letter (A–Z)', met: /[A-Z]/.test(form.password) },
                  { label: 'One number (0–9)',           met: /[0-9]/.test(form.password) },
                ].map(({ label, met }) => (
                  <li
                    key={label}
                    className={`flex items-center gap-1.5 text-xs
                      ${met ? 'text-emerald-600' : 'text-slate-400'}`}
                  >
                    <CheckCircle2
                      size={11}
                      className={met ? 'text-emerald-500' : 'text-slate-300'}
                    />
                    {label}
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="submit"
              loading={loading}
              className="w-full mt-2"
            >
              {loading ? 'Creating account…' : 'Create Account'}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-[#0e4308] font-semibold hover:underline"
            >
              Sign in here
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