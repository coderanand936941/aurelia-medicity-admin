import React, { useState } from 'react';
import {
  Plus,
  CheckCircle2,
  Printer,
  RotateCcw,
  Trash2,
  ReceiptIndianRupee,
  PackageCheck,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createInvoice, updateInvoiceStatus, updatePackageBookingStatus } from '../services/dataService';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import PrintPreviewModal from '../components/PrintPreviewModal';
import { formatDate, formatINR, offsetDateISO } from '../utils/format';

export default function BillingPage({ data, onDataChange }) {
  const { user, isStaffOrAdmin } = useAuth();
  const { toast } = useToast();
  const { invoices = [], packageBookings = [], users = [] } = data;
  const patients = users.filter((u) => u.role === 'patient');

  const [tab, setTab] = useState('invoices');
  const [createOpen, setCreateOpen] = useState(false);
  const [printInv, setPrintInv] = useState(null);
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [verifyForm, setVerifyForm] = useState({ status: 'paid', paymentMethod: 'UPI', paymentReference: '' });
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    patientUid: '',
    patientName: '',
    patientEmail: '',
    description: '',
    dueDate: offsetDateISO(2),
    tax: 0,
    discount: 0,
    items: [{ name: 'OPD Consultation', qty: 1, amount: 1200 }],
  });

  const openNew = () => {
    const p = patients[0] || {};
    setForm({
      patientUid: p.uid || '',
      patientName: p.displayName || '',
      patientEmail: p.email || '',
      description: '',
      dueDate: offsetDateISO(2),
      tax: 0,
      discount: 0,
      items: [{ name: 'OPD Consultation', qty: 1, amount: 1200 }],
    });
    setCreateOpen(true);
  };

  const subtotal = form.items.reduce((s, it) => s + (Number(it.qty) || 1) * (Number(it.amount) || 0), 0);
  const previewTotal = Math.max(0, subtotal + (Number(form.tax) || 0) - (Number(form.discount) || 0));

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.patientUid) {
      toast('Please select a patient.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await createInvoice(user, {
        ...form,
        items: form.items.filter((i) => i.name.trim()),
      });
      toast('Itemized invoice created.', 'success');
      setCreateOpen(false);
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to create invoice.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (inv, status, extra = {}) => {
    try {
      await updateInvoiceStatus(user, inv, status, extra);
      toast(`Invoice ${inv.invoiceNumber} marked '${status}'${status === 'paid' ? ' & receipt sent!' : '.'}`, 'success');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Update failed.', 'error');
    }
  };

  const openVerify = (inv, defaultStatus = 'paid') => {
    setVerifyTarget(inv);
    setVerifyForm({
      status: defaultStatus,
      paymentMethod: inv.paymentMethod || 'UPI / Online',
      paymentReference: inv.paymentReference || '',
    });
  };

  const submitVerify = async () => {
    if (!verifyTarget) return;
    setSaving(true);
    try {
      await handleVerify(verifyTarget, verifyForm.status, {
        paymentMethod: verifyForm.paymentMethod,
        paymentReference: verifyForm.paymentReference,
      });
      setVerifyTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const handleBookingUpdate = async (booking, status, paymentStatus) => {
    try {
      await updatePackageBookingStatus(user, booking, status, paymentStatus);
      toast(`Package booking for ${booking.patientName} → ${status}.`, 'success');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Update failed.', 'error');
    }
  };

  const collected = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + (Number(i.total) || 0), 0);
  const pendingVerif = invoices.filter((i) => i.status === 'pending_verification').length;
  const outstanding = invoices
    .filter((i) => ['unpaid', 'pending_verification', 'overdue'].includes(i.status))
    .reduce((s, i) => s + (Number(i.total) || 0), 0);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-admin rounded-3xl p-5">
          <p className="text-xs font-semibold text-slate-500">Verified Revenue (Paid)</p>
          <p className="font-display text-3xl font-semibold text-emerald-700 mt-1">{formatINR(collected)}</p>
        </div>
        <div className="card-admin rounded-3xl p-5">
          <p className="text-xs font-semibold text-slate-500">Pending TPA / UPI Verification</p>
          <p className="font-display text-3xl font-semibold text-sky-700 mt-1">{pendingVerif}</p>
        </div>
        <div className="card-admin rounded-3xl p-5">
          <p className="text-xs font-semibold text-slate-500">Outstanding Receivables</p>
          <p className="font-display text-3xl font-semibold text-gold-600 mt-1">{formatINR(outstanding)}</p>
        </div>
      </div>

      {/* Tabs + Create */}
      <div className="flex flex-wrap items-center justify-between gap-3 card-admin rounded-3xl p-4">
        <div className="flex rounded-xl bg-sand p-1">
          <button
            onClick={() => setTab('invoices')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold ${
              tab === 'invoices' ? 'bg-white text-brand-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <ReceiptIndianRupee className="h-3.5 w-3.5" /> Invoices ({invoices.length})
          </button>
          <button
            onClick={() => setTab('packages')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold ${
              tab === 'packages' ? 'bg-white text-brand-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <PackageCheck className="h-3.5 w-3.5" /> Package Bookings ({packageBookings.length})
          </button>
        </div>

        {isStaffOrAdmin && tab === 'invoices' && (
          <button onClick={openNew} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-xs font-bold text-white hover:bg-brand-900">
            <Plus className="h-4 w-4" /> Create Invoice
          </button>
        )}
      </div>

      {tab === 'invoices' ? (
        <div className="card-admin rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-slate-100 bg-ivory text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Invoice #</th>
                  <th className="px-4 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">Amount &amp; Due</th>
                  <th className="px-4 py-3.5">Payment Ref</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-ivory/70">
                    <td className="px-5 py-4">
                      <span className="font-mono text-xs font-bold text-brand-900">{inv.invoiceNumber || inv.id}</span>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1 max-w-[210px]">{inv.description}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-brand-900">{inv.patientName}</p>
                      <p className="text-xs text-slate-500">{inv.patientEmail}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-bold text-brand-900">{formatINR(inv.total)}</p>
                      <p className="text-[11px] text-slate-500">Due {formatDate(inv.dueDate)}</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      {inv.paymentReference ? (
                        <div>
                          <p className="font-mono font-bold text-sky-800">{inv.paymentReference}</p>
                          <p className="text-[11px] text-slate-500">{inv.paymentMethod || 'Online'}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Not submitted</span>
                      )}
                    </td>
                    <td className="px-4 py-4"><StatusBadge value={inv.status} /></td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {isStaffOrAdmin && ['unpaid', 'pending_verification', 'overdue'].includes(inv.status) && (
                          <button
                            onClick={() => openVerify(inv, 'paid')}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verify Paid
                          </button>
                        )}
                        {isStaffOrAdmin && inv.status === 'paid' && (
                          <button
                            onClick={() => openVerify(inv, 'refunded')}
                            className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-[11px] font-bold text-purple-800 hover:bg-purple-100"
                          >
                            <RotateCcw className="h-3 w-3" /> Refund
                          </button>
                        )}
                        <button
                          onClick={() => setPrintInv(inv)}
                          className="rounded-xl border border-slate-200 bg-white p-1.5 text-brand-900 hover:bg-sand"
                          title="Print Receipt"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {packageBookings.map((b) => (
            <div key={b.id} className="card-admin rounded-3xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-brand-900">{b.packageName}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {b.patientName} · {b.patientEmail} · {b.patientPhone}
                  </p>
                </div>
                <StatusBadge value={b.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                <span className="rounded-lg bg-ivory border border-slate-100 px-2.5 py-1">Preferred: {formatDate(b.preferredDate)}</span>
                <span className="rounded-lg bg-ivory border border-slate-100 px-2.5 py-1 font-bold text-brand-900">{formatINR(b.price)}</span>
                <StatusBadge value={b.paymentStatus || 'unpaid'} />
              </div>
              {b.notes && <p className="mt-2.5 text-xs text-slate-500 italic">“{b.notes}”</p>}
              {isStaffOrAdmin && b.status !== 'completed' && b.status !== 'cancelled' && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex gap-2">
                  {b.status === 'pending' && (
                    <button onClick={() => handleBookingUpdate(b, 'confirmed', b.paymentStatus)} className="rounded-xl bg-brand-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-brand-900">
                      Confirm Slot
                    </button>
                  )}
                  <button onClick={() => handleBookingUpdate(b, 'completed', 'paid')} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> Complete &amp; Mark Paid
                  </button>
                  <button onClick={() => handleBookingUpdate(b, 'cancelled', b.paymentStatus)} className="ml-auto rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-sand">
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Itemized Invoice"
        size="lg"
        footer={
          <>
            <button onClick={() => setCreateOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
            <button onClick={handleCreate} disabled={saving} className="rounded-xl bg-brand-800 px-5 py-2 text-xs font-bold text-white hover:bg-brand-900 disabled:opacity-50">
              {saving ? 'Creating…' : `Issue Invoice (${formatINR(previewTotal)})`}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Patient</label>
              <select
                value={form.patientUid}
                onChange={(e) => {
                  const p = users.find((u) => u.uid === e.target.value);
                  setForm((f) => ({ ...f, patientUid: e.target.value, patientName: p?.displayName || '', patientEmail: p?.email || '' }));
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm"
              >
                <option value="">Select patient…</option>
                {patients.map((p) => <option key={p.uid} value={p.uid}>{p.displayName} ({p.email})</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Due Date</label>
              <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
            </div>
          </div>
          <input placeholder="Summary description (e.g. Cardiology OPD + ECG)" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />

          <div className="rounded-2xl bg-ivory border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-800">Line Items</span>
              <button type="button" onClick={() => setForm((f) => ({ ...f, items: [...f.items, { name: '', qty: 1, amount: 0 }] }))} className="text-xs font-bold text-brand-700 hover:underline">+ Add Item</button>
            </div>
            {form.items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input placeholder="Service / Charge" value={it.name} onChange={(e) => { const c = [...form.items]; c[idx].name = e.target.value; setForm((f) => ({ ...f, items: c })); }} className="col-span-6 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <input type="number" min={1} placeholder="Qty" value={it.qty} onChange={(e) => { const c = [...form.items]; c[idx].qty = e.target.value; setForm((f) => ({ ...f, items: c })); }} className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <input type="number" min={0} placeholder="Unit ₹" value={it.amount} onChange={(e) => { const c = [...form.items]; c[idx].amount = e.target.value; setForm((f) => ({ ...f, items: c })); }} className="col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <button type="button" onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))} className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-600">Tax / GST (₹)</label>
              <input type="number" min={0} value={form.tax} onChange={(e) => setForm((f) => ({ ...f, tax: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="font-semibold text-slate-600">Discount (₹)</label>
              <input type="number" min={0} value={form.discount} onChange={(e) => setForm((f) => ({ ...f, discount: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
            </div>
            <div className="rounded-xl bg-brand-900 text-white p-3 flex flex-col justify-center">
              <span className="text-[10px] uppercase tracking-wider text-brand-200">Grand Total</span>
              <span className="font-display text-xl font-semibold text-gold-400">{formatINR(previewTotal)}</span>
            </div>
          </div>
        </form>
      </Modal>

      {/* Verify / Refund Payment Modal */}
      <Modal
        open={Boolean(verifyTarget)}
        onClose={() => setVerifyTarget(null)}
        title={`Update Invoice ${verifyTarget?.invoiceNumber || ''}`}
        subtitle={verifyTarget ? `${verifyTarget.patientName} · ${formatINR(verifyTarget.total)}` : ''}
        footer={
          <>
            <button onClick={() => setVerifyTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
            <button onClick={submitVerify} disabled={saving} className="rounded-xl bg-brand-800 px-5 py-2 text-xs font-bold text-white hover:bg-brand-900 disabled:opacity-50">
              {saving ? 'Updating…' : 'Confirm & Log Audit'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">New Status</label>
            <select
              value={verifyForm.status}
              onChange={(e) => setVerifyForm((f) => ({ ...f, status: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm"
            >
              {['paid', 'refunded', 'waived', 'pending_verification', 'unpaid'].map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Payment Method</label>
            <input
              value={verifyForm.paymentMethod}
              onChange={(e) => setVerifyForm((f) => ({ ...f, paymentMethod: e.target.value }))}
              placeholder="e.g. UPI, Card, NEFT, Cashless TPA"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Transaction / TPA Reference</label>
            <input
              value={verifyForm.paymentReference}
              onChange={(e) => setVerifyForm((f) => ({ ...f, paymentReference: e.target.value }))}
              placeholder="e.g. UPI4829103849 / TPA-CLM-8821"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
      </Modal>

      <PrintPreviewModal open={Boolean(printInv)} onClose={() => setPrintInv(null)} type="invoice" data={printInv} />
    </div>
  );
}
