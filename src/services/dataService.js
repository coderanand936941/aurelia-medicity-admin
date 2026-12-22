import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isLiveFirestore, COLLECTIONS } from '../config/firebase';
import { dispatchViaEmailJs } from '../config/emailConfig';
import { cleanEmail, isValidEmailFormat, isValidHttpUrl, todayISO } from '../utils/format';
import {
  SEED_STATS,
  SEED_ANNOUNCEMENTS,
  SEED_DEPARTMENTS,
  SEED_DOCTORS,
  SEED_PACKAGES,
  SEED_USERS,
  SEED_APPOINTMENTS,
  SEED_EMERGENCY_REQUESTS,
  SEED_RECORDS,
  SEED_INVOICES,
  SEED_PACKAGE_BOOKINGS,
  SEED_MAIL_MESSAGES,
  SEED_REVIEWS,
  SEED_INQUIRIES,
  SEED_AUDIT_LOGS,
} from '../data/seedData';

const STORAGE_KEY = 'aurelia_medicity_admin_demo_v1';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const DEPT_DESKS = [
  'helpdesk', 'cardiology', 'neurology', 'orthopedics',
  'pediatrics', 'oncology', 'billing', 'diagnostics', 'admin',
];

const genId = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const genCode = (prefix = 'INV') =>
  `${prefix}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;

export const makeSlotKey = (doctorId, date, timeSlot) =>
  `${doctorId}_${date}_${String(timeSlot || '').replace(':', '')}`;

// Exact `allowedKeys` mirrors from `firestore.rules` so every write passes `noExtraKeys()`.
const ALLOWED_KEYS = {
  hospital_stats: [
    'id', 'label', 'totalBeds', 'availableBeds', 'icuTotal', 'icuAvailable',
    'erWaitMinutes', 'erStatus', 'ambulancesAvailable', 'ambulancesDispatched',
    'doctorsOnDuty', 'surgeriesToday', 'outpatientsToday', 'bloodBankStatus',
    'occupancyRate', 'note', 'updatedAt', 'updatedBy',
  ],
  announcements: [
    'id', 'title', 'body', 'message', 'type', 'priority', 'active',
    'dismissible', 'ctaLabel', 'ctaUrl', 'audience', 'startsAt',
    'endsAt', 'createdBy', 'createdAt', 'updatedAt',
  ],
  departments: [
    'id', 'name', 'slug', 'code', 'description', 'shortDescription',
    'headDoctorId', 'headDoctorName', 'floor', 'building', 'extension',
    'email', 'icon', 'imageUrl', 'color', 'services', 'bedCount',
    'opdHours', 'emergencyAvailable', 'featured', 'active', 'order',
    'createdAt', 'updatedAt',
  ],
  doctors: [
    'id', 'uid', 'name', 'title', 'specialty', 'subSpecialty',
    'departmentId', 'departmentName', 'qualifications', 'experienceYears',
    'languages', 'bio', 'photoUrl', 'consultationFee', 'rating',
    'reviewCount', 'availableDays', 'availableSlots', 'roomNumber',
    'floor', 'extension', 'acceptsTelemedicine', 'featured', 'active',
    'status', 'nextAvailableDate', 'createdAt', 'updatedAt',
  ],
  health_packages: [
    'id', 'name', 'slug', 'category', 'description', 'shortDescription',
    'price', 'originalPrice', 'discountPercent', 'currency', 'duration',
    'durationHours', 'testsCount', 'tests', 'inclusions', 'preparations',
    'recommendedFor', 'fastingRequired', 'reportTime', 'imageUrl',
    'featured', 'popular', 'active', 'order', 'createdAt', 'updatedAt',
  ],
  appointments: [
    'id', 'patientUid', 'patientName', 'patientEmail', 'patientPhone',
    'patientAge', 'patientGender', 'doctorId', 'doctorName',
    'departmentId', 'departmentName', 'date', 'timeSlot', 'slotKey',
    'mode', 'visitType', 'status', 'paymentStatus', 'consultationFee',
    'tokenCode', 'queuePosition', 'videoLink', 'invoiceId', 'roomNumber',
    'symptoms', 'notes', 'doctorNotes', 'cancellationReason',
    'createdAt', 'updatedAt',
  ],
  package_bookings: [
    'id', 'patientUid', 'patientName', 'patientEmail', 'patientPhone',
    'packageId', 'packageName', 'preferredDate', 'preferredSlot',
    'price', 'currency', 'status', 'paymentStatus', 'invoiceId',
    'notes', 'cancellationReason', 'createdAt', 'updatedAt',
  ],
  medical_records: [
    'id', 'patientUid', 'patientName', 'doctorId', 'doctorName', 'doctorUid',
    'departmentId', 'departmentName', 'appointmentId', 'recordType', 'type',
    'title', 'summary', 'diagnosis', 'notes', 'medications', 'labResults',
    'items', 'vitals', 'attachments', 'attachmentUrl', 'fileUrl', 'date',
    'followUpDate', 'status', 'confidential', 'createdAt', 'updatedAt',
  ],
  invoices: [
    'id', 'invoiceNumber', 'patientUid', 'patientName', 'patientEmail',
    'appointmentId', 'bookingId', 'items', 'subtotal', 'tax', 'discount',
    'total', 'amount', 'currency', 'status', 'description', 'notes',
    'paymentMethod', 'paymentReference', 'dueDate', 'paidAt',
    'createdAt', 'updatedAt',
  ],
  emergency_requests: [
    'id', 'requesterUid', 'trackingCode', 'patientName', 'phone',
    'location', 'landmark', 'notes', 'severity', 'type', 'status',
    'assignedUnit', 'assignedDoctorId', 'dispatchNotes', 'etaMinutes',
    'createdAt', 'updatedAt',
  ],
  mail_messages: [
    'id', 'threadId', 'parentMessageId', 'senderUid', 'senderEmail',
    'senderName', 'senderRole', 'recipientUid', 'recipientEmail',
    'recipientName', 'recipientDepartment', 'subject', 'body', 'folder',
    'category', 'labels', 'attachments', 'priority', 'status', 'read',
    'isRead', 'starred', 'starredBy', 'archived', 'archivedBy',
    'trashedBy', 'deletedBySender', 'deletedByRecipient',
    'relatedAppointmentId', 'relatedRecordId', 'readAt', 'sentAt',
    'createdAt', 'updatedAt',
  ],
  mail_queue: [
    'id', 'senderUid', 'senderEmail', 'status', 'to', 'cc', 'bcc',
    'subject', 'body', 'text', 'html', 'message', 'relatedMessageId',
    'delivery', 'createdAt', 'updatedAt',
  ],
  reviews: [
    'id', 'authorUid', 'authorName', 'doctorId', 'doctorName',
    'departmentId', 'departmentName', 'appointmentId', 'title', 'comment',
    'rating', 'approved', 'featured', 'verifiedVisit', 'staffReply',
    'createdAt', 'updatedAt',
  ],
  inquiries: [
    'id', 'name', 'email', 'phone', 'subject', 'message', 'departmentId',
    'status', 'assignedTo', 'staffNotes', 'resolvedAt', 'createdAt', 'updatedAt',
  ],
  audit_logs: [
    'id', 'actorUid', 'actorEmail', 'actorName', 'actorRole', 'action',
    'resourceType', 'resourceId', 'summary', 'metadata', 'severity', 'createdAt',
  ],
  users: [
    'uid', 'email', 'displayName', 'phone', 'role', 'departmentId',
    'doctorId', 'photoURL', 'dateOfBirth', 'gender', 'bloodGroup',
    'address', 'emergencyContact', 'emergencyContactName',
    'emergencyContactPhone', 'allergies', 'preferredLanguage',
    'medicalAlerts', 'insuranceProvider', 'insurancePolicyNumber',
    'title', 'active', 'createdAt', 'updatedAt',
  ],
};

function pickAllowed(collectionKey, data) {
  const allowed = new Set(ALLOWED_KEYS[collectionKey] || []);
  const out = {};
  Object.entries(data || {}).forEach(([k, v]) => {
    if (allowed.has(k) && v !== undefined) out[k] = v;
  });
  return out;
}

function normalizeTimestamp(val) {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  if (val instanceof Date) return val.toISOString();
  return null;
}

function normalizeDoc(snap) {
  const d = snap.data() || {};
  return {
    ...d,
    id: snap.id,
    createdAt: normalizeTimestamp(d.createdAt) || new Date().toISOString(),
    updatedAt: normalizeTimestamp(d.updatedAt) || normalizeTimestamp(d.createdAt) || new Date().toISOString(),
    paidAt: normalizeTimestamp(d.paidAt),
    resolvedAt: normalizeTimestamp(d.resolvedAt),
    readAt: normalizeTimestamp(d.readAt),
  };
}

// =========================================================================
// DEMO STORE (localStorage)
// =========================================================================

function createFreshDemoStore() {
  return {
    stats: { ...SEED_STATS, updatedAt: new Date().toISOString() },
    announcements: [...SEED_ANNOUNCEMENTS],
    departments: [...SEED_DEPARTMENTS],
    doctors: [...SEED_DOCTORS],
    packages: [...SEED_PACKAGES],
    users: [...SEED_USERS],
    appointments: [...SEED_APPOINTMENTS],
    appointmentSlots: SEED_APPOINTMENTS.filter((a) => a.status !== 'cancelled').reduce((acc, a) => {
      acc[makeSlotKey(a.doctorId, a.date, a.timeSlot)] = {
        doctorId: a.doctorId,
        date: a.date,
        timeSlot: a.timeSlot,
        patientUid: a.patientUid,
        appointmentId: a.id,
      };
      return acc;
    }, {}),
    emergencyRequests: [...SEED_EMERGENCY_REQUESTS],
    medicalRecords: [...SEED_RECORDS],
    invoices: [...SEED_INVOICES],
    packageBookings: [...SEED_PACKAGE_BOOKINGS],
    mailMessages: [...SEED_MAIL_MESSAGES],
    mailQueue: [],
    reviews: [...SEED_REVIEWS],
    inquiries: [...SEED_INQUIRIES],
    auditLogs: [...SEED_AUDIT_LOGS],
  };
}

function readDemoStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.stats) return parsed;
    }
  } catch {
    // ignore corrupt JSON
  }
  const fresh = createFreshDemoStore();
  writeDemoStore(fresh);
  return fresh;
}

function writeDemoStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.warn('[DemoStore] Unable to persist:', err);
  }
}

export function resetDemoStore() {
  const fresh = createFreshDemoStore();
  writeDemoStore(fresh);
  return fresh;
}

// =========================================================================
// AUDIT LOGGING (immutable append-only per firestore.rules)
// =========================================================================

export async function logAudit(actor, { action, resourceType, resourceId = '', summary = '', severity = 'info', metadata = null }) {
  if (!actor?.uid) return;
  const safeRole = ['doctor', 'staff', 'admin'].includes(actor.role) ? actor.role : 'staff';
  const entry = pickAllowed('audit_logs', {
    actorUid: actor.uid,
    actorEmail: isValidEmailFormat(actor.email) ? cleanEmail(actor.email) : undefined,
    actorName: String(actor.displayName || 'Hospital Staff').slice(0, 120),
    actorRole: safeRole,
    action: String(action).slice(0, 100),
    resourceType: String(resourceType).slice(0, 80),
    resourceId: String(resourceId || '').slice(0, 128),
    summary: String(summary || '').slice(0, 500),
    severity: ['info', 'warning', 'critical'].includes(severity) ? severity : 'info',
    metadata: metadata && typeof metadata === 'object' ? metadata : undefined,
  });

  if (isLiveFirestore()) {
    try {
      await addDoc(collection(db, COLLECTIONS.AUDIT_LOGS), {
        ...entry,
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      console.warn('[AuditLog] Skipped:', e.message);
    }
    return;
  }

  const store = readDemoStore();
  store.auditLogs.unshift({
    ...entry,
    id: genId('log'),
    createdAt: new Date().toISOString(),
  });
  writeDemoStore(store);
}

// =========================================================================
// USERS & RBAC
// =========================================================================

export async function getUserProfile(uid) {
  if (isLiveFirestore()) {
    const snap = await getDoc(doc(db, COLLECTIONS.USERS, uid));
    if (!snap.exists()) return null;
    const data = normalizeDoc(snap);
    return { ...data, uid: snap.id };
  }
  const store = readDemoStore();
  return store.users.find((u) => u.uid === uid) || null;
}

export async function getAllUsers() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.USERS));
    return snap.docs.map((d) => ({ ...normalizeDoc(d), uid: d.id }));
  }
  return readDemoStore().users;
}

export async function updateUserRole(actor, targetUser, { role, departmentId, doctorId, title, active }) {
  const safeUpdates = pickAllowed('users', {
    role,
    departmentId: departmentId || null,
    doctorId: doctorId || null,
    title: title ?? targetUser.title ?? null,
    active: active !== undefined ? Boolean(active) : true,
  });
  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.USERS, targetUser.uid), {
      ...safeUpdates,
      updatedAt: serverTimestamp(),
    });
  } else {
    const store = readDemoStore();
    store.users = store.users.map((u) =>
      u.uid === targetUser.uid ? { ...u, ...safeUpdates, updatedAt: new Date().toISOString() } : u
    );
    writeDemoStore(store);
  }
  await logAudit(actor, {
    action: 'USER_ROLE_UPDATED',
    resourceType: 'users',
    resourceId: targetUser.uid,
    summary: `Updated ${targetUser.email} role to '${role}'${departmentId ? ` (dept: ${departmentId})` : ''}.`,
    severity: role === 'admin' ? 'critical' : 'warning',
  });
}

// =========================================================================
// HOSPITAL STATS (live pulse widget)
// =========================================================================

export async function getHospitalStats() {
  if (isLiveFirestore()) {
    const snap = await getDoc(doc(db, COLLECTIONS.HOSPITAL_STATS, 'live'));
    if (snap.exists()) {
      const data = normalizeDoc(snap);
      return {
        ...SEED_STATS,
        ...data,
        icuAvailable: data.icuAvailable ?? data.availableIcuBeds ?? SEED_STATS.icuAvailable,
        ambulancesAvailable: data.ambulancesAvailable ?? data.ambulancesReady ?? SEED_STATS.ambulancesAvailable,
      };
    }
    return { ...SEED_STATS };
  }
  return readDemoStore().stats;
}

export async function updateHospitalStats(actor, updates) {
  const payload = pickAllowed('hospital_stats', {
    id: 'live',
    label: updates.label || 'Aurelia Medicity Live Operations',
    totalBeds: Number(updates.totalBeds ?? 520),
    availableBeds: Number(updates.availableBeds ?? 0),
    icuTotal: Number(updates.icuTotal ?? 68),
    icuAvailable: Number(updates.icuAvailable ?? 0),
    erWaitMinutes: Number(updates.erWaitMinutes ?? 0),
    erStatus: String(updates.erStatus || 'Normal Operations').slice(0, 60),
    ambulancesAvailable: Number(updates.ambulancesAvailable ?? 0),
    ambulancesDispatched: Number(updates.ambulancesDispatched ?? 0),
    doctorsOnDuty: Number(updates.doctorsOnDuty ?? 0),
    surgeriesToday: Number(updates.surgeriesToday ?? 0),
    outpatientsToday: Number(updates.outpatientsToday ?? 0),
    bloodBankStatus: String(updates.bloodBankStatus || 'Normal').slice(0, 100),
    occupancyRate: Math.min(100, Math.max(0, Number(updates.occupancyRate ?? 0))),
    note: String(updates.note || '').slice(0, 500),
    updatedBy: String(actor?.displayName || actor?.email || 'Admin').slice(0, 128),
  });

  if (isLiveFirestore()) {
    await setDoc(
      doc(db, COLLECTIONS.HOSPITAL_STATS, 'live'),
      { ...payload, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } else {
    const store = readDemoStore();
    store.stats = { ...store.stats, ...payload, updatedAt: new Date().toISOString() };
    writeDemoStore(store);
  }

  await logAudit(actor, {
    action: 'HOSPITAL_STATS_UPDATED',
    resourceType: 'hospital_stats',
    resourceId: 'live',
    summary: `Live pulse updated: ER wait ${payload.erWaitMinutes}m, Beds ${payload.availableBeds}, ICU ${payload.icuAvailable}, Ambulances ${payload.ambulancesAvailable}.`,
    severity: payload.erWaitMinutes >= 30 || payload.icuAvailable <= 3 ? 'warning' : 'info',
  });
  return { ...payload, updatedAt: new Date().toISOString() };
}

// =========================================================================
// ANNOUNCEMENTS
// =========================================================================

export async function getAnnouncements() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.ANNOUNCEMENTS));
    return snap.docs.map(normalizeDoc).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  return [...readDemoStore().announcements].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function saveAnnouncement(actor, input) {
  const allowedType = ['info', 'warning', 'urgent', 'event', 'maintenance', 'campaign'].includes(input.type)
    ? input.type
    : 'info';
  const payload = pickAllowed('announcements', {
    title: String(input.title || '').trim().slice(0, 200),
    message: String(input.message || '').trim().slice(0, 3000),
    body: String(input.body || input.message || '').trim().slice(0, 3000),
    type: allowedType,
    priority: ['low', 'normal', 'high', 'critical'].includes(input.priority) ? input.priority : 'normal',
    audience: ['all', 'patients', 'staff', 'doctors'].includes(input.audience) ? input.audience : 'all',
    active: Boolean(input.active),
    dismissible: input.dismissible !== false,
    ctaLabel: input.ctaLabel ? String(input.ctaLabel).slice(0, 60) : null,
    ctaUrl: input.ctaUrl ? String(input.ctaUrl).trim() : null,
    createdBy: String(actor?.uid || '').slice(0, 128),
  });

  if (isLiveFirestore()) {
    if (input.id) {
      await updateDoc(doc(db, COLLECTIONS.ANNOUNCEMENTS, input.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return { ...payload, id: input.id };
    }
    const ref = await addDoc(collection(db, COLLECTIONS.ANNOUNCEMENTS), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...payload, id: ref.id, createdAt: new Date().toISOString() };
  }

  const store = readDemoStore();
  if (input.id) {
    store.announcements = store.announcements.map((a) =>
      a.id === input.id ? { ...a, ...payload, updatedAt: new Date().toISOString() } : a
    );
    writeDemoStore(store);
    return { ...payload, id: input.id };
  }
  const created = {
    ...payload,
    id: genId('ann'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.announcements.unshift(created);
  writeDemoStore(store);
  return created;
}

export async function toggleAnnouncementActive(id, active) {
  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.ANNOUNCEMENTS, id), {
      active: Boolean(active),
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const store = readDemoStore();
  store.announcements = store.announcements.map((a) =>
    a.id === id ? { ...a, active: Boolean(active), updatedAt: new Date().toISOString() } : a
  );
  writeDemoStore(store);
}

export async function deleteAnnouncement(id) {
  if (isLiveFirestore()) {
    await deleteDoc(doc(db, COLLECTIONS.ANNOUNCEMENTS, id));
    return;
  }
  const store = readDemoStore();
  store.announcements = store.announcements.filter((a) => a.id !== id);
  writeDemoStore(store);
}

// =========================================================================
// APPOINTMENTS & SLOT LOCK RELEASE
// =========================================================================

export async function getAppointments() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.APPOINTMENTS));
    return snap.docs.map(normalizeDoc).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }
  return [...readDemoStore().appointments].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export async function updateAppointment(actor, apt, updates, { sendNotification = true, customMessage = '' } = {}) {
  const safe = pickAllowed('appointments', {
    status: updates.status ?? apt.status,
    paymentStatus: updates.paymentStatus ?? apt.paymentStatus,
    queuePosition: updates.queuePosition !== undefined && updates.queuePosition !== ''
      ? Math.max(0, Math.min(500, Number(updates.queuePosition)))
      : apt.queuePosition ?? null,
    videoLink: updates.videoLink !== undefined
      ? (isValidHttpUrl(updates.videoLink) ? updates.videoLink.trim().slice(0, 500) : null)
      : apt.videoLink ?? null,
    roomNumber: updates.roomNumber !== undefined ? String(updates.roomNumber || '').slice(0, 40) : apt.roomNumber ?? null,
    doctorNotes: updates.doctorNotes !== undefined ? String(updates.doctorNotes || '').slice(0, 4000) : apt.doctorNotes ?? null,
    cancellationReason: updates.cancellationReason !== undefined ? String(updates.cancellationReason || '').slice(0, 500) : apt.cancellationReason ?? null,
  });

  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.APPOINTMENTS, apt.id), {
      ...safe,
      updatedAt: serverTimestamp(),
    });
    if (safe.status === 'cancelled') {
      const slotKey = apt.slotKey || makeSlotKey(apt.doctorId, apt.date, apt.timeSlot);
      try {
        await deleteDoc(doc(db, COLLECTIONS.APPOINTMENT_SLOTS, slotKey));
      } catch {
        // slot may already be deleted
      }
    }
  } else {
    const store = readDemoStore();
    store.appointments = store.appointments.map((a) =>
      a.id === apt.id ? { ...a, ...safe, updatedAt: new Date().toISOString() } : a
    );
    if (safe.status === 'cancelled') {
      const slotKey = apt.slotKey || makeSlotKey(apt.doctorId, apt.date, apt.timeSlot);
      delete store.appointmentSlots[slotKey];
    }
    writeDemoStore(store);
  }

  await logAudit(actor, {
    action: 'APPOINTMENT_STATUS_UPDATED',
    resourceType: 'appointments',
    resourceId: apt.id,
    summary: `Token ${apt.tokenCode || apt.id} (${apt.patientName || 'Patient'}) → status '${safe.status}'${safe.queuePosition ? `, queue #${safe.queuePosition}` : ''}.`,
    severity: safe.status === 'cancelled' ? 'warning' : 'info',
  });

  if (sendNotification && apt.patientEmail && isValidEmailFormat(apt.patientEmail)) {
    const statusLabel = safe.status.replace(/[_-]/g, ' ').toUpperCase();
    const lines = [
      `Dear ${apt.patientName || 'Patient'},`,
      '',
      `Your OPD appointment (${apt.tokenCode || apt.id}) with ${apt.doctorName || 'your physician'} has been updated to: ${statusLabel}.`,
      '',
      `• Date & Time: ${apt.date} at ${apt.timeSlot}`,
      safe.queuePosition ? `• Queue Position: #${safe.queuePosition}` : '',
      safe.roomNumber ? `• Room / Desk: ${safe.roomNumber}` : '',
      safe.videoLink ? `• Video Consultation Link: ${safe.videoLink}` : '',
      safe.cancellationReason ? `• Reason: ${safe.cancellationReason}` : '',
      customMessage ? `\nNote: ${customMessage}` : '',
      '',
      'Warm regards,',
      'Aurelia Medicity Patient Care Team',
    ].filter(Boolean);

    try {
      await sendMailMessage(actor, {
        recipientUid: apt.patientUid,
        recipientName: apt.patientName || apt.patientEmail,
        recipientEmail: apt.patientEmail,
        recipientDepartment: apt.departmentId || null,
        subject: `Appointment Update (${apt.tokenCode || 'OPD'}) — ${statusLabel}`,
        body: lines.join('\n'),
        category: 'appointment',
        priority: safe.status === 'cancelled' || safe.status === 'checked-in' ? 'high' : 'normal',
        relatedAppointmentId: apt.id,
      });
    } catch (e) {
      console.warn('[AutoMail] Appointment notification skipped:', e.message);
    }
  }
  return { ...apt, ...safe, updatedAt: new Date().toISOString() };
}

// =========================================================================
// EMERGENCY & AMBULANCE DISPATCH
// =========================================================================

export async function getEmergencyRequests() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.EMERGENCY_REQUESTS));
    return snap.docs.map(normalizeDoc);
  }
  return [...readDemoStore().emergencyRequests];
}

export async function updateEmergencyDispatch(actor, reqItem, updates) {
  const safe = pickAllowed('emergency_requests', {
    status: updates.status ?? reqItem.status,
    assignedUnit: updates.assignedUnit !== undefined ? (updates.assignedUnit || null) : reqItem.assignedUnit ?? null,
    assignedDoctorId: updates.assignedDoctorId !== undefined ? (updates.assignedDoctorId || null) : reqItem.assignedDoctorId ?? null,
    dispatchNotes: updates.dispatchNotes !== undefined ? String(updates.dispatchNotes || '').slice(0, 1000) : reqItem.dispatchNotes ?? null,
    etaMinutes: updates.etaMinutes !== undefined && updates.etaMinutes !== ''
      ? Math.max(0, Math.min(300, Number(updates.etaMinutes)))
      : reqItem.etaMinutes ?? null,
  });

  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.EMERGENCY_REQUESTS, reqItem.id), {
      ...safe,
      updatedAt: serverTimestamp(),
    });
  } else {
    const store = readDemoStore();
    store.emergencyRequests = store.emergencyRequests.map((e) =>
      e.id === reqItem.id ? { ...e, ...safe, updatedAt: new Date().toISOString() } : e
    );
    writeDemoStore(store);
  }

  await logAudit(actor, {
    action: 'EMERGENCY_DISPATCH_UPDATED',
    resourceType: 'emergency_requests',
    resourceId: reqItem.id,
    summary: `ER ${reqItem.trackingCode || reqItem.id} (${reqItem.severity}) → ${safe.status}${safe.assignedUnit ? ` · Unit ${safe.assignedUnit}` : ''}${safe.etaMinutes != null ? ` · ETA ${safe.etaMinutes}m` : ''}.`,
    severity: reqItem.severity === 'critical' ? 'critical' : 'warning',
  });
  return { ...reqItem, ...safe, updatedAt: new Date().toISOString() };
}

// =========================================================================
// DOCTORS, DEPARTMENTS & HEALTH PACKAGES
// =========================================================================

export async function getDepartments() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.DEPARTMENTS));
    return snap.docs.map(normalizeDoc).sort((a, b) => (a.order || 99) - (b.order || 99));
  }
  return [...readDemoStore().departments].sort((a, b) => (a.order || 99) - (b.order || 99));
}

export async function saveDepartment(actor, input) {
  const id = input.id || String(input.slug || input.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60);
  const payload = pickAllowed('departments', {
    id,
    name: String(input.name || '').trim().slice(0, 120),
    slug: String(input.slug || id).trim().slice(0, 120),
    code: String(input.code || id.slice(0, 4).toUpperCase()).slice(0, 30),
    shortDescription: String(input.shortDescription || '').slice(0, 300),
    description: String(input.description || '').slice(0, 3000),
    headDoctorName: input.headDoctorName ? String(input.headDoctorName).slice(0, 120) : null,
    floor: String(input.floor || 'Floor 1').slice(0, 40),
    building: String(input.building || input.wing || 'Tower A').slice(0, 80),
    extension: String(input.extension || input.phoneExt || '').slice(0, 30),
    email: isValidEmailFormat(input.email) ? cleanEmail(input.email) : null,
    icon: String(input.icon || 'Stethoscope').slice(0, 80),
    bedCount: Number(input.bedCount ?? 0),
    opdHours: String(input.opdHours || 'Mon–Sat · 9:00 AM – 6:00 PM').slice(0, 120),
    emergencyAvailable: Boolean(input.emergencyAvailable),
    featured: Boolean(input.featured),
    active: input.active !== false,
    order: Number(input.order ?? 10),
    services: Array.isArray(input.services)
      ? input.services.slice(0, 40)
      : String(input.services || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 40),
  });

  if (isLiveFirestore()) {
    const ref = doc(db, COLLECTIONS.DEPARTMENTS, id);
    const ts = input.id ? { updatedAt: serverTimestamp() } : { createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
    await setDoc(ref, { ...payload, ...ts }, { merge: true });
  } else {
    const store = readDemoStore();
    const exists = store.departments.some((d) => d.id === id);
    store.departments = exists
      ? store.departments.map((d) => (d.id === id ? { ...d, ...payload, updatedAt: new Date().toISOString() } : d))
      : [...store.departments, { ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
    writeDemoStore(store);
  }

  await logAudit(actor, {
    action: 'DEPARTMENT_SAVED',
    resourceType: 'departments',
    resourceId: id,
    summary: `Saved department "${payload.name}" (${payload.active ? 'active' : 'inactive'}).`,
    severity: 'info',
  });
  return payload;
}

export async function getDoctors() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.DOCTORS));
    return snap.docs.map(normalizeDoc);
  }
  return [...readDemoStore().doctors];
}

export async function saveDoctor(actor, input) {
  const id = input.id || genId('doc');
  const parseList = (val, max) =>
    Array.isArray(val)
      ? val.map((x) => String(x).trim()).filter(Boolean).slice(0, max)
      : String(val || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, max);

  const payload = pickAllowed('doctors', {
    id,
    uid: input.uid || null,
    name: String(input.name || '').trim().slice(0, 120),
    title: String(input.title || '').trim().slice(0, 100),
    departmentId: String(input.departmentId || 'internal').slice(0, 80),
    departmentName: String(input.departmentName || '').slice(0, 120),
    specialty: String(input.specialty || input.specialization || '').slice(0, 120),
    qualifications: String(input.qualifications || '').slice(0, 300),
    experienceYears: Math.min(80, Math.max(0, Number(input.experienceYears ?? 0))),
    consultationFee: Math.min(1000000, Math.max(0, Number(input.consultationFee ?? 0))),
    rating: Math.min(5, Math.max(0, Number(input.rating ?? 4.8))),
    reviewCount: Math.max(0, Number(input.reviewCount ?? 0)),
    languages: parseList(input.languages || 'English, Hindi', 15),
    availableDays: parseList(input.availableDays || input.workingDays || 'Mon, Tue, Wed, Thu, Fri, Sat', 7),
    availableSlots: parseList(input.availableSlots || input.slots || '09:00, 10:00, 11:00, 14:00, 15:00', 48),
    roomNumber: String(input.roomNumber || '').slice(0, 40),
    floor: String(input.floor || '').slice(0, 40),
    extension: String(input.extension || '').slice(0, 30),
    bio: String(input.bio || '').slice(0, 3000),
    acceptsTelemedicine: input.acceptsTelemedicine !== false,
    featured: Boolean(input.featured),
    active: input.active !== false,
    status: ['available', 'in_surgery', 'on_leave', 'off_duty', 'busy'].includes(input.status)
      ? input.status
      : 'available',
    nextAvailableDate: input.nextAvailableDate || todayISO(),
  });

  if (isLiveFirestore()) {
    const ref = doc(db, COLLECTIONS.DOCTORS, id);
    const ts = input.id ? { updatedAt: serverTimestamp() } : { createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
    await setDoc(ref, { ...payload, ...ts }, { merge: true });
  } else {
    const store = readDemoStore();
    const exists = store.doctors.some((d) => d.id === id);
    store.doctors = exists
      ? store.doctors.map((d) => (d.id === id ? { ...d, ...payload, updatedAt: new Date().toISOString() } : d))
      : [{ ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, ...store.doctors];
    writeDemoStore(store);
  }

  await logAudit(actor, {
    action: 'DOCTOR_SAVED',
    resourceType: 'doctors',
    resourceId: id,
    summary: `Saved doctor profile "${payload.name}" (${payload.status}, active: ${payload.active}).`,
    severity: 'info',
  });
  return payload;
}

export async function getHealthPackages() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.HEALTH_PACKAGES));
    return snap.docs.map(normalizeDoc).sort((a, b) => (a.order || 99) - (b.order || 99));
  }
  return [...readDemoStore().packages].sort((a, b) => (a.order || 99) - (b.order || 99));
}

export async function saveHealthPackage(actor, input) {
  const id = input.id || genId('pkg');
  const price = Math.max(0, Number(input.price ?? 0));
  const originalPrice = Math.max(price, Number(input.originalPrice ?? price));
  const discountPercent = originalPrice > 0 ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  const parseList = (v) =>
    Array.isArray(v) ? v.filter(Boolean).slice(0, 100) : String(v || '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 100);

  const payload = pickAllowed('health_packages', {
    id,
    name: String(input.name || '').trim().slice(0, 150),
    slug: String(input.slug || id).slice(0, 150),
    category: String(input.category || 'Preventive').slice(0, 80),
    shortDescription: String(input.shortDescription || '').slice(0, 300),
    description: String(input.description || '').slice(0, 3000),
    price,
    originalPrice,
    discountPercent,
    currency: 'INR',
    duration: String(input.duration || `${input.durationHours || 3} hrs`).slice(0, 60),
    durationHours: Math.min(168, Math.max(0, Number(input.durationHours ?? 3))),
    testsCount: Math.min(500, Math.max(0, Number(input.testsCount ?? 0))),
    tests: parseList(input.tests || input.highlights),
    inclusions: parseList(input.inclusions),
    reportTime: String(input.reportTime || 'Same Day').slice(0, 100),
    fastingRequired: input.fastingRequired !== false,
    popular: Boolean(input.popular),
    featured: Boolean(input.featured),
    active: input.active !== false,
    order: Number(input.order ?? 10),
  });

  if (isLiveFirestore()) {
    const ref = doc(db, COLLECTIONS.HEALTH_PACKAGES, id);
    const ts = input.id ? { updatedAt: serverTimestamp() } : { createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
    await setDoc(ref, { ...payload, ...ts }, { merge: true });
  } else {
    const store = readDemoStore();
    const exists = store.packages.some((p) => p.id === id);
    store.packages = exists
      ? store.packages.map((p) => (p.id === id ? { ...p, ...payload, updatedAt: new Date().toISOString() } : p))
      : [...store.packages, { ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
    writeDemoStore(store);
  }

  await logAudit(actor, {
    action: 'PACKAGE_SAVED',
    resourceType: 'health_packages',
    resourceId: id,
    summary: `Saved health package "${payload.name}" (₹${payload.price}).`,
    severity: 'info',
  });
  return payload;
}

// One-Click Firestore Catalog Seeder (safe merge, strictly rules-compliant!)
export async function seedSampleHospitalCatalog(actor) {
  if (isLiveFirestore()) {
    const batch = writeBatch(db);
    batch.set(
      doc(db, COLLECTIONS.HOSPITAL_STATS, 'live'),
      { ...pickAllowed('hospital_stats', SEED_STATS), updatedBy: actor?.displayName || 'Admin', updatedAt: serverTimestamp() },
      { merge: true }
    );
    for (const dept of SEED_DEPARTMENTS) {
      batch.set(
        doc(db, COLLECTIONS.DEPARTMENTS, dept.id),
        { ...pickAllowed('departments', dept), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    for (const d of SEED_DOCTORS) {
      batch.set(
        doc(db, COLLECTIONS.DOCTORS, d.id),
        { ...pickAllowed('doctors', d), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    for (const p of SEED_PACKAGES) {
      batch.set(
        doc(db, COLLECTIONS.HEALTH_PACKAGES, p.id),
        { ...pickAllowed('health_packages', p), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    for (const a of SEED_ANNOUNCEMENTS.filter((x) => x.active)) {
      batch.set(
        doc(db, COLLECTIONS.ANNOUNCEMENTS, a.id),
        { ...pickAllowed('announcements', { ...a, createdBy: actor?.uid || 'admin' }), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    await batch.commit();
  } else {
    resetDemoStore();
  }

  await logAudit(actor, {
    action: 'CATALOG_SEEDED',
    resourceType: 'system',
    resourceId: 'initial_seed',
    summary: `Seeded ${SEED_DEPARTMENTS.length} departments, ${SEED_DOCTORS.length} doctors, ${SEED_PACKAGES.length} packages, live stats & announcements.`,
    severity: 'warning',
  });
  return {
    departments: SEED_DEPARTMENTS.length,
    doctors: SEED_DOCTORS.length,
    packages: SEED_PACKAGES.length,
    announcements: SEED_ANNOUNCEMENTS.filter((x) => x.active).length,
  };
}

// =========================================================================
// MEDICAL RECORDS & LAB/RX PUBLISHER
// =========================================================================

export async function getMedicalRecords() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.MEDICAL_RECORDS));
    return snap.docs.map(normalizeDoc).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }
  return [...readDemoStore().medicalRecords].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export async function publishMedicalRecord(actor, input, { notifyPatient = true, patientEmail = '' } = {}) {
  const recType = input.type || 'lab_report';
  const payload = pickAllowed('medical_records', {
    patientUid: String(input.patientUid || '').trim(),
    patientName: String(input.patientName || '').trim().slice(0, 120),
    doctorId: String(input.doctorId || actor?.doctorId || actor?.uid || 'doc-admin').slice(0, 128),
    doctorName: String(input.doctorName || actor?.displayName || 'Attending Physician').slice(0, 120),
    doctorUid: actor?.uid || null,
    departmentId: String(input.departmentId || '').slice(0, 80) || null,
    departmentName: String(input.departmentName || '').slice(0, 120) || null,
    appointmentId: input.appointmentId || null,
    type: recType,
    recordType: recType,
    title: String(input.title || '').trim().slice(0, 200),
    summary: String(input.summary || '').trim().slice(0, 2000),
    diagnosis: String(input.diagnosis || '').trim().slice(0, 2000),
    notes: String(input.notes || '').trim().slice(0, 5000),
    items: Array.isArray(input.items) ? input.items.slice(0, 100) : [],
    labResults: recType === 'lab_report' && Array.isArray(input.items) ? input.items.slice(0, 100) : [],
    medications: recType === 'prescription' && Array.isArray(input.items) ? input.items.slice(0, 50) : [],
    date: input.date || todayISO(),
    followUpDate: input.followUpDate || null,
    // Strictly match firestore.rules enum: 'draft' | 'final' | 'amended' | 'archived'
    status: ['draft', 'final', 'amended', 'archived'].includes(input.status) ? input.status : 'final',
    fileUrl: isValidHttpUrl(input.fileUrl) ? input.fileUrl.trim() : null,
    confidential: Boolean(input.confidential),
  });

  let created;
  if (isLiveFirestore()) {
    const ref = await addDoc(collection(db, COLLECTIONS.MEDICAL_RECORDS), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    created = { ...payload, id: ref.id, createdAt: new Date().toISOString() };
  } else {
    const store = readDemoStore();
    created = {
      ...payload,
      id: genId('rec'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.medicalRecords.unshift(created);
    writeDemoStore(store);
  }

  await logAudit(actor, {
    action: 'MEDICAL_RECORD_PUBLISHED',
    resourceType: 'medical_records',
    resourceId: created.id,
    summary: `Published ${recType.replace('_', ' ')} "${payload.title}" for ${payload.patientName || payload.patientUid}.`,
    severity: 'info',
  });

  if (notifyPatient && patientEmail && isValidEmailFormat(patientEmail)) {
    try {
      await sendMailMessage(actor, {
        recipientUid: payload.patientUid,
        recipientName: payload.patientName || patientEmail,
        recipientEmail: patientEmail,
        recipientDepartment: payload.departmentId || 'diagnostics',
        subject: `New ${recType === 'prescription' ? 'Prescription' : 'Medical Report'} Ready: ${payload.title}`,
        body: [
          `Dear ${payload.patientName || 'Patient'},`,
          '',
          `A new verified ${recType.replace('_', ' ')} has been published to your Aurelia Medicity Patient Portal.`,
          '',
          `• Title: ${payload.title}`,
          `• Doctor: ${payload.doctorName}`,
          `• Date: ${payload.date}`,
          payload.summary ? `\nSummary:\n${payload.summary}` : '',
          '',
          'Log in to Patient Portal → Health Records to view and print your complete document.',
          '',
          'Warm regards,',
          'Aurelia NABL Diagnostics & Clinical Team',
        ].filter(Boolean).join('\n'),
        category: recType === 'prescription' ? 'prescription' : 'lab_report',
        priority: 'high',
        relatedRecordId: created.id,
      });
    } catch (e) {
      console.warn('[AutoMail] Record notification skipped:', e.message);
    }
  }
  return created;
}

// =========================================================================
// BILLING, INVOICES & PACKAGE BOOKINGS
// =========================================================================

export async function getInvoices() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.INVOICES));
    return snap.docs.map(normalizeDoc).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  return [...readDemoStore().invoices].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function createInvoice(actor, input) {
  const items = Array.isArray(input.items) ? input.items.slice(0, 50) : [];
  const subtotal = items.reduce((sum, it) => sum + (Number(it.qty) || 1) * (Number(it.amount) || 0), 0);
  const tax = Math.max(0, Number(input.tax ?? 0));
  const discount = Math.max(0, Number(input.discount ?? 0));
  const total = Math.max(0, subtotal + tax - discount);

  const payload = pickAllowed('invoices', {
    invoiceNumber: input.invoiceNumber || genCode('INV'),
    patientUid: String(input.patientUid || '').trim(),
    patientName: String(input.patientName || '').trim().slice(0, 120),
    patientEmail: isValidEmailFormat(input.patientEmail) ? cleanEmail(input.patientEmail) : null,
    appointmentId: input.appointmentId || null,
    bookingId: input.bookingId || null,
    description: String(input.description || '').slice(0, 500),
    notes: String(input.notes || '').slice(0, 1000),
    items,
    subtotal,
    tax,
    discount,
    total,
    amount: total,
    currency: 'INR',
    status: 'unpaid',
    dueDate: input.dueDate || todayISO(),
  });

  let created;
  if (isLiveFirestore()) {
    const ref = await addDoc(collection(db, COLLECTIONS.INVOICES), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    created = { ...payload, id: ref.id, createdAt: new Date().toISOString() };
  } else {
    const store = readDemoStore();
    created = { ...payload, id: genId('inv'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    store.invoices.unshift(created);
    writeDemoStore(store);
  }

  await logAudit(actor, {
    action: 'INVOICE_CREATED',
    resourceType: 'invoices',
    resourceId: created.id,
    summary: `Created invoice ${payload.invoiceNumber} (₹${total}) for ${payload.patientName || payload.patientUid}.`,
    severity: 'info',
  });
  return created;
}

export async function updateInvoiceStatus(actor, inv, status, { paymentMethod, paymentReference } = {}) {
  const safe = pickAllowed('invoices', {
    status,
    paymentMethod: paymentMethod ?? inv.paymentMethod ?? null,
    paymentReference: paymentReference ?? inv.paymentReference ?? null,
    ...(status === 'paid' && !isLiveFirestore() ? { paidAt: new Date().toISOString() } : {}),
  });

  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.INVOICES, inv.id), {
      ...safe,
      ...(status === 'paid' ? { paidAt: serverTimestamp() } : {}),
      updatedAt: serverTimestamp(),
    });
  } else {
    const store = readDemoStore();
    store.invoices = store.invoices.map((i) =>
      i.id === inv.id ? { ...i, ...safe, updatedAt: new Date().toISOString() } : i
    );
    writeDemoStore(store);
  }

  await logAudit(actor, {
    action: 'INVOICE_STATUS_UPDATED',
    resourceType: 'invoices',
    resourceId: inv.id,
    summary: `Invoice ${inv.invoiceNumber || inv.id} marked '${status}'${inv.paymentReference ? ` (Ref: ${inv.paymentReference})` : ''}.`,
    severity: status === 'refunded' ? 'warning' : 'info',
  });

  if (status === 'paid' && inv.patientEmail && isValidEmailFormat(inv.patientEmail)) {
    try {
      await sendMailMessage(actor, {
        recipientUid: inv.patientUid,
        recipientName: inv.patientName || inv.patientEmail,
        recipientEmail: inv.patientEmail,
        recipientDepartment: 'billing',
        subject: `Payment Verified & Receipt — ${inv.invoiceNumber}`,
        body: `Dear ${inv.patientName || 'Patient'},\n\nWe have verified your payment of ₹${inv.total} for invoice ${inv.invoiceNumber}.\nStatus: PAID\nMethod: ${safe.paymentMethod || 'Online'}\nReference: ${safe.paymentReference || 'Verified at Desk'}\n\nThank you for choosing Aurelia Medicity.`,
        category: 'billing',
        priority: 'normal',
      });
    } catch {
      // ignore mail error
    }
  }
}

export async function getPackageBookings() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.PACKAGE_BOOKINGS));
    return snap.docs.map(normalizeDoc).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  return [...readDemoStore().packageBookings].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function updatePackageBookingStatus(actor, booking, status, paymentStatus) {
  const safe = pickAllowed('package_bookings', {
    status,
    paymentStatus: paymentStatus ?? booking.paymentStatus ?? 'unpaid',
  });
  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.PACKAGE_BOOKINGS, booking.id), {
      ...safe,
      updatedAt: serverTimestamp(),
    });
  } else {
    const store = readDemoStore();
    store.packageBookings = store.packageBookings.map((b) =>
      b.id === booking.id ? { ...b, ...safe, updatedAt: new Date().toISOString() } : b
    );
    writeDemoStore(store);
  }
  await logAudit(actor, {
    action: 'PACKAGE_BOOKING_UPDATED',
    resourceType: 'package_bookings',
    resourceId: booking.id,
    summary: `Health package "${booking.packageName}" for ${booking.patientName} → ${status}.`,
    severity: 'info',
  });
}

// =========================================================================
// UNIFIED MAILBOX & OUTBOUND MAIL QUEUE
// =========================================================================

export async function getAllMailMessages(user = null) {
  if (isLiveFirestore()) {
    // Only admin may run an unfiltered query on `mail_messages` per firestore.rules.
    // Staff and doctor roles run rule-provable queries merged by document ID.
    if (!user || user.role === 'admin') {
      const snap = await getDocs(collection(db, COLLECTIONS.MAIL_MESSAGES));
      return snap.docs.map(normalizeDoc).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }
    const emailLower = cleanEmail(user.email);
    const nonDraftStatuses = ['sent', 'delivered', 'read', 'replied', 'archived'];
    const queries = [
      query(collection(db, COLLECTIONS.MAIL_MESSAGES), where('senderUid', '==', user.uid)),
      query(collection(db, COLLECTIONS.MAIL_MESSAGES), where('recipientUid', '==', user.uid), where('status', 'in', nonDraftStatuses)),
      ...(emailLower
        ? [query(collection(db, COLLECTIONS.MAIL_MESSAGES), where('recipientEmail', '==', emailLower), where('status', 'in', nonDraftStatuses))]
        : []),
      ...DEPT_DESKS.map((deptId) =>
        query(
          collection(db, COLLECTIONS.MAIL_MESSAGES),
          where('recipientDepartment', '==', deptId),
          where('status', 'in', nonDraftStatuses)
        )
      ),
    ];
    const results = new Map();
    await Promise.all(
      queries.map(async (q) => {
        try {
          const snap = await getDocs(q);
          snap.docs.forEach((d) => results.set(d.id, normalizeDoc(d)));
        } catch (err) {
          console.warn('[Mail] Partial query skipped:', err.message);
        }
      })
    );
    return Array.from(results.values()).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  return [...readDemoStore().mailMessages].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function sendMailMessage(actor, input) {
  const senderEmail = cleanEmail(actor?.email || 'admin@aureliamedicity.com');
  const recipientEmail = cleanEmail(input.recipientEmail);
  const isDraft = input.status === 'draft';
  const senderRole = ['admin', 'staff', 'doctor', 'patient'].includes(actor?.role) ? actor.role : 'staff';

  const messageData = pickAllowed('mail_messages', {
    threadId: input.threadId || genId('thr'),
    parentMessageId: input.parentMessageId || null,
    senderUid: actor.uid,
    senderName: String(actor.displayName || 'Aurelia Medicity Staff').slice(0, 120),
    senderEmail,
    senderRole,
    recipientUid: input.recipientUid || null,
    recipientName: String(input.recipientName || recipientEmail).slice(0, 120),
    recipientEmail: recipientEmail || null,
    recipientDepartment: input.recipientDepartment || null,
    subject: String(input.subject || '(No Subject)').trim().slice(0, 200),
    body: String(input.body || '').trim().slice(0, 20000),
    category: ['general', 'appointment', 'lab_report', 'billing', 'insurance', 'prescription', 'feedback', 'urgent'].includes(input.category)
      ? input.category
      : 'general',
    priority: ['low', 'normal', 'high', 'urgent'].includes(input.priority) ? input.priority : 'normal',
    status: isDraft ? 'draft' : 'sent',
    isRead: false,
    read: false,
    starredBy: [],
    archivedBy: [],
    trashedBy: [],
    attachments: Array.isArray(input.attachments) ? input.attachments.slice(0, 10) : [],
    relatedAppointmentId: input.relatedAppointmentId || null,
    relatedRecordId: input.relatedRecordId || null,
  });

  let saved;
  if (isLiveFirestore()) {
    const ref = await addDoc(collection(db, COLLECTIONS.MAIL_MESSAGES), {
      ...messageData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    saved = { ...messageData, id: ref.id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };

    if (!isDraft && isValidEmailFormat(recipientEmail)) {
      const queuePayload = pickAllowed('mail_queue', {
        to: [recipientEmail],
        senderUid: actor.uid,
        senderEmail,
        relatedMessageId: ref.id,
        status: 'queued',
        message: {
          subject: messageData.subject,
          text: messageData.body,
          html: `<div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#0f2933;line-height:1.6;"><p>${escapeHtml(messageData.body).replace(/\n/g, '<br/>')}</p><hr style="border:none;border-top:1px solid #e2e8e4;margin:20px 0;"/><p style="font-size:12px;color:#64748b;">Aurelia Medicity · Super-Specialty Hospital &amp; Research Center</p></div>`,
        },
      });
      try {
        await addDoc(collection(db, COLLECTIONS.MAIL_QUEUE), {
          ...queuePayload,
          createdAt: serverTimestamp(),
        });
      } catch (qErr) {
        console.warn('[MailQueue] Notice:', qErr.message);
      }
      // Optional EmailJS direct send
      await dispatchViaEmailJs({
        toEmail: recipientEmail,
        toName: messageData.recipientName,
        fromName: messageData.senderName,
        fromEmail: senderEmail,
        subject: messageData.subject,
        body: messageData.body,
        priority: messageData.priority,
      });
    }
  } else {
    const store = readDemoStore();
    saved = { ...messageData, id: genId('mail'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    store.mailMessages.unshift(saved);
    if (!isDraft && isValidEmailFormat(recipientEmail)) {
      store.mailQueue.unshift({
        id: genId('mq'),
        to: [recipientEmail],
        senderUid: actor.uid,
        senderEmail,
        message: { subject: messageData.subject, text: messageData.body },
        status: 'queued',
        createdAt: new Date().toISOString(),
      });
    }
    writeDemoStore(store);
  }
  return saved;
}

export async function updateMailMeta(actor, mail, updates) {
  // Strictly respect firestore.rules non-draft immutability (only touch meta flags)
  const safe = pickAllowed('mail_messages', updates);
  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.MAIL_MESSAGES, mail.id), {
      ...safe,
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const store = readDemoStore();
  store.mailMessages = store.mailMessages.map((m) =>
    m.id === mail.id ? { ...m, ...safe, updatedAt: new Date().toISOString() } : m
  );
  writeDemoStore(store);
}

export async function updateOrSendMailDraft(actor, draftId, input) {
  const recipientEmail = cleanEmail(input.recipientEmail);
  const isDraft = input.status === 'draft';
  const senderEmail = cleanEmail(actor?.email || 'admin@aureliamedicity.com');
  const safe = pickAllowed('mail_messages', {
    recipientUid: input.recipientUid || null,
    recipientName: String(input.recipientName || recipientEmail).slice(0, 120),
    recipientEmail: recipientEmail || null,
    recipientDepartment: input.recipientDepartment || null,
    subject: String(input.subject || '(No Subject)').trim().slice(0, 200),
    body: String(input.body || '').trim().slice(0, 20000),
    category: ['general', 'appointment', 'lab_report', 'billing', 'insurance', 'prescription', 'feedback', 'urgent'].includes(input.category)
      ? input.category
      : 'general',
    priority: ['low', 'normal', 'high', 'urgent'].includes(input.priority) ? input.priority : 'normal',
    status: isDraft ? 'draft' : 'sent',
    attachments: Array.isArray(input.attachments) ? input.attachments.slice(0, 10) : [],
  });

  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.MAIL_MESSAGES, draftId), {
      ...safe,
      updatedAt: serverTimestamp(),
    });
    if (!isDraft && isValidEmailFormat(recipientEmail)) {
      const queuePayload = pickAllowed('mail_queue', {
        to: [recipientEmail],
        senderUid: actor.uid,
        senderEmail,
        relatedMessageId: draftId,
        status: 'queued',
        message: {
          subject: safe.subject,
          text: safe.body,
          html: `<div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#0f2933;line-height:1.6;"><p>${escapeHtml(safe.body).replace(/\n/g, '<br/>')}</p><hr style="border:none;border-top:1px solid #e2e8e4;margin:20px 0;"/><p style="font-size:12px;color:#64748b;">Aurelia Medicity · Super-Specialty Hospital &amp; Research Center</p></div>`,
        },
      });
      try {
        await addDoc(collection(db, COLLECTIONS.MAIL_QUEUE), { ...queuePayload, createdAt: serverTimestamp() });
      } catch (qErr) {
        console.warn('[MailQueue] Notice:', qErr.message);
      }
      await dispatchViaEmailJs({
        toEmail: recipientEmail,
        toName: safe.recipientName,
        fromName: actor.displayName || 'Aurelia Medicity Staff',
        fromEmail: senderEmail,
        subject: safe.subject,
        body: safe.body,
        priority: safe.priority,
      });
    }
    return;
  }

  const store = readDemoStore();
  store.mailMessages = store.mailMessages.map((m) =>
    m.id === draftId ? { ...m, ...safe, updatedAt: new Date().toISOString() } : m
  );
  if (!isDraft && isValidEmailFormat(recipientEmail)) {
    store.mailQueue.unshift({
      id: genId('mq'),
      to: [recipientEmail],
      senderUid: actor.uid,
      senderEmail,
      message: { subject: safe.subject, text: safe.body },
      status: 'queued',
      createdAt: new Date().toISOString(),
    });
  }
  writeDemoStore(store);
}

export async function deleteMailDraft(draftId) {
  if (isLiveFirestore()) {
    await deleteDoc(doc(db, COLLECTIONS.MAIL_MESSAGES, draftId));
    return;
  }
  const store = readDemoStore();
  store.mailMessages = store.mailMessages.filter((m) => m.id !== draftId);
  writeDemoStore(store);
}

// =========================================================================
// REVIEWS, INQUIRIES & AUDIT LOGS
// =========================================================================

export async function getReviews(includeUnapproved = true) {
  if (isLiveFirestore()) {
    const ref = collection(db, COLLECTIONS.REVIEWS);
    const snap = includeUnapproved
      ? await getDocs(ref)
      : await getDocs(query(ref, where('approved', '==', true)));
    return snap.docs.map(normalizeDoc).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  const list = [...readDemoStore().reviews].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return includeUnapproved ? list : list.filter((r) => r.approved);
}

export async function updateReviewModeration(actor, review, { approved, featured, staffReply }) {
  const safe = pickAllowed('reviews', {
    approved: Boolean(approved),
    featured: featured !== undefined ? Boolean(featured) : Boolean(review.featured),
    staffReply: staffReply !== undefined ? String(staffReply || '').slice(0, 1000) : review.staffReply ?? null,
  });
  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.REVIEWS, review.id), {
      ...safe,
      updatedAt: serverTimestamp(),
    });
  } else {
    const store = readDemoStore();
    store.reviews = store.reviews.map((r) =>
      r.id === review.id ? { ...r, ...safe, updatedAt: new Date().toISOString() } : r
    );
    writeDemoStore(store);
  }
  await logAudit(actor, {
    action: approved ? 'REVIEW_APPROVED' : 'REVIEW_UNPUBLISHED',
    resourceType: 'reviews',
    resourceId: review.id,
    summary: `${approved ? 'Approved' : 'Unpublished'} review by ${review.authorName || 'Patient'} (${review.rating}★).`,
    severity: 'info',
  });
}

export async function deleteReview(actor, id) {
  if (isLiveFirestore()) {
    await deleteDoc(doc(db, COLLECTIONS.REVIEWS, id));
  } else {
    const store = readDemoStore();
    store.reviews = store.reviews.filter((r) => r.id !== id);
    writeDemoStore(store);
  }
  await logAudit(actor, {
    action: 'REVIEW_DELETED',
    resourceType: 'reviews',
    resourceId: id,
    summary: `Deleted review ${id}.`,
    severity: 'warning',
  });
}

export async function getInquiries() {
  if (isLiveFirestore()) {
    const snap = await getDocs(collection(db, COLLECTIONS.INQUIRIES));
    return snap.docs.map(normalizeDoc).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  return [...readDemoStore().inquiries].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function updateInquiry(actor, inq, { status, assignedTo, staffNotes }) {
  const safe = pickAllowed('inquiries', {
    status,
    assignedTo: assignedTo !== undefined ? String(assignedTo || '').slice(0, 128) : inq.assignedTo ?? null,
    staffNotes: staffNotes !== undefined ? String(staffNotes || '').slice(0, 2000) : inq.staffNotes ?? null,
    ...(status === 'resolved' && !isLiveFirestore() ? { resolvedAt: new Date().toISOString() } : {}),
  });
  if (isLiveFirestore()) {
    await updateDoc(doc(db, COLLECTIONS.INQUIRIES, inq.id), {
      ...safe,
      ...(status === 'resolved' ? { resolvedAt: serverTimestamp() } : {}),
      updatedAt: serverTimestamp(),
    });
  } else {
    const store = readDemoStore();
    store.inquiries = store.inquiries.map((i) =>
      i.id === inq.id ? { ...i, ...safe, updatedAt: new Date().toISOString() } : i
    );
    writeDemoStore(store);
  }
  await logAudit(actor, {
    action: 'INQUIRY_UPDATED',
    resourceType: 'inquiries',
    resourceId: inq.id,
    summary: `Inquiry "${inq.subject}" from ${inq.name} → ${status}.`,
    severity: 'info',
  });
}

export async function getAuditLogs() {
  if (isLiveFirestore()) {
    try {
      const q = query(collection(db, COLLECTIONS.AUDIT_LOGS), orderBy('createdAt', 'desc'), limit(150));
      const snap = await getDocs(q);
      return snap.docs.map(normalizeDoc);
    } catch {
      const snap = await getDocs(collection(db, COLLECTIONS.AUDIT_LOGS));
      return snap.docs.map(normalizeDoc).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }
  }
  return [...readDemoStore().auditLogs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}
