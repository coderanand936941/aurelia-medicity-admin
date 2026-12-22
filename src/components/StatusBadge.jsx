import React from 'react';
import { humanize } from '../utils/format';

const TONES = {
  // General & appointments
  confirmed: 'bg-brand-50 text-brand-800 border-brand-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'checked-in': 'bg-sky-50 text-sky-800 border-sky-200',
  checked_in: 'bg-sky-50 text-sky-800 border-sky-200',
  'in-consultation': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  in_progress: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  'no-show': 'bg-rose-50 text-rose-800 border-rose-200',
  no_show: 'bg-rose-50 text-rose-800 border-rose-200',

  // Payment / Billing
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  unpaid: 'bg-amber-50 text-amber-800 border-amber-200',
  pending_verification: 'bg-sky-50 text-sky-800 border-sky-200',
  overdue: 'bg-red-50 text-red-800 border-red-200',
  refunded: 'bg-purple-50 text-purple-800 border-purple-200',
  waived: 'bg-slate-100 text-slate-700 border-slate-200',

  // Emergency severity & status
  critical: 'bg-red-600 text-white border-red-700',
  urgent: 'bg-amber-500 text-white border-amber-600',
  standard: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  requested: 'bg-red-50 text-red-800 border-red-200',
  acknowledged: 'bg-amber-50 text-amber-800 border-amber-200',
  dispatched: 'bg-sky-50 text-sky-800 border-sky-200',
  en_route: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  arrived: 'bg-teal-50 text-teal-800 border-teal-200',
  resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',

  // Roles
  admin: 'bg-brand-900 text-gold-400 border-brand-800',
  staff: 'bg-brand-50 text-brand-800 border-brand-200',
  doctor: 'bg-sky-50 text-sky-900 border-sky-200',
  patient: 'bg-sand text-slate-700 border-slate-200',

  // Doctor availability
  available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  in_surgery: 'bg-rose-50 text-rose-800 border-rose-200',
  busy: 'bg-amber-50 text-amber-800 border-amber-200',
  on_leave: 'bg-slate-100 text-slate-600 border-slate-200',
  off_duty: 'bg-slate-100 text-slate-500 border-slate-200',

  // Inquiries & misc
  new: 'bg-red-50 text-red-700 border-red-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
  high: 'bg-amber-50 text-amber-800 border-amber-200',
  normal: 'bg-sand text-slate-700 border-slate-200',
  low: 'bg-slate-50 text-slate-500 border-slate-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  info: 'bg-brand-50 text-brand-800 border-brand-200',
  event: 'bg-gold-400/15 text-gold-600 border-gold-400/40',
  maintenance: 'bg-slate-100 text-slate-700 border-slate-200',
  campaign: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  final: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  draft: 'bg-slate-100 text-slate-600 border-slate-200',
  amended: 'bg-amber-50 text-amber-800 border-amber-200',
  archived: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function StatusBadge({ value, label, className = '' }) {
  const key = String(value || '').toLowerCase();
  const tone = TONES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${tone} ${className}`}
    >
      {label || humanize(value)}
    </span>
  );
}
