import React, { useMemo, useState } from 'react';
import { Search, ShieldCheck, Save, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateUserRole } from '../services/dataService';
import StatusBadge from '../components/StatusBadge';
import { getInitials } from '../utils/format';

export default function UsersPage({ data, onDataChange }) {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const { users = [], departments = [] } = data;

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [edits, setEdits] = useState({});
  const [savingUid, setSavingUid] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (q) {
        const hay = `${u.displayName || ''} ${u.email || ''} ${u.uid || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter]);

  if (!isAdmin) {
    return (
      <div className="card-admin rounded-3xl p-12 text-center">
        <Lock className="h-10 w-10 text-amber-500 mx-auto mb-3" />
        <h2 className="font-display text-2xl font-semibold text-brand-900">Admin Privileges Required</h2>
        <p className="text-sm text-slate-600 mt-2">
          User role assignment and department mapping are restricted exclusively to <code className="font-mono">admin</code> accounts per <code className="font-mono">firestore.rules</code>.
        </p>
      </div>
    );
  }

  const getDraft = (u) => ({
    role: edits[u.uid]?.role ?? u.role,
    departmentId: edits[u.uid]?.departmentId ?? u.departmentId ?? '',
  });

  const handleSave = async (u) => {
    const d = getDraft(u);
    setSavingUid(u.uid);
    try {
      await updateUserRole(user, u, { role: d.role, departmentId: d.departmentId || null });
      toast(`Updated ${u.email} → role '${d.role}'. Logged to audit_logs.`, 'success');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to update user role.', 'error');
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="card-admin rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-900 text-gold-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-brand-900">User &amp; Role Management (Admin Only)</h2>
            <p className="text-xs text-slate-500">Promote or assign clinical staff roles &amp; departments safely. All changes write to immutable audit_logs.</p>
          </div>
        </div>
      </div>

      <div className="card-admin rounded-3xl p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search registered user by email, name, or UID…"
            className="w-full rounded-xl border border-slate-200 bg-ivory pl-10 pr-4 py-2 text-sm outline-none focus:border-brand-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs font-semibold"
        >
          <option value="">All Roles</option>
          <option value="admin">admin</option>
          <option value="staff">staff</option>
          <option value="doctor">doctor</option>
          <option value="patient">patient</option>
        </select>
      </div>

      <div className="card-admin rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-100 bg-ivory text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">User</th>
                <th className="px-4 py-3.5">Current Role</th>
                <th className="px-4 py-3.5">Assign Role</th>
                <th className="px-4 py-3.5">Department Mapping</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((u) => {
                const d = getDraft(u);
                const dirty = d.role !== u.role || (d.departmentId || '') !== (u.departmentId || '');
                return (
                  <tr key={u.uid} className="hover:bg-ivory/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800 shrink-0">
                          {getInitials(u.displayName)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-brand-900 truncate">{u.displayName}</p>
                          <p className="text-xs text-slate-500 truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5"><StatusBadge value={u.role} className="uppercase" /></td>
                    <td className="px-4 py-3.5">
                      <select
                        value={d.role}
                        onChange={(e) => setEdits((p) => ({ ...p, [u.uid]: { ...d, role: e.target.value } }))}
                        className="rounded-xl border border-slate-200 bg-ivory px-3 py-1.5 text-xs font-semibold"
                      >
                        <option value="patient">patient</option>
                        <option value="doctor">doctor</option>
                        <option value="staff">staff</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={d.departmentId}
                        onChange={(e) => setEdits((p) => ({ ...p, [u.uid]: { ...d, departmentId: e.target.value } }))}
                        className="rounded-xl border border-slate-200 bg-ivory px-3 py-1.5 text-xs font-semibold"
                      >
                        <option value="">None</option>
                        <option value="admin">admin</option>
                        <option value="helpdesk">helpdesk</option>
                        <option value="billing">billing</option>
                        <option value="diagnostics">diagnostics</option>
                        {departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleSave(u)}
                        disabled={!dirty || savingUid === u.uid}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-900 disabled:opacity-40"
                      >
                        <Save className="h-3.5 w-3.5" /> {savingUid === u.uid ? 'Saving…' : 'Apply'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
