import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  browserSessionPersistence,
  setPersistence,
  sendEmailVerification,
} from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase/config'

const AuthContext = createContext(null)

// ── Constants ─────────────────────────────────────────────────────────────
const INACTIVITY_LIMIT      = 2 * 60 * 60 * 1000  // 2 hours
const ACTIVE_CHECK_INTERVAL = 5 * 60 * 1000        // 5 minutes
const ALLOWED_DOMAINS       = ['ddosc.edu.ph']

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading]         = useState(true)

  const inactivityTimer  = useRef(null)
  const activeCheckTimer = useRef(null)

  // ── Set session-only persistence on mount ─────────────────────────────
  useEffect(() => {
    setPersistence(auth, browserSessionPersistence).catch(console.error)
  }, [])

  // ── Auth state listener ───────────────────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setCurrentUser(firebaseUser)

        // ── Skip all checks for unverified email users ────────────────
        if (!firebaseUser.emailVerified) {
            setLoading(false)
            return
          }

        // ── Fetch Firestore profile ───────────────────────────────────
        const snap    = await getDoc(doc(db, 'users', firebaseUser.uid))
        const profile = snap.exists() ? snap.data() : null
        setUserProfile(profile)

        // ── Force logout if account is inactive or missing ────────────
        if (!profile || !profile.isActive) {
          await signOut(auth)
          setCurrentUser(null)
          setUserProfile(null)
          setLoading(false)
          return
        }

        // ── Start timers for active sessions ──────────────────────────
        startInactivityTimer()
        startActiveCheck(firebaseUser.uid)

      } else {
        setCurrentUser(null)
        setUserProfile(null)
        clearInactivityTimer()
        clearActiveCheck()
      }

      setLoading(false)
    })

    return () => {
      unsub()
      clearInactivityTimer()
      clearActiveCheck()
    }
  }, [])

  // ── Inactivity timer ──────────────────────────────────────────────────
  const startInactivityTimer = () => {
    clearInactivityTimer()
    inactivityTimer.current = setTimeout(() => {
      console.warn('Session expired due to inactivity.')
      signOut(auth)
    }, INACTIVITY_LIMIT)
  }

  const clearInactivityTimer = () => {
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current)
      inactivityTimer.current = null
    }
  }

  // Reset inactivity timer on any user interaction
  useEffect(() => {
    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click']
    const reset  = () => { if (currentUser) startInactivityTimer() }
    events.forEach(e => window.addEventListener(e, reset, { passive: true }))
    return () => events.forEach(e => window.removeEventListener(e, reset))
  }, [currentUser])

  // ── Periodic isActive re-check ────────────────────────────────────────
  const startActiveCheck = (uid) => {
    clearActiveCheck()
    activeCheckTimer.current = setInterval(async () => {
      try {
        const snap    = await getDoc(doc(db, 'users', uid))
        const profile = snap.exists() ? snap.data() : null
        if (!profile || !profile.isActive) {
          console.warn('Account deactivated — forcing logout.')
          await signOut(auth)
        } else {
          setUserProfile(profile)
        }
      } catch (err) {
        console.error('Active check failed:', err)
      }
    }, ACTIVE_CHECK_INTERVAL)
  }

  const clearActiveCheck = () => {
    if (activeCheckTimer.current) {
      clearInterval(activeCheckTimer.current)
      activeCheckTimer.current = null
    }
  }

  // ── LOGIN ─────────────────────────────────────────────────────────────
  async function login(email, password) {
    const domain = email.split('@')[1]?.toLowerCase().trim()
    if (!domain || !ALLOWED_DOMAINS.includes(domain)) {
      throw { code: 'auth/unauthorized-domain' }
    }
    return signInWithEmailAndPassword(auth, email, password)
  }

  // ── REGISTER ──────────────────────────────────────────────────────────
  async function register(email, password, displayName) {
  const domain = email.split('@')[1]?.toLowerCase().trim()
  if (!domain || !ALLOWED_DOMAINS.includes(domain)) {
    throw { code: 'auth/unauthorized-domain' }
  }

  let cred = null

  try {
    // Step 1: Create Firebase Auth account
    cred = await createUserWithEmailAndPassword(auth, email, password)

    // Step 2: Send verification email with 8s timeout
    try {
      await Promise.race([
        sendEmailVerification(cred.user, {
          url:             `${window.location.origin}/login`,
          handleCodeInApp: false,
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('email-timeout')), 8000)
        ),
      ])
      console.log('Verification email sent.')
    } catch (emailErr) {
      console.warn('Verification email issue:', emailErr.message)
    }

    // Step 3: Create Firestore profile
    await setDoc(doc(db, 'users', cred.user.uid), {
      uid:           cred.user.uid,
      email:         email.toLowerCase().trim(),
      displayName:   displayName.trim(),
      role:          'user',
      isActive:      false,
      emailVerified: false,
      createdAt:     serverTimestamp(),
    })

    return cred

  } catch (err) {
    if (cred?.user) {
      try {
        await cred.user.delete()
        console.warn('Auth account rolled back.')
      } catch (deleteErr) {
        console.error('Rollback failed:', deleteErr)
      }
    }
    throw err
  }
}

  // ── LOGOUT ────────────────────────────────────────────────────────────
  async function logout() {
    clearInactivityTimer()
    clearActiveCheck()
    await signOut(auth)
  }

  // ── REFRESH PROFILE ───────────────────────────────────────────────────
  async function refreshProfile() {
    if (!currentUser) return
    const snap = await getDoc(doc(db, 'users', currentUser.uid))
    setUserProfile(snap.exists() ? snap.data() : null)
  }

  // ── Context value ─────────────────────────────────────────────────────
  const value = {
    currentUser,
    userProfile,
    loading,
    login,
    register,
    logout,
    refreshProfile,
    isAdmin:  userProfile?.role === 'admin',
    isStaff:  userProfile?.role === 'staff',
    isUser:   userProfile?.role === 'user',
    isActive: userProfile?.isActive === true,
  }

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}