# HazriPro (formerly AttendPro) — Roadmap & Notes

## Releases
- **v1.1.0** (18 Nov 2026) — secure login + security rules: released (Email/Password on, logins secured, rules published).
- **v1.2.0** — computer-first redesign in the orders-app style (Concept A + liquid glass, night mode). Code-only release: no Firebase steps.
  After it's live: spot-check 2–3 employees' Hisab / Ledger balances if not done yet.
- **v1.2.1** — automatic updates (banner + auto-reload, like the Orders app), clay app icon, staff colours in the warm palette.
  Devices on v1.2.0 pick this one up the normal way (next time the app is opened online); from v1.2.1 on, updates arrive by themselves.
- **v1.2.2** — fast keyboard marking (Tab / Space / Enter path through every field, opens on the first unmarked person),
  "Mark everyone not marked yet" + Clear all, Undo (toast + ⌘Z), [ ] T / ? keys, ⌘K letters per page, ⇧Enter = advance, Enter saves dialogs.
- **v1.2.3** — in-app **Help & guide** (searchable, per role, printable; ⌘K finds topics) and one-key Daily Mark:
  1/P · H/. · O · D/2 · 0/A mark and jump to the next person, Backspace clears, ⇧ + key marks everyone not marked yet,
  ⇧Backspace clears the day; the five values are one Tab stop (← → inside, ↑ ↓ between people), Tab → ✕ → Advance → Note → Remark.
  Night mode fix: the focused Advance / Remark box no longer hides typed text.
- **v1.2.4** — Daily Mark "Total advances" line (saved + typed, live); [ ] change the day from the Advance / Note / Remark boxes too; changing the day with unsaved advances / remarks asks, then saves them first.
- **v1.2.5** — dialogs take the keyboard (focus moves in, Tab stays inside, Esc returns the cursor); a person's details open on + Advance, keys A / D / L / E; Add advance's Employee box is a type-to-filter list (active staff only) instead of a drop-down.
- **v1.2.6** — opening balances: add from a person's details (O), dated on the join date (existing ones moved, follow join-date edits unless a custom "as of" date), sign + kind on the Hisab card, label follows the type; Today's attendance gets an Advance column + day total.
- **v1.2.7** — Paid leave ('PL'): paid as a full day, not present / absent; Daily Mark button + L / ⇧L, edit dialog, register code + count, calendars, Hisab month view, PDFs, Today.
- **v1.2.8** — paid leave becomes a tick (`<date>_pl`) on any paid value instead of a sixth button; L toggles, ⇧L / Mark everyone for the team; edit-dialog tick; v1.2.7 'PL' values converted. Value keys with no row focused mark the first person not marked yet.
- **v1.2.9** — paid leave needs a reason (dialog, saved as the day's remark; recent reasons one click; ⇧L asks once; Save all / edit dialog won't leave it empty; Ledger shows it).
- **v1.3.0** — SaaS Phase 1: every business in its own space (`orgs/{orgId}/…`, `uidMap.orgId`), new tenant-isolated
  rules (**owner publishes them before opening v1.3.0**), the admin's first sign-in moves Amar Furniture's data into
  `orgs/amar` (old data kept as a read-only backup), business name from the business record instead of hard-coded.
- **v1.4.0** — SaaS Phase 2: seller dashboard (AppCentrik) — claim once in Settings, list businesses (status, trial days
  left / paid till, staff, price, last active), New business (record + first admin login + welcome message / WhatsApp),
  +15 days trial, record payment, pause / resume (paused business can't sign in). Business code at login; user IDs
  per business (`userId@{code}.users…`, Amar keeps its old logins). **Owner publishes the updated rules.**
- **v1.4.1** — renamed to **HazriPro** (app, manifest, Help, PDFs, welcome message); address move to hazripro.appcentrik.in prepared.
- **v1.5.0** — SaaS Phase 3a: Settings → Business (name, city, staff self-marking cut-off 6 PM – midnight, weekly off or
  none; business code + plan), the cut-off enforced by the rules per business; weekly off highlighted in Register /
  calendars / Daily Mark; first-sign-in setup for new businesses; trial / plan banner on Today with a WhatsApp button
  (seller's name + number on the Seller page, `platform/public`); paused accounts say whom to contact; the seller is
  spelled **AppCentrik**. **Owner publishes the updated rules.**
- **v1.5.1** — Settings → Workload sharing (admin, off by default): a counts-only `orgs/{id}/public/capacity` summary (people in Daily Mark, present per weekday over 28 days) that the Amar order tracker reads to plan the workshop's workload. **Owner publishes the updated rules.**
- **v1.5.2** — price after the trial ₹100 per active employee a month (minimum ₹249), yearly ₹1,000 (`PLAN`); the Seller page price note is built from `PLAN`.
- **v1.6.0** — Hindi: `lang.js` (English → Hindi word list `HI` + patterns `HI_RX`, applied to the screen as it is drawn; switch in Settings → Appearance and on the sign-in screen, per device `ap-lang`), the Help guide in Hindi (`help-hi.js`), Devanagari fonts. PDFs and What's New stay English.

## SaaS plan (agreed 15 Dec 2026)

Other businesses want AttendPro. It becomes a SaaS: **one app and one Firebase project for every business**,
each business in its own private space. Amar Furniture is business #1 (its data moves in once; the old copy is
kept as a backup until checked; attendpro.amarfurniture.in keeps working). The owner agreed to build the whole
product on these six points:

1. **Sign-up & trial** — owner signs up (mobile OTP, business name, city); free trial (7–30 days, everything on);
   short setup: add staff (name, phone, daily or monthly salary), working hours, weekly off, holidays.
2. **One app, every business separate** — same app and address for all; each business sees only its own data
   (enforced by the security rules); updates reach everyone at once; each business shows its own name / logo.
3. **Logins** — staff log in with mobile number + OTP (or a PIN) rather than User ID / password; roles stay
   owner/admin · manager · employee; a simple phone view for employees (mark attendance, salary & advances, leave).
4. **Pricing** — monthly / yearly per staff member or staff bands (e.g. up to 10 / 50); maybe a small free plan;
   paid extras (reports, PDFs, branches…); UPI / card via Razorpay with auto-renew; when a plan ends the account
   turns read-only / locked — data is never deleted.
5. **Support & trust** — help guide (have it), WhatsApp support, setup help; data export (Excel / PDF);
   daily backups; privacy policy and terms on the website.
6. **Seller dashboard** — every business with plan, trial end, staff count, last activity, payment status;
   extend a trial, pause an account, help a stuck customer.

### Phases
- ✅ **Phase 1 — Business spaces (point 2)** — v1.3.0. Data under `orgs/{orgId}/…` (users, attendance, advances, requests,
  notifications, credentials); `uidMap/{authUid}` gets `orgId`; rules rewritten with tenant isolation + tests that
  one business can't read another; Amar Furniture moved in (verified counts, old data kept as backup); business
  name from settings instead of the 13 hard-coded "Amar Furniture" texts (titles, sidebar, login, PDFs).
  No visible change for Amar; the owner publishes the new rules once.
- ✅ **Phase 2 — Seller dashboard (point 6)** — v1.4.0. + create a business and its first admin by hand; business code at
  login (remembered on the device) as the first step towards point 3.
- ✅ **Phase 3a — Business settings + first-time setup** — v1.5.0. Name, city, marking cut-off, weekly off; setup
  wizard; trial banner + WhatsApp contact.
- **Phase 3b — Sign-up (point 1):** public landing page on hazripro.appcentrik.in, "Request a free trial" form that
  lands in the seller dashboard. Later per-business settings: logo, holidays list, daily or **monthly salary**.
- **Phase 4 — Pricing & payment (point 4):** plans, Razorpay (UPI / card), auto-renew, read-only after expiry, invoices.
- **Phase 5 — Mobile OTP / PIN login (point 3)** and the employee phone view. (SMS OTP has a small cost per message.)
- **Phase 6 — Trust (point 5):** data export, daily backups, privacy policy + terms, WhatsApp support link.

### Decisions
Made (15 Dec 2026):
- **Seller: AppCentrik.**
- **Web address:** not attendpro.appcentrik.in — that's AppCentrik's other attendance app (SR issues). A new
  address is needed; if both products would be called "AttendPro", this one may need its own name too.
- **Pricing (changed 27 Dec 2026, was ₹39):** one plan with everything — **₹100 per active employee per month** after
  the trial, minimum **₹249 / month**, yearly **₹1,000 per employee** (2 months free), prices plus GST. **45-day free trial**
  (so a business gets at least one full month of use). Only active staff count. First customers can pay by UPI by
  hand (marked paid in the seller dashboard); Razorpay automation in Phase 4.
- **Customers' needs:** same as Amar Furniture for now — the current app as it is.

- **Product name: HazriPro** (AppCentrik's …Pro family: DispatchPro, LathePro). **Address: hazripro.appcentrik.in**
  (appcentrik.in DNS at Hostinger; attendpro.amarfurniture.in is on Cloudflare → redirect rule to the new address).

Still needed:
- (none for Phase 3a)

## Planned features

### ✅ Monthly attendance register (grid view) — built (Attendance → Register tab)
A single-screen month register for admin/manager, replacing the need to open
each employee's calendar one by one.

- **Layout:** one row per employee, one column per day of the month (1–30/31),
  with day-of-week letters (S M T W T F S) above the dates. Sundays / each
  employee's weekly-off day highlighted in the header.
- **Row header:** avatar initials (in the employee's colour), name, and a
  sub-line with their schedule, e.g. `Off Tue · 10:15–21:30`.
- **Day cells:** small rounded tiles with a letter code and colour:
  - `P` Present (green) · `A` Absent (red) · short/half day (purple)
  - blank grey = weekly off / unmarked, outlined tile = worked on weekly off
  - holiday (blue), leave (amber)
  - for AttendPro values: `½` half, `1` full, `1.5` OT, `2` double
- **Indicators:** small orange dot on a tile for "late" (or for days that
  have a remark, until punch times exist).
- **Totals on the right:** Present, Absent, Late counts per employee
  (for AttendPro: total days and earned amount are also useful).
- **Legend** bar above the grid; **month switcher** (‹ November 2026 ›) at top right.
- **Interaction:** click a day tile to open the existing Edit Attendance modal
  (value + remark) for that employee/date.
- **Responsive:** horizontal scroll on phones with the name column sticky.

Reference: screenshot shared on 18 Nov 2026 (third-party "Attendance register" screen) —
use it for the layout idea only; build it in AttendPro's own styling.

## Code review follow-ups (from 18 Nov 2026 review)

Done:
- [x] #1–3 Firebase Auth login + Firestore security rules (`firestore.rules`)
- [x] #4 Escape user-entered text (XSS) and fix handler arguments for names with apostrophes
- [x] #5 Employee home crash · #12 admin profile crash · Home "✕" clear button
- [x] #6 Daily Mark remarks now saved by "Save All" (clearing the box removes the remark)
- [x] #7 Remark keys no longer make day counts show `NaN`
- [x] #8 One shared balance calculation for Hisab screen, Hisab PDF, month detail, Ledger and Ledger PDF
      (regular "Deduct" = record only; "Opening Balance (Pending Salary)" still counts in employee's favour)
- [x] #9 Employee screens use wage history (per-day wage)
- [x] #13 Managers can edit attendance and see admin notifications; staff passwords are admin-only
- [x] Deactivated staff can no longer log in (enforced in rules too)
- [x] #16 Night summary wired up (skips inactive staff); `.text-yellow` added; Daily Mark Tab/Shift+Tab skip inactive staff; unused admin-salary code removed
- [x] Service worker: notification tap opens the right page; cache name bumped to v1.1.0
- [x] Manifest: separate `any` / `maskable` icons (new navy maskable icons); pinch-zoom no longer blocked
- [x] #15 Live sync between devices (Firestore listeners); Save All only writes rows tapped on this device
- [x] #10 Delete staff warns what will be lost and suggests Deactivate; "Delete everything" really removes all records

Open:
- (none — all review items done)
