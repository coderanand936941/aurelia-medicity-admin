import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarClock,
  Siren,
  Stethoscope,
  FileText,
  ReceiptIndianRupee,
  Mail,
  Users,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  ExternalLink,
  RefreshCw,
  Database,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { HOSPITAL_CONFIG } from '../config/hospitalConfig';
import { resetDemoStore } from '../services/dataService';
import StatusBadge from './StatusBadge';
import { getInitials } from '../utils/format';

const NAV_ITEMS = [
  { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard, badgeKey: null },
  { id: 'appointments', label: 'OPD & Queue Command', icon: CalendarClock, badgeKey: 'pendingApts' },
  { id: 'emergency', label: 'ER & Ambulance Dispatch', icon: Siren, badgeKey: 'activeEr', alert: true },
  { id: 'catalog', label: 'Doctors & Catalog', icon: Stethoscope, badgeKey: null },
  { id: 'records', label: 'Records & Lab / Rx', icon: FileText, badgeKey: null },
  { id: 'billing', label: 'Billing & Packages', icon: ReceiptIndianRupee, badgeKey: 'pendingPayments' },
  { id: 'mailbox', label: 'Unified Mailbox', icon: Mail, badgeKey: 'unreadMail' },
  { id: 'users', label: 'Users & Roles', icon: Users, badgeKey: null, adminOnly: true },
  { id: 'moderation', label: 'Reviews, Inquiries & Logs', icon: ShieldCheck, badgeKey: 'pendingMod' },
];

export default function AdminShell({ activeRoute, onNavigate, badges = {}, stats, onRefresh, refreshing, children }) {
  const { user, isDemoMode, isAdmin, switchDemoRole, logout } = useAuth();
  const { toast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleResetDemo = () => {
    resetDemoStore();
    toast('Demo database reset to fresh hospital seed data.', 'info', 'Sandbox Reset');
    onRefresh?.();
  };

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const currentMeta = NAV_ITEMS.find((i) => i.id === activeRoute) || NAV_ITEMS[0];

  const handleNav = (id) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-brand-900 text-ivory">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-800 ring-1 ring-gold-400/40 shrink-0">
            <svg viewBox="0 0 40 40" className="h-5 w-5">
              <path d="M17 8h6v9h9v6h-9v9h-6v-9H8v-6h9z" fill="#d9a441" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-none text-white truncate">
              {HOSPITAL_CONFIG.shortName} Command
            </p>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-400 mt-1">
              Admin &amp; Staff Portal
            </p>
          </div>
        </div>
        <button
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden rounded-lg p-1 text-brand-200 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          const count = item.badgeKey ? badges[item.badgeKey] || 0 : 0;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold transition ${
                active
                  ? 'bg-brand-800 text-white ring-1 ring-gold-400/35 shadow-sm'
                  : 'text-brand-100/75 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-gold-400' : 'text-brand-300 group-hover:text-white'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {count > 0 && (
                <span
                  className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                    item.alert
                      ? 'bg-red-500 text-white pulse-critical'
                      : active
                      ? 'bg-gold-400 text-brand-950'
                      : 'bg-white/15 text-white'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Demo Role Switcher — strictly Demo Mode only */}
      {isDemoMode && (
        <div className="mx-3 mb-3 rounded-2xl border border-gold-400/25 bg-brand-950/50 p-3">
          <div className="flex items-center justify-between gap-1 mb-2">
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gold-400">
              <Database className="h-3 w-3" /> Demo Sandbox
            </span>
            <button
              type="button"
              onClick={handleResetDemo}
              className="text-[10px] font-semibold text-brand-200/80 hover:text-gold-400 underline underline-offset-2"
              title="Reset localStorage demo data to default seed"
            >
              Reset Seed
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {['admin', 'staff', 'doctor'].map((r) => (
              <button
                key={r}
                onClick={() => switchDemoRole(r)}
                className={`rounded-lg py-1.5 text-[11px] font-bold capitalize transition ${
                  user?.role === r
                    ? 'bg-gold-500 text-brand-950 shadow-sm'
                    : 'bg-white/5 text-brand-100/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Profile Footer */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold text-white ring-2 ring-gold-400/30 shrink-0">
            {getInitials(user?.displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user?.displayName}</p>
            <p className="text-[11px] text-brand-200/70 truncate">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="rounded-xl p-2 text-brand-200 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <StatusBadge value={user?.role} className="uppercase" />
          <a
            href={HOSPITAL_CONFIG.mainWebsiteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-200/80 hover:text-gold-400 transition"
          >
            Main Site <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block lg:w-68 xl:w-72 shrink-0 sticky top-0 h-screen" style={{ width: 276 }}>
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-brand-950/60 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-elevated">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Command Header */}
        <header className="no-print sticky top-0 z-30 glass-bar border-b border-brand-900/8 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-brand-900 hover:bg-sand"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl font-semibold text-brand-900 truncate leading-tight">
                  {currentMeta.label}
                </h1>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                  <span className={`inline-flex items-center gap-1 font-semibold ${isDemoMode ? 'text-gold-600' : 'text-emerald-700'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${isDemoMode ? 'bg-gold-500' : 'bg-emerald-500'}`} />
                    {isDemoMode ? 'Demo Sandbox (localStorage)' : 'Live Firestore Sync'}
                  </span>
                  {stats?.erWaitMinutes != null && (
                    <span className="hidden sm:inline text-slate-400">
                      · ER Wait <strong className="text-brand-800">{stats.erWaitMinutes}m</strong> · Beds{' '}
                      <strong className="text-brand-800">{stats.availableBeds}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {badges.activeEr > 0 && (
                <button
                  onClick={() => handleNav('emergency')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 pulse-critical"
                >
                  <Siren className="h-3.5 w-3.5" /> {badges.activeEr} Active ER
                </button>
              )}
              <button
                onClick={onRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-brand-900 transition hover:bg-sand disabled:opacity-60"
                title="Refresh all hospital data"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sync</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
