import React, { useMemo, useState } from 'react';
import { Siren, MapPin, Phone, Ambulance, Clock, Send, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateEmergencyDispatch } from '../services/dataService';
import { HOSPITAL_CONFIG, EMERGENCY_STATUSES } from '../config/hospitalConfig';
import StatusBadge from '../components/StatusBadge';
import { timeAgo } from '../utils/format';

const SEVERITY_RANK = { critical: 0, urgent: 1, standard: 2 };

export default function EmergencyPage({ data, onDataChange }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { emergencyRequests = [], doctors = [] } = data;
  const [filter, setFilter] = useState('active');
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const sorted = useMemo(() => {
    return [...emergencyRequests]
      .filter((e) => {
        if (filter === 'active') return !['resolved', 'cancelled'].includes(e.status);
        if (filter === 'resolved') return ['resolved', 'cancelled'].includes(e.status);
        return true;
      })
      .sort((a, b) => {
        const ra = SEVERITY_RANK[a.severity] ?? 3;
        const rb = SEVERITY_RANK[b.severity] ?? 3;
        if (ra !== rb) return ra - rb;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }, [emergencyRequests, filter]);

  const getDraft = (req) => ({
    assignedUnit: drafts[req.id]?.assignedUnit ?? req.assignedUnit ?? '',
    etaMinutes: drafts[req.id]?.etaMinutes ?? req.etaMinutes ?? '',
    status: drafts[req.id]?.status ?? req.status,
    assignedDoctorId: drafts[req.id]?.assignedDoctorId ?? req.assignedDoctorId ?? '',
    dispatchNotes: drafts[req.id]?.dispatchNotes ?? req.dispatchNotes ?? '',
  });

  const setField = (id, key, val) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [key]: val },
    }));
  };

  const handleDispatchSave = async (reqItem, overrideStatus = null) => {
    const d = getDraft(reqItem);
    const finalStatus = overrideStatus || d.status;
    setSavingId(reqItem.id);
    try {
      await updateEmergencyDispatch(user, reqItem, {
        ...d,
        status: finalStatus,
      });
      toast(
        `Dispatch updated: ${reqItem.trackingCode} → ${finalStatus}${d.assignedUnit ? ` (${d.assignedUnit})` : ''}. Logged to audit_logs.`,
        reqItem.severity === 'critical' ? 'warning' : 'success'
      );
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Dispatch update failed.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const borderTone = {
    critical: 'border-red-300 ring-1 ring-red-100',
    urgent: 'border-amber-300',
    standard: 'border-slate-200',
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header Control Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 card-admin rounded-3xl p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-600 text-white shadow-sm shrink-0">
            <Siren className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-brand-900">24×7 Ambulance &amp; ER Dispatch Console</h2>
            <p className="text-xs text-slate-500">
              Auto-sorted by triage severity (Critical → Urgent → Standard). Every dispatch logs to immutable <code className="text-brand-800">audit_logs</code>.
            </p>
          </div>
        </div>
        <div className="flex rounded-xl bg-sand p-1 shrink-0">
          {[
            { id: 'active', label: 'Active Queue' },
            { id: 'resolved', label: 'Resolved' },
            { id: 'all', label: 'All' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                filter === tab.id ? 'bg-white text-brand-900 shadow-sm' : 'text-slate-600 hover:text-brand-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dispatch Cards */}
      <div className="space-y-4">
        {sorted.map((req) => {
          const d = getDraft(req);
          const isActive = !['resolved', 'cancelled'].includes(req.status);
          return (
            <div
              key={req.id}
              className={`card-admin rounded-3xl p-5 sm:p-6 border-l-4 ${borderTone[req.severity] || 'border-slate-200'}`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                {/* Incident Details */}
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={req.severity} className="uppercase" />
                    <StatusBadge value={req.status} />
                    <span className="font-mono text-xs font-bold text-brand-900 bg-sand px-2.5 py-0.5 rounded-lg">
                      {req.trackingCode}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 uppercase">
                      {String(req.type || 'ambulance').replace('_', ' ')}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1 ml-auto sm:ml-0">
                      <Clock className="h-3.5 w-3.5" /> {timeAgo(req.createdAt)}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-semibold text-brand-900">{req.patientName}</h3>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-semibold text-brand-800">
                        <Phone className="h-3.5 w-3.5" /> {req.phone}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-red-500" /> {req.location}
                        {req.landmark ? ` (${req.landmark})` : ''}
                      </span>
                    </div>
                  </div>

                  {req.notes && (
                    <div className="rounded-2xl bg-ivory border border-slate-100 p-3 text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                      <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{req.notes}</span>
                    </div>
                  )}
                </div>

                {/* Dispatch Controls */}
                <div className="lg:w-[400px] shrink-0 rounded-2xl bg-sand/70 border border-brand-900/8 p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Assigned Unit
                      </label>
                      <select
                        value={d.assignedUnit}
                        onChange={(e) => setField(req.id, 'assignedUnit', e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-brand-900 outline-none"
                      >
                        <option value="">Unassigned</option>
                        {HOSPITAL_CONFIG.ambulanceUnits.map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        ETA (Minutes)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={d.etaMinutes}
                        onChange={(e) => setField(req.id, 'etaMinutes', e.target.value)}
                        placeholder="e.g. 8"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-brand-900 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Dispatch Status
                      </label>
                      <select
                        value={d.status}
                        onChange={(e) => setField(req.id, 'status', e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-brand-900 outline-none"
                      >
                        {EMERGENCY_STATUSES.map((s) => (
                          <option key={s} value={s}>{s.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Duty Doctor
                      </label>
                      <select
                        value={d.assignedDoctorId}
                        onChange={(e) => setField(req.id, 'assignedDoctorId', e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-brand-900 outline-none"
                      >
                        <option value="">Assign MD…</option>
                        {doctors.map((doc) => (
                          <option key={doc.id} value={doc.id}>{doc.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={d.dispatchNotes}
                    onChange={(e) => setField(req.id, 'dispatchNotes', e.target.value)}
                    placeholder="Dispatch notes (e.g. Cath lab Bay 1 alerted)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none"
                  />

                  <div className="flex items-center gap-2 pt-1">
                    {isActive && req.status === 'requested' && (
                      <button
                        onClick={() => handleDispatchSave(req, 'dispatched')}
                        disabled={savingId === req.id}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        <Ambulance className="h-3.5 w-3.5" /> Dispatch Now
                      </button>
                    )}
                    <button
                      onClick={() => handleDispatchSave(req)}
                      disabled={savingId === req.id}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-800 px-3 py-2 text-xs font-bold text-white hover:bg-brand-900 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" /> Update
                    </button>
                    {isActive && (
                      <button
                        onClick={() => handleDispatchSave(req, 'resolved')}
                        disabled={savingId === req.id}
                        className="rounded-xl border border-emerald-300 bg-emerald-50 p-2 text-emerald-800 hover:bg-emerald-100"
                        title="Mark Resolved"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {sorted.length === 0 && (
          <div className="card-admin rounded-3xl p-12 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
            <p className="font-display text-lg font-semibold text-brand-900">All clear in this queue</p>
            <p className="text-xs text-slate-500 mt-1">No emergency requests match the selected filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
