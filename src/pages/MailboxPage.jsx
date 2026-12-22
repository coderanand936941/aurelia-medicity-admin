import React, { useMemo, useState } from 'react';
import {
  Inbox,
  Send,
  FileEdit,
  Star,
  Archive,
  Trash2,
  PenSquare,
  Reply,
  Search,
  Paperclip,
  Users,
  Sparkles,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { sendMailMessage, updateMailMeta, updateOrSendMailDraft, deleteMailDraft } from '../services/dataService';
import { HOSPITAL_CONFIG, MAIL_CATEGORIES } from '../config/hospitalConfig';
import { isEmailJsEnabled } from '../config/emailConfig';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { cleanEmail, formatDateTime, timeAgo } from '../utils/format';

const FOLDERS = [
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'sent', label: 'Sent', icon: Send },
  { id: 'drafts', label: 'Drafts', icon: FileEdit },
  { id: 'starred', label: 'Starred', icon: Star },
  { id: 'archive', label: 'Archive', icon: Archive },
  { id: 'trash', label: 'Trash', icon: Trash2 },
];

export default function MailboxPage({ data, onDataChange }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { mailMessages = [], users = [] } = data;
  const patients = users.filter((u) => u.role === 'patient');

  const [folder, setFolder] = useState('inbox');
  const [deptFilter, setDeptFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  // Compose Modal
  const [composeOpen, setComposeOpen] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState(null);
  const [bulkMode, setBulkMode] = useState(false);
  const [sending, setSending] = useState(false);
  const [compose, setCompose] = useState({
    recipientEmail: '',
    recipientName: '',
    recipientUid: '',
    recipientDepartment: 'helpdesk',
    subject: '',
    body: '',
    category: 'general',
    priority: 'normal',
    attachmentName: '',
    threadId: null,
    parentMessageId: null,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const uid = user?.uid;
    return mailMessages.filter((m) => {
      const starred = Array.isArray(m.starredBy) && m.starredBy.includes(uid);
      const archived = Array.isArray(m.archivedBy) && m.archivedBy.includes(uid);
      const trashed = Array.isArray(m.trashedBy) && m.trashedBy.includes(uid);

      if (folder === 'trash') {
        if (!trashed) return false;
      } else {
        if (trashed) return false;
        if (folder === 'drafts' && m.status !== 'draft') return false;
        if (folder === 'sent' && (m.status === 'draft' || m.senderUid !== uid)) return false;
        if (folder === 'starred' && !starred) return false;
        if (folder === 'archive' && !archived) return false;
        if (folder === 'inbox') {
          if (m.status === 'draft' || archived) return false;
          const isIncoming = m.senderUid !== uid && (m.recipientDepartment || cleanEmail(m.recipientEmail) === cleanEmail(user?.email) || m.recipientUid === uid);
          if (!isIncoming) return false;
          if (deptFilter !== 'all' && m.recipientDepartment !== deptFilter) return false;
        }
      }

      if (q) {
        const hay = `${m.subject || ''} ${m.body || ''} ${m.senderName || ''} ${m.senderEmail || ''} ${m.recipientEmail || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mailMessages, folder, deptFilter, search, user]);

  const selected = mailMessages.find((m) => m.id === selectedId) || filtered[0] || null;

  const openSelect = async (mail) => {
    setSelectedId(mail.id);
    if (!mail.isRead && !mail.read && mail.status !== 'draft' && mail.senderUid !== user?.uid) {
      try {
        await updateMailMeta(user, mail, { isRead: true, read: true });
        await onDataChange?.();
      } catch {
        // non-blocking
      }
    }
  };

  const toggleListFlag = async (mail, field) => {
    const uid = user?.uid;
    const arr = Array.isArray(mail[field]) ? [...mail[field]] : [];
    const next = arr.includes(uid) ? arr.filter((x) => x !== uid) : [...arr, uid];
    try {
      await updateMailMeta(user, mail, { [field]: next });
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Unable to update message.', 'error');
    }
  };

  const openCompose = (preset = {}) => {
    setBulkMode(Boolean(preset.bulk));
    setEditingDraftId(preset.draftId || null);
    setCompose({
      recipientEmail: preset.recipientEmail || '',
      recipientName: preset.recipientName || '',
      recipientUid: preset.recipientUid || '',
      recipientDepartment: preset.recipientDepartment || user?.departmentId || 'helpdesk',
      subject: preset.subject || '',
      body: preset.body || '',
      category: preset.category || 'general',
      priority: preset.priority || 'normal',
      attachmentName: '',
      threadId: preset.threadId || null,
      parentMessageId: preset.parentMessageId || null,
    });
    setComposeOpen(true);
  };

  const handleReply = (mail) => {
    openCompose({
      recipientEmail: cleanEmail(mail.senderEmail),
      recipientName: mail.senderName,
      recipientUid: mail.senderUid,
      recipientDepartment: mail.recipientDepartment || 'helpdesk',
      subject: mail.subject?.startsWith('Re:') ? mail.subject : `Re: ${mail.subject}`,
      body: `\n\n--- On ${formatDateTime(mail.createdAt)}, ${mail.senderName} wrote ---\n${mail.body}`,
      category: mail.category || 'general',
      priority: mail.priority || 'normal',
      threadId: mail.threadId,
      parentMessageId: mail.id,
    });
  };

  const applyTemplate = (tplId) => {
    const tpl = HOSPITAL_CONFIG.mailTemplates.find((t) => t.id === tplId);
    if (!tpl) return;
    const name = compose.recipientName || 'Patient';
    setCompose((c) => ({
      ...c,
      subject: tpl.subject.replace(/\{\{tokenCode\}\}/g, 'AM-2026-XXXX').replace(/\{\{invoiceNumber\}\}/g, 'INV-2026-XXXX'),
      body: tpl.body
        .replace(/\{\{patientName\}\}/g, name)
        .replace(/\{\{doctorName\}\}/g, 'Your Attending Specialist')
        .replace(/\{\{departmentName\}\}/g, 'Aurelia Medicity')
        .replace(/\{\{tokenCode\}\}/g, 'AM-2026-XXXX')
        .replace(/\{\{invoiceNumber\}\}/g, 'INV-2026-XXXX')
        .replace(/\{\{date\}\}/g, new Date().toISOString().split('T')[0])
        .replace(/\{\{timeSlot\}\}/g, '10:30 AM'),
      category: tpl.category,
      priority: tpl.priority,
    }));
  };

  const handleSend = async (status = 'sent') => {
    if (!compose.subject.trim()) {
      toast('Please add a subject line.', 'warning');
      return;
    }
    const attachments = compose.attachmentName.trim()
      ? [{ name: compose.attachmentName.trim(), size: 'Metadata', type: 'application/pdf' }]
      : [];
    setSending(true);
    try {
      if (bulkMode && status === 'sent') {
        const targets = patients.filter((p) => p.email);
        for (const p of targets) {
          await sendMailMessage(user, {
            recipientUid: p.uid,
            recipientName: p.displayName,
            recipientEmail: cleanEmail(p.email),
            recipientDepartment: compose.recipientDepartment,
            subject: compose.subject,
            body: compose.body,
            category: compose.category,
            priority: compose.priority,
            attachments,
            status: 'sent',
          });
        }
        toast(`Bulk notification queued to ${targets.length} patients!`, 'success');
      } else {
        if (status === 'sent' && !compose.recipientEmail.trim()) {
          toast('Recipient email is required.', 'warning');
          setSending(false);
          return;
        }
        if (editingDraftId) {
          await updateOrSendMailDraft(user, editingDraftId, {
            ...compose,
            recipientEmail: cleanEmail(compose.recipientEmail),
            attachments,
            status,
          });
        } else {
          await sendMailMessage(user, {
            ...compose,
            recipientEmail: cleanEmail(compose.recipientEmail),
            attachments,
            status,
          });
        }
        toast(
          status === 'draft'
            ? 'Saved to Drafts.'
            : `Email sent to ${cleanEmail(compose.recipientEmail)} (synced to Mailbox & mail_queue).`,
          'success'
        );
      }
      setEditingDraftId(null);
      setComposeOpen(false);
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Top Action Bar */}
      <div className="card-admin rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button onClick={() => openCompose({})} className="inline-flex items-center gap-2 rounded-xl bg-brand-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-900">
            <PenSquare className="h-4 w-4 text-gold-400" /> Compose Mail
          </button>
          <button onClick={() => openCompose({ bulk: true })} className="inline-flex items-center gap-1.5 rounded-xl border border-gold-400/40 bg-gold-400/15 px-3.5 py-2.5 text-xs font-bold text-gold-600 hover:bg-gold-400/25">
            <Users className="h-4 w-4" /> Bulk Notify Patients ({patients.length})
          </button>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className={`rounded-full px-2.5 py-1 font-semibold border ${isEmailJsEnabled ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-sand text-slate-600 border-slate-200'}`}>
            {isEmailJsEnabled ? 'EmailJS SMTP Active' : 'In-App + mail_queue Active'}
          </span>
        </div>
      </div>

      {/* 3-Pane Unified Mailbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[600px]">
        {/* Folders & Dept Desks */}
        <div className="lg:col-span-3 card-admin rounded-3xl p-4 space-y-5">
          <div className="space-y-1">
            {FOLDERS.map((f) => {
              const Icon = f.icon;
              const active = folder === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setFolder(f.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    active ? 'bg-brand-900 text-white' : 'text-slate-600 hover:bg-sand hover:text-brand-900'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-gold-400' : 'text-slate-400'}`} /> {f.label}
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Department Desk Filter
            </p>
            <select
              value={deptFilter}
              onChange={(e) => {
                setFolder('inbox');
                setDeptFilter(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold text-brand-900 outline-none"
            >
              <option value="all">All Hospital Desks</option>
              {HOSPITAL_CONFIG.departmentMailboxes.map((d) => (
                <option key={d.id} value={d.id}>{d.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Thread List */}
        <div className="lg:col-span-4 card-admin rounded-3xl flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search mail threads…"
                className="w-full rounded-xl border border-slate-200 bg-ivory pl-9 pr-3 py-2 text-xs outline-none focus:border-brand-500"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filtered.map((m) => {
              const unread = !m.isRead && !m.read && m.senderUid !== user?.uid && m.status !== 'draft';
              const active = selected?.id === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => openSelect(m)}
                  className={`w-full text-left p-4 transition ${active ? 'bg-brand-50/80' : 'hover:bg-ivory'}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={`text-xs truncate ${unread ? 'font-bold text-brand-900' : 'font-semibold text-slate-700'}`}>
                      {folder === 'sent' ? `To: ${m.recipientName || m.recipientEmail}` : m.senderName}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">{timeAgo(m.createdAt)}</span>
                  </div>
                  <p className={`text-xs truncate ${unread ? 'font-bold text-brand-900' : 'text-slate-800'}`}>
                    {unread && <span className="inline-block h-2 w-2 rounded-full bg-brand-600 mr-1.5" />}
                    {m.subject}
                  </p>
                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">{m.body}</p>
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    <StatusBadge value={m.category || 'general'} />
                    {m.recipientDepartment && (
                      <span className="rounded-md bg-sand px-1.5 py-0.5 text-[10px] font-semibold text-brand-800">
                        #{m.recipientDepartment}
                      </span>
                    )}
                    {m.priority === 'urgent' || m.priority === 'high' ? <StatusBadge value={m.priority} /> : null}
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="p-10 text-center text-xs text-slate-400">No messages in this folder.</div>
            )}
          </div>
        </div>

        {/* Message Reader */}
        <div className="lg:col-span-5 card-admin rounded-3xl p-6 flex flex-col">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    <StatusBadge value={selected.category || 'general'} />
                    <StatusBadge value={selected.priority || 'normal'} />
                    {selected.recipientDepartment && (
                      <span className="rounded-full bg-sand px-2.5 py-0.5 text-[10px] font-bold text-brand-800 uppercase">
                        {selected.recipientDepartment} desk
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-xl font-semibold text-brand-900">{selected.subject}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    From <strong className="text-brand-900">{selected.senderName}</strong> &lt;{selected.senderEmail}&gt;
                    <span className="ml-1 uppercase text-[10px] font-bold text-brand-700">({selected.senderRole})</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    To: {selected.recipientEmail || 'Department Desk'} · {formatDateTime(selected.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => toggleListFlag(selected, 'starredBy')}
                    className={`rounded-lg p-1.5 hover:bg-sand ${selected.starredBy?.includes(user?.uid) ? 'text-gold-500' : 'text-slate-400'}`}
                    title="Star"
                  >
                    <Star className="h-4 w-4" fill={selected.starredBy?.includes(user?.uid) ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    onClick={() => toggleListFlag(selected, 'archivedBy')}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-sand hover:text-brand-900"
                    title="Archive"
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => toggleListFlag(selected, 'trashedBy')}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Move to Trash"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-5 whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">
                {selected.body}
              </div>

              {Array.isArray(selected.attachments) && selected.attachments.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {selected.attachments.map((att, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-ivory px-3 py-1.5 text-xs font-medium text-brand-900">
                      <Paperclip className="h-3.5 w-3.5 text-brand-600" /> {att.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                  <CheckCheck className="h-3.5 w-3.5" /> Synced with Main Website Portal
                </span>
                {selected.status === 'draft' ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        try {
                          await deleteMailDraft(selected.id);
                          setSelectedId(null);
                          toast('Draft deleted.', 'info');
                          await onDataChange?.();
                        } catch (err) {
                          toast(err.message || 'Unable to delete draft.', 'error');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Draft
                    </button>
                    <button
                      onClick={() =>
                        openCompose({
                          draftId: selected.id,
                          recipientEmail: selected.recipientEmail || '',
                          recipientName: selected.recipientName || '',
                          recipientUid: selected.recipientUid || '',
                          recipientDepartment: selected.recipientDepartment || 'helpdesk',
                          subject: selected.subject || '',
                          body: selected.body || '',
                          category: selected.category || 'general',
                          priority: selected.priority || 'normal',
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-xs font-bold text-white hover:bg-brand-900"
                    >
                      <FileEdit className="h-3.5 w-3.5" /> Edit &amp; Send Draft
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleReply(selected)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-xs font-bold text-white hover:bg-brand-900"
                  >
                    <Reply className="h-3.5 w-3.5" /> Reply
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
              Select a message to read.
            </div>
          )}
        </div>
      </div>

      {/* Compose / Reply Modal */}
      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title={bulkMode ? `Bulk Notification (${patients.length} Patients)` : 'Compose / Reply Mail'}
        subtitle="Emails are stored lowercase, tagged with senderRole, synced to mail_messages, and queued in mail_queue."
        size="lg"
        footer={
          <>
            {!bulkMode && (
              <button onClick={() => handleSend('draft')} disabled={sending} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-sand">
                Save Draft
              </button>
            )}
            <button onClick={() => handleSend('sent')} disabled={sending} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-5 py-2 text-xs font-bold text-white hover:bg-brand-900 disabled:opacity-50">
              <Send className="h-3.5 w-3.5" /> {sending ? 'Sending…' : bulkMode ? 'Send Bulk Broadcast' : 'Send Email'}
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          {/* Quick Templates */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gold-600 mr-1">
              <Sparkles className="h-3 w-3" /> Templates:
            </span>
            {HOSPITAL_CONFIG.mailTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-800 hover:bg-brand-100"
              >
                {tpl.label}
              </button>
            ))}
          </div>

          {!bulkMode && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Recipient Email</label>
                <input
                  type="email"
                  list="patient-emails"
                  value={compose.recipientEmail}
                  onChange={(e) => {
                    const email = e.target.value;
                    const match = patients.find((p) => cleanEmail(p.email) === cleanEmail(email));
                    setCompose((c) => ({
                      ...c,
                      recipientEmail: email,
                      recipientUid: match?.uid || c.recipientUid,
                      recipientName: match?.displayName || c.recipientName,
                    }));
                  }}
                  placeholder="patient@example.com"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm"
                />
                <datalist id="patient-emails">
                  {patients.map((p) => <option key={p.uid} value={p.email}>{p.displayName}</option>)}
                </datalist>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">From Department Desk</label>
                <select
                  value={compose.recipientDepartment}
                  onChange={(e) => setCompose((c) => ({ ...c, recipientDepartment: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm"
                >
                  {HOSPITAL_CONFIG.departmentMailboxes.map((d) => (
                    <option key={d.id} value={d.id}>{d.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <input
            placeholder="Subject line"
            value={compose.subject}
            onChange={(e) => setCompose((c) => ({ ...c, subject: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm font-medium"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={compose.category} onChange={(e) => setCompose((c) => ({ ...c, category: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold">
              {MAIL_CATEGORIES.map((c) => <option key={c} value={c}>Category: {c}</option>)}
            </select>
            <select value={compose.priority} onChange={(e) => setCompose((c) => ({ ...c, priority: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold">
              <option value="normal">Priority: Normal</option>
              <option value="high">Priority: High</option>
              <option value="urgent">Priority: Urgent</option>
            </select>
            <input
              placeholder="Attachment filename (opt)"
              value={compose.attachmentName}
              onChange={(e) => setCompose((c) => ({ ...c, attachmentName: e.target.value }))}
              className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs"
            />
          </div>

          <textarea
            rows={7}
            placeholder="Write your message..."
            value={compose.body}
            onChange={(e) => setCompose((c) => ({ ...c, body: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-ivory px-3.5 py-2.5 text-sm leading-relaxed"
          />
        </div>
      </Modal>
    </div>
  );
}
