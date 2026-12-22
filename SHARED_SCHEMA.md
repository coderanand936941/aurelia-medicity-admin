# Aurelia Medicity — Shared Firestore Schema Contract

This document is the **single source of truth** shared between:
1. **Main Website (Patient & Public Portal)** — `aurelia-medicity-main`
2. **Admin Website (Hospital Staff, Doctor & Admin Portal)** — `aurelia-medicity-admin`

Both apps **MUST** connect to the same Firebase project, use the exact same collection names, field names, enum values, and deploy the exact same `firestore.rules` + `firestore.indexes.json`.

---

## Roles & Auth (`users/{uid}`)
Allowed values for `role`:
- `'patient'` — default on self-registration (enforced by `firestore.rules`).
- `'doctor'` — assigned ONLY by an `admin`.
- `'staff'` — reception, billing, lab, ER dispatch (assigned ONLY by an `admin`).
- `'admin'` — full hospital super-admin (assigned manually in Firebase Console for the first admin, or by another `admin`).

```json
{
  "uid": "string (matches doc ID)",
  "email": "string (lowercase)",
  "displayName": "string",
  "phone": "string",
  "role": "patient | doctor | staff | admin",
  "departmentId": "string | null",
  "bloodGroup": "A+ | A- | B+ | B- | AB+ | AB- | O+ | O- | null",
  "dateOfBirth": "YYYY-MM-DD | null",
  "gender": "Male | Female | Other | null",
  "address": "string | null",
  "emergencyContact": "string | null",
  "allergies": ["string"],
  "preferredLanguage": "en | hi",
  "photoURL": "string | null",
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```

---

## Collections Overview

| Collection | Purpose | Public Read | Write Rule |
|---|---|---|---|
| `users` | User profiles & RBAC role | No (owner / doctor / staff / admin) | Self-create (`role == 'patient'`); admin manages roles |
| `hospital_stats` | Live ER wait, beds, ICU, ambulances (`live` doc) | Yes | Staff / Admin |
| `departments` | Clinical specialties & desk emails | Yes | Admin |
| `doctors` | Doctor directory, schedules, slots, fees | Yes | Staff / Admin |
| `health_packages` | Preventive checkup packages | Yes | Admin |
| `announcements` | Hospital banners, health camps, notices | Active only | Staff / Admin |
| `appointment_slots` | PII-free lock (`{doctorId}_{date}_{HHmm}`) | Yes | Signed-in create, owner/staff delete |
| `appointments` | OPD & Video bookings + digital tokens | No (owner / doctor / staff / admin) | Patient create (`confirmed`/`pending`, `unpaid`); cancel/reschedule |
| `package_bookings` | Health checkup bookings | No (owner / staff / admin) | Patient create (`pending`) / cancel; staff manage |
| `medical_records` | Lab reports, prescriptions, imaging, discharge | No (owner / doctor / staff / admin) | Doctor / Staff / Admin create & update |
| `invoices` | Billing & TPA invoices | No (owner / staff / admin) | Staff create/update; patient requests verification (`pending_verification`) |
| `emergency_requests` | 24×7 Ambulance & ER callbacks | No (requester / doctor / staff / admin) | Public create (`status == 'requested'`); staff/doctor dispatch |
| `mail_messages` | Unified in-app Mailbox (all logged-in roles) | No (sender / recipient / dept staff / admin) | Signed-in create with `senderUid == auth.uid` & `senderRole == users.role` |
| `mail_queue` | Trigger Email Extension outbound queue | No (sender / staff / admin) | Signed-in create (`status == 'queued'`); admin update |
| `reviews` | Patient reviews & ratings | Approved only | Signed-in create (`approved == false`); staff approve |
| `inquiries` | Public contact form & callbacks | No (staff / admin) | Public create (`status == 'new'`); staff resolve |
| `audit_logs` | Immutable staff/admin activity log | No (admin only) | Doctor / Staff / Admin create only |

---

## Important Enum Values (Keep 100% Identical)

- **Appointment `status`**: `'confirmed' | 'pending' | 'checked-in' | 'in-consultation' | 'completed' | 'cancelled' | 'no-show'`
- **Appointment `mode`**: `'in-person' | 'video'`
- **Appointment `paymentStatus`**: `'unpaid' | 'paid' | 'waived'`
- **Package Booking `status`**: `'pending' | 'confirmed' | 'completed' | 'cancelled'`
- **Medical Record `type`**: `'lab_report' | 'prescription' | 'imaging' | 'discharge_summary'`
- **Medical Record `status`**: `'normal' | 'attention' | 'critical' | 'active'`
- **Invoice `status`**: `'unpaid' | 'pending_verification' | 'paid' | 'refunded'`
- **Emergency `severity`**: `'critical' | 'urgent' | 'standard'`
- **Emergency `type`**: `'ambulance' | 'er_callback' | 'trauma_alert'`
- **Emergency `status`**: `'requested' | 'dispatched' | 'en_route' | 'arrived' | 'resolved' | 'cancelled'`
- **Mail `status`**: `'draft' | 'sent'`
- **Mail `priority`**: `'normal' | 'high' | 'urgent'`
- **Mail `category`**: `'general' | 'appointment' | 'lab_report' | 'billing' | 'insurance' | 'prescription' | 'feedback' | 'urgent'`
- **Mail Queue `status`**: `'queued' | 'sent' | 'failed'`
- **Inquiry `status`**: `'new' | 'in_progress' | 'resolved'`
- **Announcement `type`**: `'info' | 'camp' | 'alert' | 'maintenance'`

## Slot Lock Key Format
```js
const slotKey = `${doctorId}_${date}_${timeSlot.replace(':', '')}`;
// Example: "doc-card-01_2026-12-24_1030"
```

## Mail Sync Rule
Every email sent from either app should:
1. Write a document to `mail_messages` (instant real-time in-app inbox sync between patients, doctors, staff, and admin).
2. Optionally write a document to `mail_queue` (`{ to: [email], senderUid, senderEmail, message: { subject, text, html }, status: 'queued', createdAt }`) for real SMTP delivery via the Firebase **Trigger Email from Firestore** extension.
3. Note: `senderEmail` and `recipientEmail` should ALWAYS be stored in **lowercase**.
