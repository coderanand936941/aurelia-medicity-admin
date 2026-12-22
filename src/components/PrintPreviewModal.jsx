import React from 'react';
import { Printer, X } from 'lucide-react';
import { HOSPITAL_CONFIG } from '../config/hospitalConfig';
import { formatDate, formatINR } from '../utils/format';

export default function PrintPreviewModal({ open, onClose, type, data }) {
  if (!open || !data) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 backdrop-blur-sm p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-elevated">
        <div className="no-print flex items-center justify-between border-b border-slate-100 bg-ivory px-6 py-4">
          <h3 className="font-display text-lg font-semibold text-brand-900">
            {type === 'invoice' ? 'Official Invoice Receipt' : 'Clinical Record Preview'}
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-900"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
            <button onClick={onClose} className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="print-area flex-1 overflow-y-auto p-8 bg-white text-brand-900">
          {/* Letterhead */}
          <div className="flex items-start justify-between border-b-2 border-brand-800 pb-5 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-brand-900">{HOSPITAL_CONFIG.name}</h2>
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-600 mt-0.5">
                {HOSPITAL_CONFIG.tagline}
              </p>
              <p className="text-[11px] text-slate-500 mt-1.5">{HOSPITAL_CONFIG.address}</p>
              <p className="text-[11px] text-slate-500">
                Ph: {HOSPITAL_CONFIG.receptionPhone} · Emergency: {HOSPITAL_CONFIG.emergencyPhone}
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block rounded-lg bg-brand-50 border border-brand-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-800">
                {type === 'invoice' ? data.status?.replace('_', ' ') : (data.type || 'record').replace('_', ' ')}
              </span>
              <p className="mt-2 text-xs font-bold text-brand-900">
                {type === 'invoice' ? data.invoiceNumber : formatDate(data.date)}
              </p>
            </div>
          </div>

          {type === 'invoice' ? (
            <>
              <div className="grid grid-cols-2 gap-4 rounded-2xl bg-ivory p-4 border border-slate-100 mb-6 text-xs">
                <div>
                  <p className="text-slate-400 uppercase font-bold text-[10px]">Billed To</p>
                  <p className="font-bold text-sm text-brand-900 mt-0.5">{data.patientName}</p>
                  <p className="text-slate-600">{data.patientEmail || '—'}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 uppercase font-bold text-[10px]">Due / Payment Info</p>
                  <p className="font-semibold text-brand-900 mt-0.5">Due: {formatDate(data.dueDate)}</p>
                  <p className="text-slate-600">
                    {data.paymentMethod ? `${data.paymentMethod} · ${data.paymentReference || 'Verified'}` : 'Pending Settlement'}
                  </p>
                </div>
              </div>

              <table className="w-full text-sm border-collapse mb-6">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-2">Description</th>
                    <th className="py-2 text-center">Qty</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.items || []).map((it, idx) => (
                    <tr key={idx} className="border-b border-slate-100">
                      <td className="py-3 font-medium">{it.name || it.description}</td>
                      <td className="py-3 text-center">{it.qty || 1}</td>
                      <td className="py-3 text-right font-semibold">{formatINR((Number(it.qty) || 1) * (Number(it.amount) || 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatINR(data.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax / GST</span>
                  <span>{formatINR(data.tax || 0)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>− {formatINR(data.discount || 0)}</span>
                </div>
                <div className="flex justify-between border-t-2 border-brand-800 pt-2 text-base font-bold text-brand-900">
                  <span>Total Amount</span>
                  <span>{formatINR(data.total)}</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 rounded-2xl bg-ivory p-4 border border-slate-100 mb-6 text-xs">
                <div>
                  <p className="text-slate-400 uppercase font-bold text-[10px]">Patient</p>
                  <p className="font-bold text-sm mt-0.5">{data.patientName || data.patientUid}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 uppercase font-bold text-[10px]">Attending Doctor</p>
                  <p className="font-bold text-sm mt-0.5">{data.doctorName}</p>
                  <p className="text-slate-600">{data.departmentName}</p>
                </div>
              </div>
              <h3 className="font-display text-xl font-semibold mb-2">{data.title}</h3>
              {data.summary && <p className="text-sm text-slate-600 mb-5 leading-relaxed">{data.summary}</p>}
              {data.type === 'prescription' ? (
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-[11px] uppercase text-slate-500">
                      <th className="py-2">Medicine</th>
                      <th className="py-2">Dosage</th>
                      <th className="py-2">Frequency</th>
                      <th className="py-2">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.items || []).map((m, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="py-2.5 font-semibold">{m.medicine}</td>
                        <td className="py-2.5">{m.dosage}</td>
                        <td className="py-2.5">{m.frequency}</td>
                        <td className="py-2.5">{m.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-[11px] uppercase text-slate-500">
                      <th className="py-2">Parameter</th>
                      <th className="py-2">Result</th>
                      <th className="py-2">Ref. Range</th>
                      <th className="py-2">Flag</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.items || []).map((r, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="py-2.5 font-medium">{r.label}</td>
                        <td className="py-2.5 font-bold">{r.value} {r.unit}</td>
                        <td className="py-2.5 text-slate-500">{r.range}</td>
                        <td className="py-2.5 font-semibold">{r.flag}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          <p className="mt-10 pt-4 border-t border-slate-100 text-[10px] text-slate-400 text-center">
            Electronically generated by Aurelia Medicity Command Portal · {HOSPITAL_CONFIG.accreditations.join(' · ')}
          </p>
        </div>
      </div>
    </div>
  );
}
