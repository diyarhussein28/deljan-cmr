# Deljan CRM — Design (approved 2026-12-18)

Source spec: `sales_crm_app_spec_ar.pdf` (Mini-CRM PRD, Arabic). The full Arabic walkthrough of every
screen and service was approved by the owner in chat on 2026-12-18 ("موافق، ابدأ").

## Intent
A private Mini-CRM for one sales agent (Vertrieb) in Germany to manage clients and contracts across
Strom, Gas, Kfz, Krankenversicherung, Invest and Haftpflicht/Glas/Sonstige. One central database; the
"folders" from the PDF are smart filters, so closing a contract moves it from "offen" to
"abgeschlossen" lists automatically. Works on phone and desktop from one link, installable as a PWA.
Personal use: exactly one account, no custom domain, hosted on Netlify's free subdomain.

## Goals
- Every feature in PDF section 5: quick add (<30 s), one-tap close, Wiedervorlage with phone
  notifications, instant search + combinable filters, file upload/camera, call/WhatsApp buttons,
  monthly dashboard per category, export Excel/CSV/PDF.
- PDF section 3: two client-type folders + 12 category×status folders, one tap each.
- PDF section 6 (DSGVO): EU hosting (Frankfurt), strong password + TOTP 2FA, optional biometric
  app lock, TLS + encryption at rest, automatic daily backups.

## Non-goals
Custom domain, public marketing site, multiple users/roles, native App Store apps.

## Anti-goals
- Data that only lives on one device.
- Anyone besides the owner being able to sign up or read data.
- Third-party requests that leak data (no Google Fonts CDN, no analytics).

## Approaches considered
1. **Vite + React SPA on Netlify + Supabase (Frankfurt, free)** — chosen. Static hosting, real auth
   with MFA, Postgres with RLS, private storage, edge functions + pg_cron for push and backups.
2. Browser-only storage (IndexedDB) — rejected: no phone/desktop sync, data loss if browser cleared.
3. Next.js (PDF option 2) — rejected: no server rendering needed; a static SPA is simpler on Netlify.

## Decisions (owner-approved in the walkthrough)
- UI entirely in German (owner correction 2026-12-18: "كلشي باللغة الالمانية"), LTR. EUR in de-DE
  format (1.234,50 €), dates dd.MM.yyyy. Light/dark mode. Mobile bottom nav, desktop sidebar.
  The owner chats in Arabic; the app itself has no Arabic text.
- Supabase project `deljan-crm` (ref `myputlavrajeiqffalqs`, eu-central-1, $0/month).
- Single owner: a DB trigger rejects any auth signup once one user exists.
- TOTP 2FA via Supabase MFA; RLS requires aal2 once a factor is verified.
- Biometric lock = local WebAuthn platform-authenticator gate (convenience layer on top of
  password + 2FA), plus inactivity auto-lock.
- Follow-ups: date + time on the contract; page with overdue/today/week/later; done/snooze;
  server push every 5 min via pg_cron → edge function (self-implemented Web Push, VAPID); iPhone
  needs the app added to the home screen (iOS 16.4+). Plus "add to calendar" (.ics).
- Duplicate check by normalized phone (0176… ≡ +49176…) during quick add.
- Files: private bucket `documents`, path `{user}/{client}/…`, signed URLs, PDF/images, camera capture.
- Export: XLSX, CSV (`;` separator + BOM for German Excel), PDF via print-optimized page.
- Backups: edge function writes a daily JSON snapshot to private bucket `backups`, keeps 14 days;
  manual download + restore in Settings.

## Data model (extends PDF section 4)
- `clients`: id, user_id, full_name, client_type ∈ {privat, selbststaendig}, phone, email, address,
  notes, created_at, updated_at.
- `contracts`: id, user_id, client_id (cascade), category ∈ {strom, gas, kfz, krankenversicherung,
  invest, haftpflicht_glas_sonstige}, sub_category, status ∈ {offen, abgeschlossen} default offen,
  provider_name, contract_number, premium_amount, commission, follow_up_at (timestamptz),
  follow_up_done, follow_up_notified_at, notes, closed_at (set/cleared by trigger), created_at,
  updated_at.
- `documents`: id, user_id, client_id (cascade), contract_id (set null), storage_path, file_name,
  mime_type, size_bytes, created_at.
- `push_subscriptions`: id, user_id, endpoint (unique), p256dh, auth, user_agent, created_at.
- Secrets (VAPID keys, cron secret) in Supabase Vault, read only by service_role via RPC.

## Left to the builder
Visual design details, component structure, exact copy, chart style, file size limits.
