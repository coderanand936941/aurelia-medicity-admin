# Aurelia Medicity — Admin & Staff Command Portal

Companion command dashboard for **Aurelia Medicity** (`aurelia-medicity-main`), sharing the **exact same Firebase project, Firestore collections, enums, lowercase email convention, and `firestore.rules`**.

## Key Features
- **Dual-Mode Data Service (`src/services/dataService.js`)**:
  - **Live Firebase Mode**: Shares the exact same Firebase project (`hospital-211bf` by default, overridable via `VITE_FIREBASE_*` env vars) as `aurelia-medicity-main`. Enforces strict RBAC (`admin`, `staff`, `doctor` only; `'patient'` accounts see an Access Denied screen).
  - **Interactive Demo Sandbox**: Always available on GitHub Pages in isolated `localStorage` storage (never touches live Firestore) with a 1-click **Demo Super-Admin Login**, role switcher (`admin` / `staff` / `doctor`), and **Reset Seed** action.
- **9 Complete Operational Modules**:
  1. **Executive Overview** — 6 real-time KPIs, Live Hospital Pulse sliders (`hospital_stats/live`), Quick Announcement Publisher (`announcements`).
  2. **OPD & Queue Command** — Filters, search by `tokenCode`, 1-click status progression, `queuePosition`, `videoLink`, auto-release of `appointment_slots/{slotKey}`, and auto-email notification.
  3. **24×7 Emergency & Ambulance Dispatch** — Priority-sorted triage queue (`critical` → `urgent` → `standard`), unit dispatch (`ALS-04`, etc.), ETA, duty doctor assignment, and `audit_logs` entry.
  4. **Doctors, Departments & Packages Manager** — Full CRUD + Admin-only **One-Click Seed Sample Hospital Catalog** button.
  5. **Medical Records & Lab/Rx Publisher** — Structured lab parameter tables & prescriptions synced directly to the Patient Portal with auto-email notification.
  6. **Billing, Invoices & TPA Verification** — Itemized invoices, payment verification (`pending_verification` → `paid`/`refunded`), printable receipts, and Health Package reservations.
  7. **Unified Staff/Admin Mailbox** — Shared Inbox/Sent/Drafts/Starred/Archive/Trash, department desk filter, quick templates, bulk patient notifications, lowercase emails, and `mail_queue` (+ optional EmailJS) support.
  8. **Users & Roles** *(Admin Only)* — Safely promote/assign `role` and `departmentId`.
  9. **Reviews Moderation, Public Inquiries & Immutable Audit Logs**.

## Shared Firebase & Zero-Mismatch Security
`firestore.rules`, `firestore.indexes.json`, and `firebase.json` are copied verbatim from `aurelia-medicity-main`. Every Firestore write passes through `pickAllowed(...)` in `src/services/dataService.js` matching the exact `allowedKeys` and enum validators in `firestore.rules`.

## Local Development
```bash
npm install
npm run dev
```

## Connecting to Your Live Firebase Project
1. Copy `.env.example` to `.env` and fill in the **exact same** `VITE_FIREBASE_*` keys used by `aurelia-medicity-main`.
2. Deploy rules & indexes (same as main site):
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
3. In Firebase Console → Firestore → `users/{your-uid}`, set `role: "admin"` for the first Super Admin account.
4. Log in to this Admin Portal and click **Doctors & Catalog → One-Click Seed Sample Catalog** to populate a fresh database.
5. Update `mainWebsiteUrl` inside `src/config/hospitalConfig.js` to point to your deployed Main Website URL.

## GitHub Pages Deployment
This project includes:
- Relative Vite `base: './'`
- Hash routing (`#/...`)
- `.github/workflows/deploy.yml`

Steps:
1. Push this folder to a GitHub repository (branch `main`).
2. Under **Settings → Pages**, set Source to **GitHub Actions**.
3. *(Optional for Live Mode)* Add `VITE_FIREBASE_*` (and optional `VITE_EMAILJS_*`) under **Settings → Secrets and variables → Actions**.
4. Push to `main` — GitHub Actions builds and deploys automatically!
