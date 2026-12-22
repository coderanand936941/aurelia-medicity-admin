import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, firebaseReady, setDemoSessionActive } from '../config/firebase';
import { HOSPITAL_CONFIG, ALLOWED_STAFF_ROLES } from '../config/hospitalConfig';
import { getUserProfile } from '../services/dataService';

const AuthContext = createContext(null);
const DEMO_SESSION_KEY = 'aurelia_admin_demo_session_v1';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [accessDenied, setAccessDenied] = useState(null); // stores non-staff profile when denied
  const [demoMode, setDemoMode] = useState(() => {
    if (!firebaseReady) return true;
    try {
      return Boolean(localStorage.getItem(DEMO_SESSION_KEY));
    } catch {
      return false;
    }
  });

  const isDemoMode = !firebaseReady || demoMode;

  useEffect(() => {
    // If user already has an active offline Demo Sandbox session, restore it without touching Firebase.
    let savedRole = null;
    try {
      savedRole = localStorage.getItem(DEMO_SESSION_KEY);
    } catch {
      savedRole = null;
    }

    if (!firebaseReady || (savedRole && HOSPITAL_CONFIG.demoAccounts[savedRole])) {
      setDemoSessionActive(true);
      setDemoMode(true);
      if (savedRole && HOSPITAL_CONFIG.demoAccounts[savedRole]) {
        setUser({ ...HOSPITAL_CONFIG.demoAccounts[savedRole] });
      }
      setLoading(false);
      return;
    }

    setDemoSessionActive(false);
    setDemoMode(false);

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setLoading(true);
      setAuthError('');
      setAccessDenied(null);
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const profile = await getUserProfile(fbUser.uid);
        const role = profile?.role || 'patient';
        if (!ALLOWED_STAFF_ROLES.includes(role)) {
          setUser(null);
          setAccessDenied({
            uid: fbUser.uid,
            email: (fbUser.email || '').toLowerCase(),
            displayName: profile?.displayName || fbUser.displayName || 'Patient',
            role,
          });
        } else {
          setUser({
            ...profile,
            uid: fbUser.uid,
            email: (profile?.email || fbUser.email || '').toLowerCase(),
            displayName: profile?.displayName || fbUser.displayName || 'Staff Member',
            role,
          });
        }
      } catch (err) {
        console.error('[Auth] Failed to load profile:', err);
        setAuthError('Unable to verify staff permissions. Confirm Firestore rules and user profile.');
        setUser(null);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const loginWithEmail = async (email, password) => {
    setAuthError('');
    setAccessDenied(null);
    if (!firebaseReady) {
      setAuthError('Live Firebase is not configured. Use the 1-Click Demo Super-Admin Login below.');
      return;
    }
    // Exit Demo Sandbox and authenticate directly against live Firebase Auth
    localStorage.removeItem(DEMO_SESSION_KEY);
    setDemoSessionActive(false);
    setDemoMode(false);
    const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    const profile = await getUserProfile(cred.user.uid);
    const role = profile?.role || 'patient';
    if (!ALLOWED_STAFF_ROLES.includes(role)) {
      setUser(null);
      setAccessDenied({
        uid: cred.user.uid,
        email: (cred.user.email || '').toLowerCase(),
        displayName: profile?.displayName || cred.user.displayName || 'Patient',
        role,
      });
      return;
    }
    setUser({
      ...profile,
      uid: cred.user.uid,
      email: (profile?.email || cred.user.email || '').toLowerCase(),
      displayName: profile?.displayName || cred.user.displayName || 'Staff Member',
      role,
    });
  };

  const loginWithGoogle = async () => {
    setAuthError('');
    setAccessDenied(null);
    if (!firebaseReady) {
      loginAsDemo('admin');
      return;
    }
    localStorage.removeItem(DEMO_SESSION_KEY);
    setDemoSessionActive(false);
    setDemoMode(false);
    const cred = await signInWithPopup(auth, googleProvider);
    const profile = await getUserProfile(cred.user.uid);
    const role = profile?.role || 'patient';
    if (!ALLOWED_STAFF_ROLES.includes(role)) {
      setUser(null);
      setAccessDenied({
        uid: cred.user.uid,
        email: (cred.user.email || '').toLowerCase(),
        displayName: profile?.displayName || cred.user.displayName || 'Patient',
        role,
      });
      return;
    }
    setUser({
      ...profile,
      uid: cred.user.uid,
      email: (profile?.email || cred.user.email || '').toLowerCase(),
      displayName: profile?.displayName || cred.user.displayName || 'Staff Member',
      role,
    });
  };

  // Enters isolated offline localStorage Demo Sandbox — NEVER writes to or bypasses live Firestore.
  const loginAsDemo = (roleKey = 'admin') => {
    const acct = HOSPITAL_CONFIG.demoAccounts[roleKey] || HOSPITAL_CONFIG.demoAccounts.admin;
    localStorage.setItem(DEMO_SESSION_KEY, roleKey);
    setDemoSessionActive(true);
    setDemoMode(true);
    setAccessDenied(null);
    setAuthError('');
    setUser({ ...acct });
  };

  const switchDemoRole = (roleKey) => {
    // STRICT: Role switching is ONLY allowed inside the offline localStorage Demo Sandbox!
    if (!isDemoMode) return;
    if (!HOSPITAL_CONFIG.demoAccounts[roleKey]) return;
    loginAsDemo(roleKey);
  };

  const logout = async () => {
    setAccessDenied(null);
    setAuthError('');
    const wasDemo = demoMode;
    localStorage.removeItem(DEMO_SESSION_KEY);
    setDemoSessionActive(!firebaseReady);
    setDemoMode(!firebaseReady);
    if (firebaseReady && !wasDemo) {
      await signOut(auth);
    } else if (firebaseReady && auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        accessDenied,
        isDemoMode,
        firebaseReady,
        isAdmin: user?.role === 'admin',
        isStaffOrAdmin: user?.role === 'admin' || user?.role === 'staff',
        loginWithEmail,
        loginWithGoogle,
        loginAsDemo,
        switchDemoRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
