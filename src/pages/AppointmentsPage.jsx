import React, { useMemo, useState } from 'react';
import {
  Search,
  Video,
  CheckCircle2,
  XCircle,
  Clock,
  SlidersHorizontal,
  Edit3,
  Mail,
  ArrowRight,
  CalendarDays,
  UserCheck,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateAppointment } from '../services/dataService';
import { APPOINTMENT_STATUSES } from '../config/hospitalConfig';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { formatINR, isValidHttpUrl } from '../utils/format';

const NEXT_STEP = {
  pending: { status: 'confirmed', label: 'Confirm' },
  confirmed: { status: 'checked-in', label: 'Check In' },
  'checked-in': { status: 'in-consultation', label: 'Start Consult' },
  'in-consultation': { status: 'completed', label: 'Complete' },
};

export default function AppointmentsPage({ data, onDataChange }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { appointments = [], departments = [], doctors = [] } = data;

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments
      .filter((a) => {
        if (dateFilter && a.date !== dateFilter) return false;
        if (deptFilter && a.departmentId !== deptFilter) return false;
        if (doctorFilter && a.doctorId !== doctorFilter) return false;
        if (statusFilter && a.status !== statusFilter) return false;
        if (modeFilter && (a.mode || 'in-person') !== modeFilter) return false;
        if (q) {
          const hay = `${a.tokenCode || ''} ${a.patientName || ''} ${a.patientEmail || ''} ${a.doctorName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmpDate = (a.date || '').localeCompare(b.date || '');
        if (cmpDate !== 0) return -cmpDate;
        return (a.queuePosition ?? 999) - (b.queuePosition ?? 999);
      });
  }, [appointments, search, dateFilter, deptFilter, doctorFilter, statusFilter, modeFilter]);

  const handleQuickProgress = async (apt, targetStatus) => {
    try {
      await updateAppointment(user, apt, { status: targetStatus }, { sendNotification: true });
      toast(
        `Token ${apt.tokenCode} → ${targetStatus}. ${targetStatus === 'cancelled' ? 'Slot lock released & ' : ''}Patient notified via mailbox.`,
        targetStatus === 'cancelled' ? 'warning' : 'success'
      );
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Unable to update appointment.', 'error');
    }
  };

  const openEdit = (apt) => {
    setEditing(apt);
    setEditForm({
      status: apt.status,
      paymentStatus: apt.paymentStatus || 'unpaid',
      queuePosition: apt.queuePosition ?? '',
      roomNumber: apt.roomNumber || '',
      videoLink: apt.videoLink || '',
      doctorNotes: apt.doctorNotes || '',
      cancellationReason: apt.cancellationReason || '',
      sendNotification: true,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    if (editForm.videoLink && editForm.videoLink.trim() && !isValidHttpUrl(editForm.videoLink)) {
      toast('Video link must start with https:// or http://', 'warning');
      return;
    }
    setSaving(true);
    try {
      await updateAppointment(user, editing, editForm, { sendNotification: editForm.sendNotification });
      toast(`Saved changes for ${editing.tokenCode}.`, 'success');
      setEditing(null);
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to update appointment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const counts = {
    total: appointments.length,
    confirmed: appointments.filter((a) => a.status === 'confirmed').length,
    checkedIn: appointments.filter((a) => a.status === 'checked-in').length,
    inConsult: appointments.filter((a) => a.status === 'in-consultation').length,
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Mini Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Bookings', value: counts.total, icon: CalendarDays, cls: 'text-brand-800 bg-brand-50' },
          { label: 'Confirmed', value: counts.confirmed, icon: CheckCircle2, cls: 'text-teal-800 bg-teal-50' },
          { label: 'Checked In Lounge', value: counts.checkedIn, icon: UserCheck, cls: 'text-sky-800 bg-sky-50' },
          { label: 'In Consultation', value: counts.inConsult, icon: Stethoscope, cls: 'text-indigo-800 bg-indigo-50' },
        ].map((c) => (
          <div key={c.label} className="card-admin rounded-2xl p-4 flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${c.cls}`}>
              <c.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-2xl font-semibold leading-none text-brand-900">{c.value}</p>
              <p className="text-[11px] font-medium text-slate-500 mt-1">{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="card-admin rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search token code (AM-2026-…), patient, or doctor"
              className="w-full rounded-xl border border-slate-200 bg-ivory pl-10 pr-4 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white"
            />
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold text-brand-900 outline-none"
          />
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold text-brand-900 outline-none"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold text-brand-900 outline-none"
          >
            <option value="">All Doctors</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold text-brand-900 outline-none"
          >
            <option value="">All Statuses</option>
            {APPOINTMENT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold text-brand-900 outline-none"
          >
            <option value="">All Modes</option>
            <option value="in-person">In-Person</option>
            <option value="video">Video</option>
          </select>
          {(dateFilter || deptFilter || doctorFilter || statusFilter || modeFilter || search) && (
            <button
              onClick={() => {
                setSearch('');
                setDateFilter('');
                setDeptFilter('');
                setDoctorFilter('');
                setStatusFilter('');
                setModeFilter('');
              }}
              className="text-xs font-bold text-brand-700 hover:underline px-2"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Appointments Table */}
      <div className="card-admin rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="border-b border-slate-100 bg-ivory text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Token / Queue</th>
                <th className="px-4 py-3.5">Patient</th>
                <th className="px-4 py-3.5">Doctor &amp; Dept</th>
                <th className="px-4 py-3.5">Schedule / Mode</th>
                <th className="px-4 py-3.5">Status &amp; Pay</th>
                <th className="px-5 py-3.5 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((apt) => {
                const next = NEXT_STEP[apt.status];
                return (
                  <tr key={apt.id} className="hover:bg-ivory/70 transition">
                    <td className="px-5 py-4 align-top">
                      <span className="font-mono text-xs font-bold text-brand-900 bg-brand-100/70 px-2.5 py-1 rounded-lg">
                        {apt.tokenCode || apt.id.slice(0, 8)}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Queue #{apt.queuePosition ?? '—'}
                        {apt.roomNumber ? ` · ${apt.roomNumber}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-4 align-top">
                      <p className="font-semibold text-brand-900">{apt.patientName}</p>
                      <p className="text-xs text-slate-500">{apt.patientEmail || apt.patientPhone}</p>
                      {apt.symptoms && (
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-1 max-w-[230px]" title={apt.symptoms}>
                          “{apt.symptoms}”
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4 align-top">
                      <p className="font-semibold text-brand-900">{apt.doctorName}</p>
                      <p className="text-xs text-slate-500">{apt.departmentName}</p>
                    </td>
                    <td className="px-4 py-4 align-top">
                      <p className="font-semibold text-brand-900">{apt.date}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        {apt.timeSlot}
                        {apt.mode === 'video' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 text-indigo-700 px-2 py-0.5 text-[10px] font-bold">
                            <Video className="h-3 w-3" /> Video
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-sand text-brand-800 px-2 py-0.5 text-[10px] font-bold">
                            OPD
                          </span>
                        )}
                      </p>
                      {apt.videoLink && (
                        <a
                          href={apt.videoLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-semibold text-indigo-700 hover:underline mt-1 inline-block"
                        >
                          Join Video Room
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-4 align-top">
                      <div className="flex flex-col items-start gap-1.5">
                        <StatusBadge value={apt.status} />
                        <div className="flex items-center gap-1.5">
                          <StatusBadge value={apt.paymentStatus} />
                          <span className="text-[11px] font-semibold text-slate-500">{formatINR(apt.consultationFee)}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {next && (
                          <button
                            onClick={() => handleQuickProgress(apt, next.status)}
                            className="inline-flex items-center gap-1 rounded-xl bg-brand-800 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-brand-900"
                          >
                            {next.label} <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          onClick={() => openEdit(apt)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-900 hover:bg-sand"
                          title="Manage queue, room, video link & notes"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                        {!['completed', 'cancelled', 'no-show'].includes(apt.status) && (
                          <button
                            onClick={() => handleQuickProgress(apt, 'cancelled')}
                            className="rounded-xl border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                            title="Cancel & auto-release slot lock"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-500">
                    No appointments match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Appointment Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Manage Token ${editing?.tokenCode || ''}`}
        subtitle={editing ? `${editing.patientName} · ${editing.doctorName} · ${editing.date} ${editing.timeSlot}` : ''}
        footer={
          <>
            <button onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-sand">
              Cancel
            </button>
            <button
              onClick={handleSaveEdit}
              disabled={saving}
              className="rounded-xl bg-brand-800 px-5 py-2 text-xs font-bold text-white hover:bg-brand-900 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save & Sync'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700">Appointment Status</label>
              <select
                value={editForm.status || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                {APPOINTMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Payment Status</label>
              <select
                value={editForm.paymentStatus || 'unpaid'}
                onChange={(e) => setEditForm((f) => ({ ...f, paymentStatus: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                {['unpaid', 'pending_verification', 'paid', 'refunded', 'waived'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Queue Position #</label>
              <input
                type="number"
                min={0}
                max={500}
                value={editForm.queuePosition ?? ''}
                onChange={(e) => setEditForm((f) => ({ ...f, queuePosition: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Room / Desk</label>
              <input
                type="text"
                value={editForm.roomNumber || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, roomNumber: e.target.value }))}
                placeholder="e.g. 304-A or Tele-2"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Video Consultation Link (https://...)</label>
            <input
              type="url"
              value={editForm.videoLink || ''}
              onChange={(e) => setEditForm((f) => ({ ...f, videoLink: e.target.value }))}
              placeholder="https://meet.jit.si/aurelia-medicity-..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Clinical / Doctor Notes</label>
            <textarea
              rows={3}
              value={editForm.doctorNotes || ''}
              onChange={(e) => setEditForm((f) => ({ ...f, doctorNotes: e.target.value }))}
              placeholder="Private triage or consultation observations..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>

          {editForm.status === 'cancelled' && (
            <div>
              <label className="text-xs font-semibold text-red-700">Cancellation Reason (Auto-releases slot lock)</label>
              <input
                type="text"
                value={editForm.cancellationReason || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, cancellationReason: e.target.value }))}
                placeholder="Doctor emergency OT / patient requested reschedule"
                className="mt-1 w-full rounded-xl border border-red-200 bg-red-50/40 px-3 py-2 text-sm outline-none"
              />
            </div>
          )}

          <label className="flex items-center gap-2 rounded-xl bg-brand-50/70 border border-brand-200 px-3.5 py-2.5 text-xs font-semibold text-brand-900 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(editForm.sendNotification)}
              onChange={(e) => setEditForm((f) => ({ ...f, sendNotification: e.target.checked }))}
              className="rounded border-brand-400 text-brand-800"
            />
            <Mail className="h-3.5 w-3.5 text-brand-700" /> Auto-send status update email to patient’s Mailbox &amp; mail_queue
          </label>
        </form>
      </Modal>
    </div>
  );
}
