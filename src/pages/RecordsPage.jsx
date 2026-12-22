import React, { useState } from 'react';
import { FilePlus2, FlaskConical, Pill, Plus, Trash2, Printer, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { publishMedicalRecord } from '../services/dataService';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import PrintPreviewModal from '../components/PrintPreviewModal';
import { formatDate, todayISO } from '../utils/format';

export default function RecordsPage({ data, onDataChange }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { medicalRecords = [], users = [], doctors = [], departments = [] } = data;
  const patients = users.filter((u) => u.role === 'patient');

  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    patientUid: '',
    patientName: '',
    patientEmail: '',
    doctorId: '',
    type: 'lab_report',
    title: '',
    date: todayISO(),
    followUpDate: '',
    diagnosis: '',
    summary: '',
    fileUrl: '',
    notifyPatient: true,
    labItems: [{ label: '', value: '', unit: '', range: '', flag: 'Normal' }],
    rxItems: [{ medicine: '', dosage: '', frequency: '', duration: '' }],
  });

  const openPublisher = (presetType = 'lab_report') => {
    const p = patients[0] || {};
    const d = doctors[0] || {};
    setForm({
      patientUid: p.uid || '',
      patientName: p.displayName || '',
      patientEmail: p.email || '',
      doctorId: d.id || '',
      type: presetType,
      title: '',
      date: todayISO(),
      followUpDate: '',
      diagnosis: '',
      summary: '',
      fileUrl: '',
      notifyPatient: true,
      labItems: [{ label: 'HbA1c', value: '5.4', unit: '%', range: '< 5.7', flag: 'Normal' }],
      rxItems: [{ medicine: '', dosage: '1 Tablet', frequency: 'Once Daily', duration: '14 Days' }],
    });
    setOpen(true);
  };

  const handlePatientSelect = (uid) => {
    const p = users.find((u) => u.uid === uid);
    setForm((f) => ({
      ...f,
      patientUid: uid,
      patientName: p?.displayName || f.patientName,
      patientEmail: p?.email || f.patientEmail,
    }));
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!form.patientUid.trim() || !form.title.trim()) {
      toast('Patient UID and Report Title are required.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const docObj = doctors.find((d) => d.id === form.doctorId);
      const dept = departments.find((d) => d.id === docObj?.departmentId);
      const items =
        form.type === 'prescription'
          ? form.rxItems.filter((r) => r.medicine.trim())
          : form.labItems.filter((l) => l.label.trim());

      await publishMedicalRecord(
        user,
        {
          patientUid: form.patientUid,
          patientName: form.patientName,
          doctorId: form.doctorId || user.doctorId || 'doc-admin',
          doctorName: docObj?.name || user.displayName,
          departmentId: docObj?.departmentId || user.departmentId || 'diagnostics',
          departmentName: dept?.name || 'Diagnostics & Lab',
          type: form.type,
          title: form.title,
          date: form.date,
          followUpDate: form.followUpDate || null,
          diagnosis: form.diagnosis || '',
          summary: form.summary,
          fileUrl: form.fileUrl || null,
          items,
          status: 'final',
        },
        { notifyPatient: form.notifyPatient, patientEmail: form.patientEmail }
      );
      toast(`Published "${form.title}"${form.notifyPatient ? ' & notified patient via Mailbox!' : '!'}`, 'success');
      setOpen(false);
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to publish record.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="card-admin rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-brand-900">Medical Records &amp; Lab / Rx Publisher</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Structured reports &amp; prescriptions appear instantly in the patient’s Main Website Portal with auto-email alert.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => openPublisher('lab_report')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-xs font-bold text-white hover:bg-brand-900"
          >
            <FlaskConical className="h-4 w-4 text-gold-400" /> Publish Lab Report
          </button>
          <button
            onClick={() => openPublisher('prescription')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-800/20 bg-brand-50 px-4 py-2 text-xs font-bold text-brand-900 hover:bg-brand-100"
          >
            <Pill className="h-4 w-4" /> Write Prescription
          </button>
        </div>
      </div>

      {/* Records List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {medicalRecords.map((rec) => (
          <div key={rec.id} className="card-admin rounded-3xl p-5 flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <StatusBadge value={rec.type === 'prescription' ? 'confirmed' : 'info'} label={(rec.type || 'record').replace('_', ' ')} />
                  <StatusBadge value={rec.status || 'final'} />
                  <span className="text-[11px] text-slate-400">{formatDate(rec.date)}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-brand-900">{rec.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Patient: <strong className="text-brand-900">{rec.patientName || rec.patientUid}</strong> · {rec.doctorName}
                </p>
              </div>
              <button
                onClick={() => setPreview(rec)}
                className="rounded-xl border border-slate-200 p-2 text-brand-900 hover:bg-sand shrink-0"
                title="Preview & Print"
              >
                <Printer className="h-4 w-4" />
              </button>
            </div>
            {rec.summary && <p className="mt-3 text-xs text-slate-600 leading-relaxed">{rec.summary}</p>}
            {Array.isArray(rec.items) && rec.items.length > 0 && (
              <div className="mt-3 rounded-2xl bg-ivory border border-slate-100 p-3 space-y-1.5">
                {rec.items.slice(0, 4).map((it, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-brand-900">{it.medicine || it.label}</span>
                    <span className="text-slate-600">
                      {it.medicine ? `${it.dosage} · ${it.frequency}` : `${it.value} ${it.unit} (${it.flag})`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        {medicalRecords.length === 0 && (
          <div className="lg:col-span-2 card-admin rounded-3xl p-12 text-center text-sm text-slate-500">
            No medical records published yet.
          </div>
        )}
      </div>

      {/* Publisher Modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={form.type === 'prescription' ? 'Publish Structured Prescription' : 'Publish Structured Lab Report'}
        subtitle="Writes directly to `medical_records` (strictly validated against firestore.rules)."
        size="xl"
        footer={
          <>
            <button onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
            <button onClick={handlePublish} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-5 py-2 text-xs font-bold text-white hover:bg-brand-900 disabled:opacity-50">
              <FilePlus2 className="h-4 w-4" /> {saving ? 'Publishing…' : 'Publish to Patient Portal'}
            </button>
          </>
        }
      >
        <form onSubmit={handlePublish} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Select Patient</label>
              <select
                value={form.patientUid}
                onChange={(e) => handlePatientSelect(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm"
              >
                <option value="">Choose patient…</option>
                {patients.map((p) => (
                  <option key={p.uid} value={p.uid}>{p.displayName} ({p.email})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Record Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm"
              >
                <option value="lab_report">Lab Report</option>
                <option value="prescription">Prescription</option>
                <option value="imaging">Imaging Summary</option>
                <option value="discharge_summary">Discharge Summary</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Date</label>
              <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Report / Rx Title</label>
              <input required placeholder="e.g. Complete Blood Count & Lipid Panel" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Signing Doctor</label>
              <select value={form.doctorId} onChange={(e) => setForm((f) => ({ ...f, doctorId: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm">
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>

          <textarea
            rows={2}
            placeholder="Clinical summary & interpretation..."
            value={form.summary}
            onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input placeholder="Diagnosis (optional)" value={form.diagnosis} onChange={(e) => setForm((f) => ({ ...f, diagnosis: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs" />
            <input type="date" title="Follow-up date" value={form.followUpDate} onChange={(e) => setForm((f) => ({ ...f, followUpDate: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs" />
            <input type="url" placeholder="PDF Report URL (https://...)" value={form.fileUrl} onChange={(e) => setForm((f) => ({ ...f, fileUrl: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-xs" />
          </div>

          {/* Structured Items Builder */}
          {form.type === 'prescription' ? (
            <div className="space-y-2 rounded-2xl bg-ivory border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-800">Prescription Medications</p>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, rxItems: [...f.rxItems, { medicine: '', dosage: '', frequency: '', duration: '' }] }))}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Row
                </button>
              </div>
              {form.rxItems.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input placeholder="Medicine" value={row.medicine} onChange={(e) => { const copy = [...form.rxItems]; copy[idx].medicine = e.target.value; setForm((f) => ({ ...f, rxItems: copy })); }} className="col-span-4 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  <input placeholder="Dosage" value={row.dosage} onChange={(e) => { const copy = [...form.rxItems]; copy[idx].dosage = e.target.value; setForm((f) => ({ ...f, rxItems: copy })); }} className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  <input placeholder="Frequency" value={row.frequency} onChange={(e) => { const copy = [...form.rxItems]; copy[idx].frequency = e.target.value; setForm((f) => ({ ...f, rxItems: copy })); }} className="col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  <input placeholder="Duration" value={row.duration} onChange={(e) => { const copy = [...form.rxItems]; copy[idx].duration = e.target.value; setForm((f) => ({ ...f, rxItems: copy })); }} className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  <button type="button" onClick={() => setForm((f) => ({ ...f, rxItems: f.rxItems.filter((_, i) => i !== idx) }))} className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2 rounded-2xl bg-ivory border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-800">Lab / Diagnostic Parameters</p>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, labItems: [...f.labItems, { label: '', value: '', unit: '', range: '', flag: 'Normal' }] }))}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Parameter
                </button>
              </div>
              {form.labItems.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input placeholder="Parameter" value={row.label} onChange={(e) => { const copy = [...form.labItems]; copy[idx].label = e.target.value; setForm((f) => ({ ...f, labItems: copy })); }} className="col-span-4 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  <input placeholder="Value" value={row.value} onChange={(e) => { const copy = [...form.labItems]; copy[idx].value = e.target.value; setForm((f) => ({ ...f, labItems: copy })); }} className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  <input placeholder="Unit" value={row.unit} onChange={(e) => { const copy = [...form.labItems]; copy[idx].unit = e.target.value; setForm((f) => ({ ...f, unit: e.target.value })); }} className="col-span-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs" />
                  <input placeholder="Ref Range" value={row.range} onChange={(e) => { const copy = [...form.labItems]; copy[idx].range = e.target.value; setForm((f) => ({ ...f, labItems: copy })); }} className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  <select value={row.flag} onChange={(e) => { const copy = [...form.labItems]; copy[idx].flag = e.target.value; setForm((f) => ({ ...f, labItems: copy })); }} className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs">
                    <option>Normal</option>
                    <option>Low</option>
                    <option>High</option>
                    <option>Critical</option>
                  </select>
                  <button type="button" onClick={() => setForm((f) => ({ ...f, labItems: f.labItems.filter((_, i) => i !== idx) }))} className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <label className="flex items-center gap-2 rounded-xl bg-brand-50/70 border border-brand-200 px-3.5 py-2.5 text-xs font-semibold text-brand-900 cursor-pointer">
            <input type="checkbox" checked={form.notifyPatient} onChange={(e) => setForm((f) => ({ ...f, notifyPatient: e.target.checked }))} />
            <Mail className="h-3.5 w-3.5 text-brand-700" /> Auto-notify patient in Unified Mailbox &amp; mail_queue
          </label>
        </form>
      </Modal>

      <PrintPreviewModal open={Boolean(preview)} onClose={() => setPreview(null)} type="record" data={preview} />
    </div>
  );
}
