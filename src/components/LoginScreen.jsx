import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  ExternalLink,
  AlertTriangle,
  LogOut,
  Sparkles,
  Activity,
  Users,
  Siren,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { HOSPITAL_CONFIG } from '../config/hospitalConfig';

export default function LoginScreen() {
  const { firebaseReady, loginWithEmail, loginWithGoogle, loginAsDemo, authError, accessDenied, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setLocalError(err?.message || 'Sign-in failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setLocalError('');
    try {
      await loginWithGoogle();
    } catch (err) {
      setLocalError(err?.message || 'Google sign-in failed.');
    }
  };

  // RBAC Gate: Logged in on Live Firebase with 'patient' role
  if (accessDenied) {
    return (
      <div className="min-h-screen bg-ivory bg-editorial-grid flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-3xl border border-red-200 bg-white p-8 shadow-elevated text-center animate-fade-up">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 border border-red-100">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <span className="inline-block rounded-full bg-red-50 border border-red-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-red-700 mb-3">
            Access Denied · Admin / Staff Role Required
          </span>
          <h1 className="font-display text-3xl font-semibold text-brand-900">
            Restricted Command Console
          </h1>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            You are signed in as <span className="font-semibold text-brand-900">{accessDenied.email}</span> with role{' '}
            <code className="rounded bg-sand px-1.5 py-0.5 text-xs font-bold text-brand-800">{accessDenied.role}</code>.
            This portal is strictly reserved for authorized <span className="font-semibold">admin</span>,{' '}
            <span className="font-semibold">staff</span>, and <span className="font-semibold">doctor</span> accounts.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            If you need clinical or administrative privileges, ask a Hospital Super Admin to promote your UID in{' '}
            <code className="text-brand-800">users/{accessDenied.uid.slice(0, 10)}…</code>.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={logout}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-900"
            >
              <LogOut className="h-4 w-4" /> Sign Out &amp; Switch Account
            </button>
            <a
              href={HOSPITAL_CONFIG.mainWebsiteUrl}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-sand"
            >
              Patient Portal <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory bg-editorial-grid flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="relative lg:w-[48%] bg-brand-900 text-ivory overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-14">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #c08a24 0%, transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #2b8b84 0%, transparent 70%)' }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-800 ring-1 ring-gold-400/40 shadow-glow">
              <svg viewBox="0 0 40 40" className="h-6 w-6">
                <path d="M17 8h6v9h9v6h-9v9h-6v-9H8v-6h9z" fill="#d9a441" />
              </svg>
            </div>
            <div>
              <p className="font-display text-xl font-semibold tracking-tight leading-none text-white">
                {HOSPITAL_CONFIG.name}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400 mt-1">
                Admin &amp; Staff Command
              </p>
            </div>
          </div>
          <a
            href={HOSPITAL_CONFIG.mainWebsiteUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-brand-100 transition hover:bg-white/10"
          >
            Main Site <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="relative z-10 my-12 lg:my-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3.5 py-1 text-xs font-semibold text-gold-400 mb-6">
            <ShieldCheck className="h-3.5 w-3.5" /> Shared Zero-Mismatch Firebase Architecture
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.08] text-white">
            Executive clinical operations, in real time.
          </h1>
          <p className="mt-5 max-w-md text-sm sm:text-base text-brand-100/80 leading-relaxed">
            Orchestrate OPD queues, 24×7 ambulance dispatch, NABL lab report publishing, billing verification,
            department mailboxes, and live hospital capacity — synchronized instantly with the patient portal.
          </p>

          <div className="mt-9 grid grid-cols-3 gap-3 max-w-md">
            {[
              { icon: Activity, label: 'Live ER Pulse', value: 'Real-time' },
              { icon: Siren, label: 'ALS Dispatch', value: '24×7' },
              { icon: Users, label: 'Role RBAC', value: 'Strict' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm"
              >
                <item.icon className="h-4 w-4 text-gold-400 mb-2" />
                <p className="text-sm font-bold text-white">{item.value}</p>
                <p className="text-[11px] text-brand-200/75">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-brand-200/65 border-t border-white/10 pt-5">
          <span>{HOSPITAL_CONFIG.accreditations.join(' · ')}</span>
          <span>Emergency Desk: {HOSPITAL_CONFIG.emergencyPhone}</span>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-sand border border-brand-900/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-800 mb-3">
              <span className={`h-2 w-2 rounded-full ${firebaseReady ? 'bg-emerald-500' : 'bg-gold-500'}`} />
              {firebaseReady ? 'Shared Live Firebase Connected' : 'Interactive Demo Mode (localStorage)'}
            </div>
            <h2 className="font-display text-3xl font-semibold text-brand-900">Sign in to Command</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Authorized for hospital admins, operations staff, and clinical doctors.
            </p>
          </div>

          {(localError || authError) && (
            <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
              {localError || authError}
            </div>
          )}

          {firebaseReady && (
            <form onSubmit={handleSubmit} className="mb-5 space-y-4 rounded-3xl border border-brand-900/10 bg-white p-6 shadow-soft">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Staff Email</label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@aureliamedicity.com"
                    className="w-full rounded-xl border border-slate-200 bg-ivory pl-10 pr-4 py-2.5 text-sm text-brand-900 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="w-full rounded-xl border border-slate-200 bg-ivory pl-10 pr-4 py-2.5 text-sm text-brand-900 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
              >
                {submitting ? 'Verifying RBAC…' : 'Sign In with Firebase Auth'}
              </button>

              <button
                type="button"
                onClick={handleGoogle}
                className="w-full rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-sand"
              >
                Continue with Google Workspace
              </button>
            </form>
          )}

          {/* Offline Interactive Demo Sandbox — strictly isolated in localStorage */}
          <div className="rounded-3xl border border-gold-400/40 bg-gradient-to-br from-white to-sand/80 p-5 shadow-soft">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-600 mb-2">
              <Sparkles className="h-4 w-4" />
              {firebaseReady ? 'Offline Interactive Demo Sandbox' : 'Instant GitHub Pages Preview'}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              {firebaseReady
                ? 'Preview all 9 admin modules locally in browser storage (isolated from live Firestore — zero real data touched).'
                : 'No Firebase keys detected. Launch immediately with pre-seeded multi-department hospital data persisted in your browser.'}
            </p>
            <button
              type="button"
              onClick={() => loginAsDemo('admin')}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 py-3 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-900"
            >
              <ShieldCheck className="h-4 w-4 text-gold-400" />
              Demo Super-Admin Login
              <ArrowRight className="h-4 w-4" />
            </button>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => loginAsDemo('staff')}
                className="rounded-xl border border-brand-900/10 bg-white px-3 py-2 text-xs font-semibold text-brand-800 transition hover:bg-brand-50"
              >
                Enter as Staff Desk
              </button>
              <button
                type="button"
                onClick={() => loginAsDemo('doctor')}
                className="rounded-xl border border-brand-900/10 bg-white px-3 py-2 text-xs font-semibold text-brand-800 transition hover:bg-brand-50"
              >
                Enter as Doctor
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-[11px] text-slate-500">
            Live RBAC mirrors <code className="text-brand-800">firestore.rules</code> · Non-admin self-escalation is blocked server-side.
          </p>
        </div>
      </div>
    </div>
  );
}
