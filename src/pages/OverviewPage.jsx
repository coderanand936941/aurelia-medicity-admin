import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Siren,
  ReceiptIndianRupee,
  Mail,
  BedDouble,
  Stethoscope,
  Megaphone,
  Activity,
  Save,
  Plus,
  Trash2,
  ArrowUpRight,
  Eye,
  EyeOff,
  Ambulance,
  HeartPulse,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  updateHospitalStats,
  saveAnnouncement,
  toggleAnnouncementActive,
  deleteAnnouncement,
} from '../services/dataService';
import { ANNOUNCEMENT_TYPES } from '../config/hospitalConfig';
import StatusBadge from '../components/StatusBadge';
import { formatINR, timeAgo, todayISO } from '../utils/format';

export default function OverviewPage({ data, onNavigate, onDataChange }) {
  const { user, isStaffOrAdmin } = useAuth();
  const { toast } = useToast();

  const {
    stats,
    appointments = [],
    emergencyRequests = [],
    invoices = [],
    mailMessages = [],
    announcements = [],
    auditLogs = [],
  } = data;

  // Live Pulse form state
  const [pulse, setPulse] = useState({
    erWaitMinutes: stats?.erWaitMinutes ?? 9,
    availableBeds: stats?.availableBeds ?? 64,
    icuAvailable: stats?.icuAvailable ?? 12,
    ambulancesAvailable: stats?.ambulancesAvailable ?? 7,
    doctorsOnDuty: stats?.doctorsOnDuty ?? 48,
    bloodBankStatus: stats?.bloodBankStatus || 'All Groups Available',
    erStatus: stats?.erStatus || 'Normal Operations',
    totalBeds: stats?.totalBeds ?? 520,
    icuTotal: stats?.icuTotal ?? 68,
    ambulancesDispatched: stats?.ambulancesDispatched ?? 2,
    surgeriesToday: stats?.surgeriesToday ?? 14,
    outpatientsToday: stats?.outpatientsToday ?? 286,
    occupancyRate: stats?.occupancyRate ?? 88,
    note: stats?.note || '',
  });
  const [savingPulse, setSavingPulse] = useState(false);

  // Quick Announcement form
  const [annForm, setAnnForm] = useState({
    title: '',
    message: '',
    type: 'info',
    priority: 'normal',
    audience: 'all',
    active: true,
  });
  const [publishingAnn, setPublishingAnn] = useState(false);

  useEffect(() => {
    if (stats) {
      setPulse((prev) => ({
        ...prev,
        erWaitMinutes: stats.erWaitMinutes ?? prev.erWaitMinutes,
        availableBeds: stats.availableBeds ?? prev.availableBeds,
        icuAvailable: stats.icuAvailable ?? prev.icuAvailable,
        icuTotal: stats.icuTotal ?? prev.icuTotal,
        ambulancesAvailable: stats.ambulancesAvailable ?? prev.ambulancesAvailable,
        ambulancesDispatched: stats.ambulancesDispatched ?? prev.ambulancesDispatched,
        doctorsOnDuty: stats.doctorsOnDuty ?? prev.doctorsOnDuty,
        surgeriesToday: stats.surgeriesToday ?? prev.surgeriesToday,
        outpatientsToday: stats.outpatientsToday ?? prev.outpatientsToday,
        bloodBankStatus: stats.bloodBankStatus || prev.bloodBankStatus,
        erStatus: stats.erStatus || prev.erStatus,
        totalBeds: stats.totalBeds ?? prev.totalBeds,
        occupancyRate: stats.occupancyRate ?? prev.occupancyRate,
        note: stats.note ?? '',
      }));
    }
  }, [stats]);

  const today = todayISO();
  const todaysOpd = appointments.filter((a) => a.date === today && a.status !== 'cancelled').length;
  const activeEr = emergencyRequests.filter((e) => !['resolved', 'cancelled'].includes(e.status));
  const unpaidInvoices = invoices.filter((i) => ['unpaid', 'pending_verification', 'overdue'].includes(i.status));
  const unpaidTotal = unpaidInvoices.reduce((s, i) => s + (Number(i.total) || 0), 0);
  const unreadMail = mailMessages.filter(
    (m) =>
      m.recipientDepartment &&
      m.status !== 'draft' &&
      !m.isRead &&
      !m.read &&
      m.senderUid !== user?.uid &&
      !(Array.isArray(m.trashedBy) && m.trashedBy.includes(user?.uid)) &&
      !(Array.isArray(m.archivedBy) && m.archivedBy.includes(user?.uid))
  ).length;

  const kpis = [
    {
      label: "Today's OPD Appointments",
      value: todaysOpd,
      sub: `${appointments.filter((a) => a.status === 'checked-in').length} checked in · ${appointments.filter((a) => a.status === 'in-consultation').length} active`,
      icon: CalendarClock,
      accent: 'text-brand-800 bg-brand-50',
      route: 'appointments',
    },
    {
      label: 'Pending ER Alerts',
      value: activeEr.length,
      sub: `${activeEr.filter((e) => e.severity === 'critical').length} critical priority`,
      icon: Siren,
      accent: activeEr.length > 0 ? 'text-red-700 bg-red-50' : 'text-emerald-700 bg-emerald-50',
      route: 'emergency',
    },
    {
      label: 'Unpaid / Pending Invoices',
      value: unpaidInvoices.length,
      sub: `${formatINR(unpaidTotal)} awaiting settlement`,
      icon: ReceiptIndianRupee,
      accent: 'text-gold-600 bg-gold-400/15',
      route: 'billing',
    },
    {
      label: 'Unread Department Mail',
      value: unreadMail,
      sub: 'Shared real-time patient inbox',
      icon: Mail,
      accent: 'text-sky-800 bg-sky-50',
      route: 'mailbox',
    },
    {
      label: 'Available Beds',
      value: pulse.availableBeds,
      sub: `${pulse.icuAvailable} ICU beds free · ${pulse.occupancyRate}% occupied`,
      icon: BedDouble,
      accent: 'text-teal-800 bg-teal-50',
      route: null,
    },
    {
      label: 'Doctors On Duty',
      value: pulse.doctorsOnDuty,
      sub: `${pulse.ambulancesAvailable} ambulances ready · ER ${pulse.erWaitMinutes}m`,
      icon: Stethoscope,
      accent: 'text-indigo-800 bg-indigo-50',
      route: 'catalog',
    },
  ];

  const handleSavePulse = async () => {
    if (!isStaffOrAdmin) {
      toast('Only Staff or Admin roles can update live hospital capacity.', 'warning');
      return;
    }
    setSavingPulse(true);
    try {
      const occupancyRate = pulse.totalBeds > 0
        ? Math.min(100, Math.max(0, Math.round(((pulse.totalBeds - pulse.availableBeds) / pulse.totalBeds) * 100)))
        : pulse.occupancyRate;
      await updateHospitalStats(user, { ...pulse, occupancyRate });
      toast('Live Hospital Pulse published to Main Website hero!', 'success', 'Synced');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to update live stats.', 'error');
    } finally {
      setSavingPulse(false);
    }
  };

  const handlePublishAnnouncement = async (e) => {
    e.preventDefault();
    if (!isStaffOrAdmin) {
      toast('Only Staff or Admin roles can publish announcements.', 'warning');
      return;
    }
    if (!annForm.title.trim()) return;
    setPublishingAnn(true);
    try {
      await saveAnnouncement(user, annForm);
      setAnnForm({ title: '', message: '', type: 'info', priority: 'normal', audience: 'all', active: true });
      toast('Announcement pushed to Main Website banner!', 'success');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to publish announcement.', 'error');
    } finally {
      setPublishingAnn(false);
    }
  };

  const handleToggleAnn = async (ann) => {
    try {
      await toggleAnnouncementActive(ann.id, !ann.active);
      toast(`Announcement ${!ann.active ? 'activated' : 'hidden'}.`, 'info');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Update failed.', 'error');
    }
  };

  const handleDeleteAnn = async (id) => {
    try {
      await deleteAnnouncement(id);
      toast('Announcement removed.', 'info');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Delete failed.', 'error');
    }
  };

  const criticalEr = activeEr.filter((e) => e.severity === 'critical');

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Critical ER Alert Banner */}
      {criticalEr.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-red-200 bg-gradient-to-r from-red-600 to-rose-700 px-6 py-4 text-white shadow-elevated">
          <div className="flex items-start gap-3.5">
            <div className="rounded-2xl bg-white/15 p-2.5 shrink-0">
              <ShieldAlert className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-red-100">
                Priority Trauma / Ambulance Alert
              </p>
              <p className="font-display text-lg font-semibold leading-snug">
                {criticalEr.length} critical emergency {criticalEr.length === 1 ? 'request requires' : 'requests require'} immediate dispatch review
              </p>
              <p className="text-xs text-red-100/90 mt-0.5">
                Latest: {criticalEr[0].trackingCode} · {criticalEr[0].patientName} — {criticalEr[0].location}
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('emergency')}
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-50"
          >
            Open Dispatch Console <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 6 Executive KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const clickable = Boolean(kpi.route);
          return (
            <div
              key={kpi.label}
              onClick={() => clickable && onNavigate(kpi.route)}
              className={`card-admin rounded-3xl p-5 flex items-start justify-between gap-4 ${
                clickable ? 'card-admin-interactive cursor-pointer' : ''
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                <p className="font-display text-4xl font-semibold text-brand-900 mt-1.5 leading-none">
                  {kpi.value}
                </p>
                <p className="text-xs text-slate-500 mt-2">{kpi.sub}</p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl shrink-0 ${kpi.accent}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Live Hospital Pulse + Quick Announcement Publisher */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Live Hospital Pulse Control Widget */}
        <section className="xl:col-span-7 card-admin rounded-3xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 border border-brand-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-800 mb-2">
                <Activity className="h-3 w-3" /> hospital_stats/live
              </div>
              <h2 className="font-display text-2xl font-semibold text-brand-900">
                Live Hospital Pulse Control
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Changes push directly to the Main Website hero strip in real time.
              </p>
            </div>
            <button
              onClick={handleSavePulse}
              disabled={savingPulse || !isStaffOrAdmin}
              className="inline-flex items-center gap-2 rounded-2xl bg-brand-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-900 disabled:opacity-50"
            >
              <Save className="h-4 w-4 text-gold-400" />
              {savingPulse ? 'Publishing…' : 'Publish Live Pulse'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              { key: 'erWaitMinutes', label: 'ER Wait Time', unit: 'min', min: 0, max: 120, icon: HeartPulse },
              { key: 'availableBeds', label: 'Available General Beds', unit: 'beds', min: 0, max: 520, icon: BedDouble },
              { key: 'icuAvailable', label: 'Available ICU Beds', unit: 'ICU', min: 0, max: 68, icon: Activity },
              { key: 'ambulancesAvailable', label: 'Ambulances Ready', unit: 'units', min: 0, max: 20, icon: Ambulance },
              { key: 'doctorsOnDuty', label: 'Doctors On Duty', unit: 'MDs', min: 5, max: 150, icon: Stethoscope },
            ].map((field) => {
              const Icon = field.icon;
              return (
                <div key={field.key} className="rounded-2xl bg-ivory border border-slate-100 p-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <Icon className="h-4 w-4 text-brand-700" /> {field.label}
                    </span>
                    <span className="text-base font-bold text-brand-900">
                      {pulse[field.key]} <span className="text-[11px] font-medium text-slate-500">{field.unit}</span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min={field.min}
                    max={field.max}
                    value={pulse[field.key]}
                    disabled={!isStaffOrAdmin}
                    onChange={(e) => setPulse((p) => ({ ...p, [field.key]: Number(e.target.value) }))}
                    className="pulse-slider w-full"
                  />
                </div>
              );
            })}

            <div className="rounded-2xl bg-ivory border border-slate-100 p-4 flex flex-col justify-between">
              <label className="text-xs font-semibold text-slate-700 mb-2">Blood Bank Status</label>
              <select
                value={pulse.bloodBankStatus}
                disabled={!isStaffOrAdmin}
                onChange={(e) => setPulse((p) => ({ ...p, bloodBankStatus: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-brand-900 outline-none focus:border-brand-500"
              >
                <option value="All Groups Available">All Groups Available</option>
                <option value="Normal">Normal</option>
                <option value="Low: O- & AB- Needed">Low: O- &amp; AB- Needed</option>
                <option value="Critical Shortage — Drive Active">Critical Shortage — Drive Active</option>
              </select>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">ER Operational Status</label>
              <input
                type="text"
                value={pulse.erStatus}
                disabled={!isStaffOrAdmin}
                onChange={(e) => setPulse((p) => ({ ...p, erStatus: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3.5 py-2 text-sm text-brand-900 outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Ops Status Note</label>
              <input
                type="text"
                value={pulse.note}
                disabled={!isStaffOrAdmin}
                onChange={(e) => setPulse((p) => ({ ...p, note: e.target.value }))}
                placeholder="Optional bulletin note"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3.5 py-2 text-sm text-brand-900 outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>
          </div>
          {!isStaffOrAdmin && (
            <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              View-only for <strong>doctor</strong> role per <code className="font-mono">firestore.rules</code>. Switch to Admin/Staff to publish.
            </p>
          )}
        </section>

        {/* Quick Announcement Publisher */}
        <section className="xl:col-span-5 card-admin rounded-3xl p-6 flex flex-col">
          <div className="mb-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-gold-400/15 border border-gold-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-600 mb-2">
              <Megaphone className="h-3 w-3" /> announcements
            </div>
            <h2 className="font-display text-2xl font-semibold text-brand-900">
              Quick Announcement Publisher
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Push health camp notices &amp; urgent alerts to the Main Website top strip.
            </p>
          </div>

          <form onSubmit={handlePublishAnnouncement} className="space-y-3 mb-5">
            <input
              type="text"
              required
              disabled={!isStaffOrAdmin}
              value={annForm.title}
              onChange={(e) => setAnnForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Headline (e.g. Free Eye & Cardiac Camp this Sunday)"
              className="w-full rounded-xl border border-slate-200 bg-ivory px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
            />
            <textarea
              rows={2}
              disabled={!isStaffOrAdmin}
              value={annForm.message}
              onChange={(e) => setAnnForm((f) => ({ ...f, message: e.target.value }))}
              placeholder="Short banner description or walk-in timing..."
              className="w-full rounded-xl border border-slate-200 bg-ivory px-3.5 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white resize-none"
            />
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={annForm.type}
                disabled={!isStaffOrAdmin}
                onChange={(e) => setAnnForm((f) => ({ ...f, type: e.target.value }))}
                className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold text-brand-900 outline-none"
              >
                {ANNOUNCEMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.toUpperCase()}
                  </option>
                ))}
              </select>
              <select
                value={annForm.audience}
                disabled={!isStaffOrAdmin}
                onChange={(e) => setAnnForm((f) => ({ ...f, audience: e.target.value }))}
                className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold text-brand-900 outline-none"
              >
                <option value="all">Audience: All</option>
                <option value="patients">Patients</option>
                <option value="staff">Staff</option>
                <option value="doctors">Doctors</option>
              </select>
              <button
                type="submit"
                disabled={publishingAnn || !isStaffOrAdmin}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-brand-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-800 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> {publishingAnn ? 'Posting…' : 'Publish'}
              </button>
            </div>
          </form>

          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-64 pr-1">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className={`rounded-2xl border p-3 transition ${
                  ann.active ? 'border-brand-200 bg-brand-50/40' : 'border-slate-200 bg-slate-50/70 opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <StatusBadge value={ann.type} />
                      <span className="text-[10px] font-semibold text-slate-400">{timeAgo(ann.createdAt)}</span>
                    </div>
                    <p className="text-xs font-bold text-brand-900 leading-snug">{ann.title}</p>
                    {(ann.message || ann.body) && (
                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{ann.message || ann.body}</p>
                    )}
                  </div>
                  {isStaffOrAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleToggleAnn(ann)}
                        title={ann.active ? 'Hide banner' : 'Activate banner'}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-brand-800"
                      >
                        {ann.active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        onClick={() => handleDeleteAnn(ann.id)}
                        title="Delete announcement"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Split: Today's Queue Snapshot + Recent Audit Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-admin rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-semibold text-brand-900">Active OPD Queue Snapshot</h3>
            <button
              onClick={() => onNavigate('appointments')}
              className="text-xs font-bold text-brand-700 hover:text-brand-900 inline-flex items-center gap-1"
            >
              Manage Queue <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2.5">
            {appointments.slice(0, 5).map((apt) => (
              <div key={apt.id} className="flex items-center justify-between gap-3 rounded-2xl bg-ivory border border-slate-100 p-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-brand-800 bg-brand-100/70 px-2 py-0.5 rounded-md">
                      {apt.tokenCode}
                    </span>
                    <span className="text-sm font-semibold text-brand-900 truncate">{apt.patientName}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 truncate">
                    {apt.doctorName} · {apt.date} {apt.timeSlot} · {apt.mode}
                  </p>
                </div>
                <StatusBadge value={apt.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="card-admin rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-semibold text-brand-900">Recent Operational Audit Log</h3>
            <button
              onClick={() => onNavigate('moderation')}
              className="text-xs font-bold text-brand-700 hover:text-brand-900 inline-flex items-center gap-1"
            >
              View All <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2.5">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="flex items-start gap-3 rounded-2xl bg-ivory border border-slate-100 p-3">
                <StatusBadge value={log.severity || 'info'} className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-brand-900 leading-snug">{log.summary}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {log.actorName} ({log.actorRole}) · {timeAgo(log.createdAt)}
                  </p>
                </div>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <p className="text-xs text-slate-500 py-6 text-center">No audit events recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
