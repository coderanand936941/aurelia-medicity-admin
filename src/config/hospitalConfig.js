// Central Hospital Admin branding & configuration.
// Keep department mailboxes and branding synchronized with `aurelia-medicity-main`.
export const HOSPITAL_CONFIG = {
  name: 'Aurelia Medicity',
  portalTitle: 'Admin & Staff Command Portal',
  tagline: 'Super-Specialty Hospital & Research Center',
  shortName: 'Aurelia',
  accreditations: ['NABH Accredited', 'JCI Certified', 'NABL Labs'],
  emergencyPhone: '+91 1800-108-2424',
  receptionPhone: '+91 11-4820-9000',
  email: 'care@aureliamedicity.com',
  adminEmail: 'admin@aureliamedicity.com',
  address: 'Plot 14, Wellness Boulevard, Sector 62, Gurugram, Haryana 122018',
  // Set this to your deployed Main Website URL (GitHub Pages or custom domain)
  mainWebsiteUrl: 'https://coderanand936941.github.io/aurelia-medicity-main/',

  departmentMailboxes: [
    { id: 'helpdesk', label: 'Patient Helpdesk', email: 'care@aureliamedicity.com' },
    { id: 'cardiology', label: 'Cardiology Desk', email: 'cardiology@aureliamedicity.com' },
    { id: 'neurology', label: 'Neurology & Spine Desk', email: 'neurology@aureliamedicity.com' },
    { id: 'orthopedics', label: 'Orthopedics Desk', email: 'ortho@aureliamedicity.com' },
    { id: 'pediatrics', label: 'Pediatrics & NICU Desk', email: 'pediatrics@aureliamedicity.com' },
    { id: 'oncology', label: 'Oncology Center Desk', email: 'oncology@aureliamedicity.com' },
    { id: 'billing', label: 'Billing & TPA Insurance', email: 'billing@aureliamedicity.com' },
    { id: 'diagnostics', label: 'Lab & Radiology Reports', email: 'diagnostics@aureliamedicity.com' },
    { id: 'admin', label: 'Hospital Administration', email: 'admin@aureliamedicity.com' },
  ],

  ambulanceUnits: ['ALS-01', 'ALS-02', 'ALS-03', 'ALS-04', 'BLS-05', 'BLS-06', 'ICU-MOBILE-01', 'NEONATAL-01'],

  demoAccounts: {
    admin: {
      uid: 'demo-admin-01',
      email: 'admin@aureliamedicity.com',
      displayName: 'Dr. Kavita Nair',
      title: 'Chief Medical Officer & Super Admin',
      phone: '+91 98100 11001',
      role: 'admin',
      departmentId: 'admin',
      active: true,
    },
    staff: {
      uid: 'demo-staff-01',
      email: 'care@aureliamedicity.com',
      displayName: 'Riya Chatterjee',
      title: 'Operations & Helpdesk Manager',
      phone: '+91 98100 22002',
      role: 'staff',
      departmentId: 'helpdesk',
      active: true,
    },
    doctor: {
      uid: 'demo-doctor-01',
      email: 'cardiology@aureliamedicity.com',
      displayName: 'Dr. Vikramaditya Rao',
      title: 'Chairman — Interventional Cardiology',
      phone: '+91 98100 33003',
      role: 'doctor',
      departmentId: 'cardiology',
      doctorId: 'doc-card-01',
      active: true,
    },
  },

  mailTemplates: [
    {
      id: 'appt_confirm',
      label: 'Appointment Confirmation',
      category: 'appointment',
      priority: 'high',
      subject: 'Appointment Confirmed — {{tokenCode}} at Aurelia Medicity',
      body: `Dear {{patientName}},\n\nYour OPD consultation is confirmed with {{doctorName}} ({{departmentName}}).\n\n• Digital Token: {{tokenCode}}\n• Scheduled Date: {{date}} at {{timeSlot}}\n• Reporting Desk: Please arrive 15 minutes prior at the OPD lounge.\n\nWarm regards,\nAurelia Medicity Patient Care Desk`,
    },
    {
      id: 'report_ready',
      label: 'Lab Report Ready',
      category: 'lab_report',
      priority: 'normal',
      subject: 'Your Verified Lab Report is Ready — Aurelia NABL Diagnostics',
      body: `Dear {{patientName}},\n\nYour diagnostic report has been verified and published to your Patient Portal under Health Records.\n\nPlease log in to the Aurelia Medicity Patient Portal to review the full structured findings and doctor notes.\n\nWarm regards,\nAurelia NABL Diagnostics Desk`,
    },
    {
      id: 'billing_receipt',
      label: 'Billing Receipt',
      category: 'billing',
      priority: 'normal',
      subject: 'Payment Received & Receipt — {{invoiceNumber}}',
      body: `Dear {{patientName}},\n\nThank you for your payment. Your invoice ({{invoiceNumber}}) has been verified and marked as PAID by our Accounts & Billing team.\n\nYou can view and print your official GST-compliant receipt anytime from Patient Portal → Billing & Invoices.\n\nRegards,\nBilling & TPA Insurance Desk\nAurelia Medicity`,
    },
    {
      id: 'tpa_update',
      label: 'TPA Pre-Auth Update',
      category: 'insurance',
      priority: 'high',
      subject: 'TPA Cashless Insurance Pre-Authorization Update',
      body: `Dear {{patientName}},\n\nThis is an update regarding your cashless insurance / TPA pre-authorization request.\n\nCurrent Status: Under review with your insurer's desk. Please reply with your policy card copy and valid photo ID if not already submitted.\n\nFor urgent queries, call ext. 1090.\n\nWarm regards,\nTPA & Corporate Insurance Desk\nAurelia Medicity`,
    },
    {
      id: 'discharge_followup',
      label: 'Discharge Follow-Up',
      category: 'general',
      priority: 'normal',
      subject: 'Post-Discharge Care & Follow-Up Reminder — Aurelia Medicity',
      body: `Dear {{patientName}},\n\nWe hope your recovery is progressing smoothly. This is a friendly reminder to continue your prescribed medications and schedule your follow-up consultation within 7 days.\n\nIf you notice any fever, dizziness, or unusual discomfort, please reply immediately or call our 24×7 Emergency Desk at +91 1800-108-2424.\n\nWishing you a swift recovery,\nAurelia Clinical Care Team`,
    },
  ],
};

export const ALLOWED_STAFF_ROLES = ['admin', 'staff', 'doctor'];
export const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
  'no-show',
];
export const EMERGENCY_STATUSES = [
  'requested',
  'acknowledged',
  'dispatched',
  'en_route',
  'arrived',
  'resolved',
  'cancelled',
];
export const INVOICE_STATUSES = [
  'unpaid',
  'pending_verification',
  'paid',
  'overdue',
  'cancelled',
  'refunded',
  'waived',
];
export const RECORD_TYPES = [
  'lab_report',
  'prescription',
  'imaging',
  'discharge_summary',
  'consultation_note',
  'vaccination',
  'referral',
  'other',
];
export const MAIL_CATEGORIES = [
  'general',
  'appointment',
  'lab_report',
  'billing',
  'insurance',
  'prescription',
  'feedback',
  'urgent',
];
export const ANNOUNCEMENT_TYPES = ['info', 'event', 'warning', 'urgent', 'maintenance', 'campaign'];
export const DOCTOR_STATUSES = ['available', 'in_surgery', 'busy', 'on_leave', 'off_duty'];
