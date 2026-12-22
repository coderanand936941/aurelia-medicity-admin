import React, { useState } from 'react';
import { Star, CheckCircle2, XCircle, Trash2, MessageSquare, ShieldCheck, PhoneCall } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateReviewModeration, deleteReview, updateInquiry } from '../services/dataService';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, timeAgo } from '../utils/format';

export default function ModerationPage({ data, onDataChange }) {
  const { user, isAdmin, isStaffOrAdmin } = useAuth();
  const { toast } = useToast();
  const { reviews = [], inquiries = [], auditLogs = [] } = data;
  const [tab, setTab] = useState('reviews');
  const [notesDraft, setNotesDraft] = useState({});

  const pendingReviews = reviews.filter((r) => !r.approved).length;
  const newInquiries = inquiries.filter((i) => i.status === 'new').length;

  const handleReviewAction = async (rev, approved) => {
    try {
      await updateReviewModeration(user, rev, { approved, featured: approved ? rev.featured : false });
      toast(approved ? 'Review approved & live on Main Website!' : 'Review hidden from public.', 'success');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Moderation failed.', 'error');
    }
  };

  const handleDeleteReview = async (id) => {
    try {
      await deleteReview(user, id);
      toast('Review deleted.', 'info');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Delete failed.', 'error');
    }
  };

  const handleInquiryUpdate = async (inq, status) => {
    try {
      await updateInquiry(user, inq, {
        status,
        assignedTo: user?.displayName || 'Staff Desk',
        staffNotes: notesDraft[inq.id] ?? inq.staffNotes ?? '',
      });
      toast(`Inquiry marked '${status}'.`, 'success');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to update inquiry.', 'error');
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="card-admin rounded-3xl p-4 flex flex-wrap gap-1.5">
        {[
          { id: 'reviews', label: `Reviews Moderation (${pendingReviews} pending)`, icon: Star },
          { id: 'inquiries', label: `Public Inquiries (${newInquiries} new)`, icon: MessageSquare },
          { id: 'logs', label: `Audit Logs (${auditLogs.length})`, icon: ShieldCheck },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === t.id ? 'bg-brand-900 text-white shadow-sm' : 'text-slate-600 hover:bg-sand'
            }`}
          >
            <t.icon className={`h-3.5 w-3.5 ${tab === t.id ? 'text-gold-400' : ''}`} /> {t.label}
          </button>
        ))}
      </div>

      {/* Reviews */}
      {tab === 'reviews' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div key={rev.id} className="card-admin rounded-3xl p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center gap-0.5 text-gold-500">
                      {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5" fill="currentColor" />
                      ))}
                    </span>
                    <StatusBadge value={rev.approved ? 'paid' : 'pending'} label={rev.approved ? 'Approved (Live)' : 'Pending Review'} />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-brand-900">{rev.title || 'Patient Review'}</h3>
                  <p className="text-xs text-slate-500">{rev.authorName} · {rev.departmentName || rev.doctorName}</p>
                </div>
                <span className="text-[11px] text-slate-400">{timeAgo(rev.createdAt)}</span>
              </div>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed flex-1">“{rev.comment}”</p>
              {isStaffOrAdmin && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                  {!rev.approved ? (
                    <button onClick={() => handleReviewAction(rev, true)} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Publish
                    </button>
                  ) : (
                    <button onClick={() => handleReviewAction(rev, false)} className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
                      <XCircle className="h-3.5 w-3.5" /> Unpublish
                    </button>
                  )}
                  <button onClick={() => handleDeleteReview(rev.id)} className="ml-auto rounded-xl p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete review">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Inquiries */}
      {tab === 'inquiries' && (
        <div className="space-y-4">
          {inquiries.map((inq) => (
            <div key={inq.id} className="card-admin rounded-3xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <StatusBadge value={inq.status} />
                    {inq.departmentId && <span className="rounded-md bg-sand px-2 py-0.5 text-[10px] font-bold text-brand-800 uppercase">{inq.departmentId}</span>}
                    <span className="text-[11px] text-slate-400">{timeAgo(inq.createdAt)}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-brand-900">{inq.subject}</h3>
                  <p className="text-xs text-slate-500 flex flex-wrap gap-3 mt-0.5">
                    <span><strong>{inq.name}</strong> ({inq.email})</span>
                    {inq.phone && <span className="inline-flex items-center gap-1"><PhoneCall className="h-3 w-3" /> {inq.phone}</span>}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-700 bg-ivory rounded-2xl border border-slate-100 p-3">{inq.message}</p>
              {isStaffOrAdmin && (
                <div className="mt-3 flex flex-col sm:flex-row gap-2">
                  <input
                    value={notesDraft[inq.id] ?? inq.staffNotes ?? ''}
                    onChange={(e) => setNotesDraft((p) => ({ ...p, [inq.id]: e.target.value }))}
                    placeholder="Internal resolution notes…"
                    className="flex-1 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => handleInquiryUpdate(inq, 'in_progress')} className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-800 hover:bg-brand-100">
                      In Progress
                    </button>
                    <button onClick={() => handleInquiryUpdate(inq, 'resolved')} className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                      Mark Resolved
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Immutable Audit Logs */}
      {tab === 'logs' && (
        <div className="card-admin rounded-3xl overflow-hidden">
          {!isAdmin && (
            <div className="bg-amber-50 border-b border-amber-200 px-5 py-3 text-xs font-semibold text-amber-800">
              In Live Firestore Mode, <code className="font-mono">audit_logs</code> read access is restricted to <strong>admin</strong> role.
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-100 bg-ivory text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Time</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action / Resource</th>
                  <th className="px-4 py-3">Summary</th>
                  <th className="px-5 py-3">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-ivory/60">
                    <td className="px-5 py-3 whitespace-nowrap text-slate-500">{formatDateTime(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-brand-900">{log.actorName}</p>
                      <p className="text-[11px] text-slate-500">{log.actorEmail} · {log.actorRole}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-brand-800">{log.action}</span>
                      <p className="text-[11px] text-slate-400">{log.resourceType} / {log.resourceId}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 max-w-sm">{log.summary}</td>
                    <td className="px-5 py-3"><StatusBadge value={log.severity || 'info'} /></td>
                  </tr>
                ))}
                {auditLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-400">No audit logs found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
