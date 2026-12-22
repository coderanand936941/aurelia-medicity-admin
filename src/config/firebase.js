import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

/**
 * Shared Firebase configuration — MUST point to the EXACT SAME Firebase project
 * as `aurelia-medicity-main`.
 *
 * Supports:
 *   1. Vite env variables in `.env` (or GitHub Actions secrets):
 *      VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID,
 *      VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID, VITE_FIREBASE_APP_ID
 *   2. Shared fallback config matching `aurelia-medicity-main` so both portals talk to
 *      the exact same Firestore project out of the box.
 */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAx_yndIhfst6V_XZ-7wV8bT_1ZiCbKQFE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'hospital-211bf.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'hospital-211bf',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'hospital-211bf.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '226374261421',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:226374261421:web:0a8c9fc72c8ed854900424',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-WT5R8KHPDN',
};

const hasRealConfig = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.apiKey.includes('YOUR_') &&
    !firebaseConfig.projectId.includes('your-')
);

export const IS_FIREBASE_CONFIGURED = hasRealConfig;

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (IS_FIREBASE_CONFIGURED) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
  } catch (err) {
    console.warn('[Firebase] Failed to initialize, falling back to Demo Mode:', err);
  }
}

export const firebaseReady = Boolean(app && auth && db);
export { app, auth, db, googleProvider };

// Runtime flag: when a user enters the offline Interactive Demo Sandbox
// (localStorage-only), all dataService calls stay strictly offline and never hit Firestore.
const DEMO_SESSION_KEY = 'aurelia_admin_demo_session_v1';
let _demoActive = (() => {
  try {
    return Boolean(typeof window !== 'undefined' && localStorage.getItem(DEMO_SESSION_KEY));
  } catch {
    return false;
  }
})();

export function setDemoSessionActive(active) {
  _demoActive = Boolean(active);
}

export function isDemoSessionActive() {
  return !firebaseReady || _demoActive;
}

export function isLiveFirestore() {
  return firebaseReady && !_demoActive;
}

// Canonical Firestore collection names — 100% identical to `aurelia-medicity-main`.
export const COLLECTIONS = {
  USERS: 'users',
  HOSPITAL_STATS: 'hospital_stats',
  DEPARTMENTS: 'departments',
  DOCTORS: 'doctors',
  HEALTH_PACKAGES: 'health_packages',
  APPOINTMENTS: 'appointments',
  APPOINTMENT_SLOTS: 'appointment_slots',
  PACKAGE_BOOKINGS: 'package_bookings',
  MEDICAL_RECORDS: 'medical_records',
  INVOICES: 'invoices',
  EMERGENCY_REQUESTS: 'emergency_requests',
  MAIL_MESSAGES: 'mail_messages',
  MAIL_QUEUE: 'mail_queue',
  REVIEWS: 'reviews',
  INQUIRIES: 'inquiries',
  ANNOUNCEMENTS: 'announcements',
  AUDIT_LOGS: 'audit_logs',
};
