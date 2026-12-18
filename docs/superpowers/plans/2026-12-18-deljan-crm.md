# Deljan CRM Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private, German-language Mini-CRM PWA (clients, contracts, smart folders, follow-ups with push, files, export, backups) on Netlify backed by Supabase Frankfurt.

**Architecture:** Static Vite + React SPA. All of the owner's clients/contracts are loaded once via TanStack Query and filtered/aggregated client-side (personal scale), so search, folder counts and dashboard are instant. Supabase provides Auth (password + TOTP), Postgres with RLS (aal2-aware), private Storage, and one edge function (`cron-jobs`) driven by pg_cron for push reminders and daily JSON backups.

**Tech Stack:** Vite 7, React 19, TypeScript, Tailwind CSS 4, React Router 7, TanStack Query 5, supabase-js 2, vite-plugin-pwa (injectManifest), lucide-react, date-fns, sonner, write-excel-file, @fontsource IBM Plex Sans, Vitest. Edge: Deno + Web Crypto.

**Spec:** `docs/superpowers/specs/2026-12-18-deljan-crm-design.md` (+ `sales_crm_app_spec_ar.pdf`)

## Global Constraints
- Supabase project ref `myputlavrajeiqffalqs`, URL `https://myputlavrajeiqffalqs.supabase.co`, publishable key `sb_publishable_44m2nqc2AEwnVQtnPtcB5Q_K44Qsfto`.
- Enum values exactly: client_type `privat|selbststaendig`; status `offen|abgeschlossen`; category `strom|gas|kfz|krankenversicherung|invest|haftpflicht_glas_sonstige`.
- UI entirely German, `lang="de"`, LTR; money `de-DE` EUR; dates `dd.MM.yyyy`, times `HH:mm`, device local time (tests run in Europe/Berlin).
- Default phone country +49. No third-party runtime requests except Supabase (fonts self-hosted).
- Site must send `X-Robots-Tag: noindex` and ship `robots.txt` disallow-all.

## Review Focus
- Phone numbers typed as `0176 1234567`, `+49 176…`, `0049176…`, `(0176) 123-45` must match each other in search and duplicate check → `phone.test.ts`.
- Closing then reopening a contract must clear `closed_at`; closing twice must not move `closed_at` → SQL check in Task 2.
- Follow-up exactly at midnight / in the past / without time must land in the right group (overdue vs today) in Berlin time → `followups.test.ts`.
- Empty optional money fields must stay `null`, not `0`, and German input `1.234,50` must parse to `1234.5` → `format.test.ts`.
- A second signup must be rejected even if someone finds the URL → SQL check in Task 2.

---

### Task 1: Scaffold + Netlify config
**Files:** `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `netlify.toml`, `public/robots.txt`, `public/icons/*`, `src/main.tsx`, `src/index.css`, `src/config.ts`
- [ ] Create Vite React-TS app in repo root, add deps above, Tailwind via `@tailwindcss/vite`, PWA via `injectManifest` with `src/sw.ts`.
- [ ] `netlify.toml`: build `npm run build`, publish `dist`, SPA redirect `/* /index.html 200`, headers (CSP limited to self + supabase host, X-Frame-Options DENY, Referrer-Policy no-referrer, X-Robots-Tag noindex, Permissions-Policy).
- [ ] Verify: `npm run build` succeeds; `npm test` runs (0 tests OK). Commit.

### Task 2: Database schema, triggers, RLS
**Files:** `supabase/migrations/0001_schema.sql`
**Produces:** tables `clients`, `contracts`, `documents`, `push_subscriptions` (columns per spec); RPC `app_has_owner() returns boolean` (anon); trigger `contracts_set_closed_at`; trigger `contracts_reset_notified` (follow_up_at change → notified_at null); `enforce_single_owner` BEFORE INSERT on `auth.users`; `updated_at` triggers; RLS owner-only + restrictive aal2 policy when a verified factor exists.
- [ ] Apply migration via MCP.
- [ ] Verify with SQL as `authenticated` with fake claims: insert client+contract, update status → `closed_at` set; reopen → null; other user id sees 0 rows; second `auth.users` insert raises `signups_disabled` (inside a rolled-back transaction).
- [ ] `get_advisors(security)` has no ERROR. Commit.

### Task 3: Storage buckets
**Files:** `supabase/migrations/0002_storage.sql`
- [ ] Buckets `documents` (private, 20 MB, pdf/jpeg/png/webp/heic/heif) and `backups` (private, json); policies: first path segment = `auth.uid()`; backups read-only for owner.
- [ ] Commit.

### Task 4: Core domain lib (TDD)
**Files:** `src/lib/types.ts`, `src/lib/constants.ts`, `src/lib/phone.ts`, `src/lib/format.ts` + tests
**Produces:**
- `normalizePhone(raw: string): string` → digits with country code (`"0176 1234567"` → `"491761234567"`).
- `waHref(raw): string` (`https://wa.me/491761234567`), `telHref(raw): string` (`tel:+491761234567`).
- `formatEUR(n: number|null): string` (`1234.5` → `"1.234,50 €"`, null → `"—"`), `parseMoney(s: string): number|null` (`"1.234,50"`→1234.5, `""`→null, `"12.5"`→12.5).
- `formatDate(iso)`, `formatDateTime(iso)` in Europe/Berlin.
- `CATEGORIES: {key, ar, de, short, color}[]` (6 entries), `CLIENT_TYPES`, `STATUS_META`, `SUB_CATEGORY_SUGGESTIONS`.
- [ ] Tests first for phone + money cases in Review Focus; implement; pass; commit.

### Task 5: Filters, stats, follow-ups (TDD)
**Files:** `src/lib/filters.ts`, `src/lib/stats.ts`, `src/lib/followups.ts` + tests
**Produces:**
- `type ContractFilter = { q?: string; clientType?: ClientType; category?: Category; status?: Status; provider?: string; followUp?: 'overdue'|'today'|'week'|'any' }`
- `filterContracts(rows: ContractRow[], f: ContractFilter): ContractRow[]` where `ContractRow = Contract & { client: Client }`; `q` matches name/phone (normalized)/contract number/provider, case-insensitive.
- `filterFromParams(p: URLSearchParams): ContractFilter`, `filterToParams(f): URLSearchParams`.
- `folderCounts(rows): Record<`${Category}:${Status}`, number>`
- `monthStats(rows, month: Date): { closed: number; open: number; commissionClosed: number; commissionOpen: number; byCategory: Record<Category,{closed:number; open:number}> }` (closed counted by `closed_at` in month; open = currently open created up to month end).
- `groupFollowUps(rows, now: Date): { overdue; today; week; later }` (Berlin calendar days, open contracts with `follow_up_at` and `!follow_up_done`).
- [ ] Tests first (incl. combined filter "selbststaendig + strom + offen", midnight boundary); implement; pass; commit.

### Task 6: Auth, setup, MFA, lock
**Files:** `src/lib/supabase.ts`, `src/auth/AuthProvider.tsx`, `src/auth/LoginPage.tsx`, `src/auth/SetupPage.tsx`, `src/auth/MfaChallenge.tsx`, `src/auth/LockScreen.tsx`, `src/lib/webauthn.ts`
- [ ] `useAuth(): { session; user; aal: {current,next}; loading; signOut() }`; routes guarded: no session → `/login`; next aal2 & current aal1 → MFA challenge; locked → LockScreen.
- [ ] Setup page shown only when `app_has_owner()` is false; signUp with password ≥ 10 chars.
- [ ] `webauthn.ts`: `isBiometricAvailable()`, `registerBiometric(): Promise<string>`, `verifyBiometric(id): Promise<boolean>`; lock after N minutes idle (localStorage setting).
- [ ] Verify: build passes; login screen renders RTL. Commit.

### Task 7: Layout, navigation, theme, UI kit
**Files:** `src/components/ui/*`, `src/components/Layout.tsx`, `src/App.tsx`
- [ ] Desktop sidebar (dashboard, folders with live counts, follow-ups, clients, settings), mobile bottom nav with center + button, global search (Ctrl/⌘K), `N` opens quick add, light/dark.
- [ ] Commit.

### Task 8: Data hooks + quick add
**Files:** `src/data/*.ts`, `src/components/QuickAdd.tsx`, `src/components/ContractForm.tsx`, `src/components/ClientForm.tsx`
**Produces:** `useCrmData(): { clients; contracts; rows: ContractRow[]; isLoading }`, mutations `createClientWithContract`, `updateClient`, `deleteClient` (removes storage files first), `createContract`, `updateContract`, `setContractStatus(id, status, contractNumber?)`, `deleteContract`.
- [ ] Quick add: name, phone, type, category, status visible; "تفاصيل إضافية" expands provider, number, premium, commission, follow-up, notes, sub-category. Existing normalized phone → banner "عميل موجود" and contract attaches to that client.
- [ ] Commit.

### Task 9: Folders + contract list
**Files:** `src/pages/FoldersPage.tsx`, `src/pages/ContractsPage.tsx`, `src/components/ContractCard.tsx`, `src/components/FilterBar.tsx`
- [ ] 2 client-type folders + 12 category×status folders with counts; list driven by URL params; filter bar combines all filters; sort (newest, follow-up, commission, name); close button with 5 s undo toast and optional contract number prompt.
- [ ] Commit.

### Task 10: Client + contract detail, documents
**Files:** `src/pages/ClientsPage.tsx`, `src/pages/ClientPage.tsx`, `src/pages/ContractPage.tsx`, `src/components/Documents.tsx`
- [ ] Call / WhatsApp / mail buttons; edit/delete with confirm; contracts of client; upload (file or `capture="environment"`), signed URL open (60 s), delete.
- [ ] Commit.

### Task 11: Dashboard
**Files:** `src/pages/DashboardPage.tsx`
- [ ] KPI cards, per-category closed vs open bars with month switcher, today/overdue follow-ups, recent contracts.
- [ ] Commit.

### Task 12: Follow-ups page + calendar
**Files:** `src/pages/FollowUpsPage.tsx`, `src/lib/ics.ts` (+test)
**Produces:** `buildIcs({ title, description, start: Date, durationMin: number }): string` (VEVENT + VALARM -PT15M, CRLF line endings).
- [ ] Groups overdue/today/week/later; done; snooze +1d/+3d/+7d/custom; .ics download.
- [ ] Commit.

### Task 13: Export + backup/restore
**Files:** `src/lib/export/csv.ts` (+test), `src/lib/export/xlsx.ts`, `src/pages/PrintPage.tsx`, `src/lib/backup.ts`
**Produces:** `toCsv(rows: ContractRow[]): string` (BOM + `;`), `downloadXlsx(rows, name)`, print route `/print?<filter params>`, `buildBackup(): Promise<BackupFile>`, `restoreBackup(file: BackupFile): Promise<{clients:number; contracts:number}>` (upsert).
- [ ] Commit.

### Task 14: Web push + cron edge function
**Files:** `supabase/functions/cron-jobs/index.ts`, `supabase/functions/cron-jobs/webpush.ts`, `scripts/webpush.test.ts`, `supabase/migrations/0003_cron.sql`, `src/sw.ts`, `src/lib/push.ts`
**Produces:** `sendWebPush(sub: {endpoint,p256dh,auth}, payload: string, vapid: {publicKey: string; privateJwk: JsonWebKey; subject: string}): Promise<Response>` (RFC 8291 aes128gcm + VAPID ES256).
- [ ] Test: encrypt with `sendWebPush` internals against a locally generated subscription key, decrypt with `http_ece` → payload equals input.
- [ ] Vault secrets `cron_secret`, `vapid_public`, `vapid_private_jwk`; RPC `get_private_config()` service_role only; pg_cron: reminders every 5 min, backup daily 02:00 UTC.
- [ ] Deploy function (verify_jwt false, checks `x-cron-secret`); invoke via SQL and check logs. Commit.

### Task 15: Settings page
**Files:** `src/pages/SettingsPage.tsx`
- [ ] Account (email, change password), 2FA enroll (QR + verify) / remove, biometric toggle, auto-lock minutes, notifications enable + test, theme, backups list/download/restore, export all, sign out.
- [ ] Commit.

### Task 16: End-to-end verification + deploy
- [ ] Owner signs up in the browser pane; run through every PDF section 5 feature; fix issues; delete test data.
- [ ] Security advisors clean; README with Netlify + Supabase dashboard steps; push to GitHub; deploy.
