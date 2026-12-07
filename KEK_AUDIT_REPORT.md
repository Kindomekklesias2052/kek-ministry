# Kingdom Ekklesias Koinonia (`kingdomekklesiaskoinonia.org`) — Website Audit & Gap Report (v2 Upgrade Readiness)

- **Audit Date:** 2026-12-07
- **Git Branch:** `feat/kek-v2-upgrade` (branched cleanly from `main` at `0638e55`; zero website files modified)
- **Hosting / Domain:** GitHub Pages (`CNAME` → `kingdomekklesiaskoinonia.org`) + Firebase (`kek-ministry`, Cloud Firestore Standard/Native) + Google Apps Script Booking Backend + Formspree (`intake.html`)
- **Status Legend:**
  - `[ALREADY WORKING]` — Implemented and verified in the current repository.
  - `[PARTIAL / NEEDS FIX]` — Present in some form, but structurally incomplete, misrouted, exposed, or failing performance/SEO/accessibility targets.
  - `[MISSING]` — Not yet implemented in the repository.

---

## Executive Scorecard

| Audit Area | Item | Status |
| :--- | :--- | :--- |
| **1. SEO / GEO** | Clean Crawlable HTML Rendering | `[PARTIAL / NEEDS FIX]` |
| **1. SEO / GEO** | Dedicated Clean URLs & Per-Page Metadata (`canonical`, OG, Title/Desc) | `[MISSING]` / `[PARTIAL / NEEDS FIX]` |
| **1. SEO / GEO** | `ReligiousOrganization` JSON-LD Structured Data | `[MISSING]` |
| **1. SEO / GEO** | Crawler Files (`/robots.txt`, `/sitemap.xml`, `/llms.txt`) | `[MISSING]` |
| **2. IA & UX** | Clean 5-Section Homepage Funnel & Simplified Nav | `[PARTIAL / NEEDS FIX]` |
| **2. IA & UX** | 3-Step Booking Wizard (with 48h/Mon–Fri/TZ/Calendar/WhatsApp) | `[PARTIAL / NEEDS FIX]` |
| **2. IA & UX** | Resource Library (10 PDFs with Filters, Summaries, Sizes & Page Counts) | `[PARTIAL / NEEDS FIX]` |
| **2. IA & UX** | Dedicated `/partners` Page with USD/GBP/EUR & KES M-Pesa | `[PARTIAL / NEEDS FIX]` |
| **2. IA & UX** | Staff/Admin Isolation on Hidden `/admin` Route | `[PARTIAL / NEEDS FIX]` |
| **3. Mobile & Perf** | Page Weight & Media Optimization (Kenya 3G/4G) | `[PARTIAL / NEEDS FIX]` |
| **3. Mobile & Perf** | Lazy-Loading & Lightweight YouTube Video Facades | `[PARTIAL / NEEDS FIX]` |
| **3. Mobile & Perf** | Typography (`65ch–75ch`, `>=16px` mobile), Contrast (`4.5:1+`), Touch Targets (`44x44px`) | `[PARTIAL / NEEDS FIX]` |
| **4. Backend** | Core Existing Systems (PWA, Watches, 24/7 Radio, Booking, Firebase, Copy) | `[ALREADY WORKING]` *(Must Preserve)* |
| **5. AI & Pastoral** | (a) On-Site RAG AI Spiritual Concierge (10 PDFs) | `[MISSING]` |
| **5. AI & Pastoral** | (b) `/admin` Sermon-to-SEO-Article Generator (Gemini API) | `[MISSING]` |
| **5. AI & Pastoral** | (c) `/admin` Post-Session Verdict & Decree Emailer (Resend + `/partners`) | `[MISSING]` |

---

## 1. Search Engine & AI Discoverability (SEO / GEO)

### 1.1 Rendering & Crawlability — `[PARTIAL / NEEDS FIX]`
- **What works:** All pages are static HTML served directly by GitHub Pages without a client-side SPA build framework, so raw copy exists in the HTML response.
- **Gaps found:**
  - `index.html` (`231.9 KB`) hides Chambers 2–10 (`#mandates`, `#goshen-pillars`, `#services`, `#courtroom-101`, `#resources`, `#logs`, `#videos`, `#forms`, `#gallery`) behind `.chamber-panel { display: none; }` and toggles visibility solely via JavaScript (`activateChamber`) and `?chamber=...` query parameters. Search engines and AI answer engines (ChatGPT Search, Perplexity, Claude) routinely discount or skip `display: none` tabbed content and cannot rank individual ministry services under clean topic URLs.
  - Photo Gallery (`#photo-gallery-container`) and Video Gallery (`#video-gallery-container`) depend on client-side `fetch()` calls (`content/photos/index.json`, GitHub Contents API, and `content/videos/index.json`) after `DOMContentLoaded`.

### 1.2 Dedicated URLs & Per-Page Metadata — `[MISSING]` (Routes) / `[PARTIAL / NEEDS FIX]` (Existing Subpages)
Current repository HTML file inventory (measured directly from the codebase):

| Target v2 Route | Current File / Route | Size | `<title>` | Meta Desc | `<link rel="canonical">` | Open Graph (`og:*`) | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `/` (Home) | `index.html` | `231.9 KB` | Yes | Yes | **Missing** | **0 tags** | `[PARTIAL / NEEDS FIX]` |
| `/about` (3 Mandates, 8 Pillars, 6 Dockets) | None (inside `index.html?chamber=...`) | — | — | — | — | — | `[MISSING]` |
| `/book-session` (Judicial Session Booking) | None (inside `index.html?chamber=courtroom-101&book=1`) | — | — | — | — | — | `[MISSING]` |
| `/partners` (Aaron & Hur International Covering) | `intake.html` (wrong slug) | `17.6 KB` | Yes | Yes | **Missing** | **0 tags** | `[PARTIAL / NEEDS FIX]` |
| `/resources` (10 PDF Library) | None (inside `index.html?chamber=resources`) | — | — | — | — | — | `[MISSING]` |
| `/watches` (24/7 Watch & Hebrew Hub) | `watch-hub.html` (`.html` slug) | `141.5 KB` | Yes | Yes | **Missing** | **0 tags** | `[PARTIAL / NEEDS FIX]` |
| `/admin` (Hidden Staff Desk) | Collision: `admin/index.html` (Decap CMS) vs `admin.html` (Firebase Desk) vs `index.html` Tab 5 | `29.3 KB` | Yes | **Missing** | **Missing** | **0 tags** | `[PARTIAL / NEEDS FIX]` |
| *(Other)* `portal.html` | `portal.html` | `54.6 KB` | Yes | Yes | **Missing** | **0 tags** | `[PARTIAL / NEEDS FIX]` |
| *(Other)* `playlist.html` | `playlist.html` | `27.3 KB` | Yes | **Missing** | **Missing** | **0 tags** | `[PARTIAL / NEEDS FIX]` |
| *(Other)* `privacy.html` | `privacy.html` | `8.4 KB` | Yes | Yes | **Missing** | **0 tags** | `[PARTIAL / NEEDS FIX]` |

- **Critical Findings:**
  - **0 of 7 HTML pages** have `<link rel="canonical">` tags or Open Graph (`og:title`, `og:description`, `og:image`, `og:url`, `og:type`) / Twitter Card metadata.
  - **0 admin/private pages** (`admin.html`, `admin/index.html`, `playlist.html`) carry `<meta name="robots" content="noindex, nofollow">`.
  - Clean directory routes (`/about/index.html`, `/book-session/index.html`, `/partners/index.html`, `/resources/index.html`, `/watches/index.html`, `/admin/index.html`) work natively on GitHub Pages without `.html` extensions and should preserve redirect/compatibility stubs for legacy `.html` links (`watch-hub.html`, `intake.html`, etc.).
  - **Route Collision Warning:** `/admin/` currently holds Decap CMS (`admin/index.html` + `admin/config.yml` targeting `kingdomekklesiaskoinonia.netlify.app` via Netlify Identity). Moving Decap CMS to `/cms/` (or retiring it if unused) is required before consolidating the Staff/Admin Desk cleanly at `/admin/`.

### 1.3 Structured Data (`ReligiousOrganization` JSON-LD) — `[MISSING]`
- **Finding:** `index.html` currently contains **zero** `<script type="application/ld+json">` blocks.
- **Required fields missing from `index.html`:**
  - `@type: "ReligiousOrganization"`
  - Founder / Leader: `Apostle Elizaphan Kamau Mwangi`
  - Address / Area Served: `Juja / Nairobi, Kenya` *(Note: `"Juja"` does not currently appear anywhere in `index.html`)*
  - Official Contact Email: `ekmwangi@kingdomekklesiaskoinonia.org` *(present in footer text, missing from schema)*
  - `sameAs`: YouTube `https://youtube.com/@KingdomEkklesiasKoinonia` and Facebook `https://www.facebook.com/kamaumwangi012` *(current `index.html` links a Facebook share URL `https://www.facebook.com/share/1EV4z8Tq9G/` and does not contain `kamaumwangi012` anywhere)*.

### 1.4 Crawler & AI Discovery Files — `[MISSING]`
- `/robots.txt`: **`[MISSING]`** — Must explicitly allow `Googlebot`, `Bingbot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot` and `Disallow: /admin` (plus `/admin.html`, `/playlist.html`, `/cms`).
- `/sitemap.xml`: **`[MISSING]`** — Must list all canonical public routes (`/`, `/about/`, `/book-session/`, `/partners/`, `/resources/`, `/watches/`, `/portal.html`, `/privacy.html`) and exclude `/admin`.
- `/llms.txt`: **`[MISSING]`** — Must provide a structured, AI-readable directory of KEK's identity, leadership, canonical routes, booking rules (Mon–Fri, 48h advance, EAT/IST timezones), 24/7 Watch Hub, and all 10 foundational PDF decrees/blueprints.

---

## 2. Information Architecture & UX

### 2.1 Homepage Density & Navigation — `[PARTIAL / NEEDS FIX]`
- **Current State:** `index.html` is an overloaded single-page dashboard (`3,762+` lines / `231.9 KB`) featuring **4 simultaneous navigation chrome layers**:
  1. Sticky top header (`Home`, `24/7 Watch Hub`, `Member Portal`, `Aaron & Hur`, `Book Session`, `Install App` + `Hide Rail` toggle).
  2. Collapsible left Governance Rail (`#left-chamber-rail`) with 10 chambers.
  3. In-stage Stepper Bar (`Chamber X of 10`, `Focused Chamber` / `Full Scroll View` mode switch, `Prev` / `Next` buttons).
  4. Persistent bottom 24/7 Radio Footer injected by `kek-nav.js`.
- **Gaps against the clean 5-section funnel target:**
  - Sticky top navbar does **not** carry a compact live EAT/IST Watch pill (instead, the live ribbon is inside the hero and a full-width radio footer sits at the bottom).
  - Hero currently has **3** CTA buttons instead of **2 primary CTAs**.
  - **Missing** a clean **3-card "Choose Your Path" grid** above the fold / below the hero (e.g., *Book a Courts of Heaven Session*, *Enter 24/7 Watch & Radio*, *Partner via Aaron & Hur / Explore Resources*).
  - **Missing** a lazy-loaded **YouTube Welcome / Featured Video facade** on the homepage (`0` YouTube facades on `index.html`).
  - Dual navigation (side Governance Rail + Focused/Full Scroll toggle) adds cognitive load for first-time visitors on mobile and desktop.

### 2.2 Judicial Session Booking Flow — `[PARTIAL / NEEDS FIX]`
- **What is `[ALREADY WORKING]`:**
  - Monday–Friday enforcement & minimum 48-hour advance notice (`MIN_ADVANCE_HOURS = 48`).
  - 4 standard EAT slots (`10:00–11:00`, `11:00–12:00`, `14:00–15:00`, `22:30–23:30` EAT) + dynamic Admin-added slots & date/slot blocking via Firestore (`courtroom_availability/config`, `courtroom_availability_dates`).
  - Live 3-timezone conversion (User Local, Nairobi `Africa/Nairobi`, Jerusalem `Asia/Jerusalem`).
  - Real-time anti-double-booking slot locks (Google Apps Script + Firestore `courtroom_slots`).
  - Confirmation receipt with **Google Calendar link**, **`.ics` Apple/Outlook calendar download**, **WhatsApp confirmation**, and **Email dispatch** (Apps Script / FormSubmit fallback).
- **Gaps to fix:**
  - Currently presented as a **single long vertical form** buried inside Chamber 5 → Tab 3 of `index.html` rather than a dedicated `/book-session` page with a focused **3-step wizard**:
    1. **Step 1:** Select Docket (5 visual docket cards)
    2. **Step 2:** Select Date & Open EAT Slot (with instant local timezone preview)
    3. **Step 3:** Enter Details → Confirmation Receipt (Google/Apple `.ics` Calendar export + WhatsApp/Email confirmation)

### 2.3 Resource Library (10 PDFs) — `[PARTIAL / NEEDS FIX]`
- **What is `[ALREADY WORKING]`:**
  - All 10 PDFs exist in the repository root and are linked in `#resources` with category filter pills (`All (10)`, `Courtroom Manuals`, `Financial & Debt Decrees`, `Goshen & Summons`), live keyword search, and concise 1–2 line summaries.
- **Gaps to fix:**
  - Lives inside hidden Chamber 6 (`#resources`) of `index.html` instead of a dedicated `/resources` page.
  - **Missing file sizes and page counts** on every card (critical for Kenyan mobile users on metered 3G/4G bundles).
  - Exact verified sizes of all 10 repository PDFs (total `460.8 KB`):
    1. `Threshold_of_5787_KEK_Royal_Summons.pdf` — `33.1 KB`
    2. `kek_organizational_profile.pdf` — `35.4 KB`
    3. `heavenly_governance_legislation.pdf` — `41.0 KB`
    4. `courtroom-petition-handbook.pdf` — `96.3 KB`
    5. `Legislation_in_the_Courts_of_Heaven.pdf` — `26.1 KB`
    6. `Aaron_and_Hur_Partner_Coverage.pdf` — `44.5 KB`
    7. `national_legislative_protocols_brief.pdf` — `85.1 KB`
    8. `Courts_of_Heaven_Financial_Decree.pdf` — `38.6 KB`
    9. `Legislative_Blueprint_Debt_Discharge.pdf` — `34.0 KB`
    10. `Legislative_Decree_Alignment_Four_Winds_&_Elements.pdf` — `26.7 KB`
    *(Note: 9 of the 10 PDFs use compressed object streams (`ObjStm`), so exact page counts should be extracted with a proper PDF parser such as `pdf-parse` or `pdfjs-dist` when generating the `/resources` metadata and RAG index.)*

### 2.4 International Giving & Partnership (`/partners`) — `[PARTIAL / NEEDS FIX]`
- **What is `[ALREADY WORKING]`:**
  - `intake.html` (`17.6 KB`) presents the Exodus 17:12 Biblical foundation, 3 Covenant Partnership Tiers (`Covenant Partner`, `Kingdom Vanguard`, `Shield Partner`), and a working Formspree intake dossier form (`https://formspree.io/f/mppapvnl`).
  - `index.html` Chamber 5 Tab 4 lists M-Pesa/Airtel line `+254 727 953 458` and international transfer email `kingdom.ekklesias.inv@gmail.com`.
- **Gaps to fix:**
  - **No `/partners` route** (currently `/intake.html`).
  - `intake.html` lists pricing **exclusively in USD (`$200–$1,000/month`)** — **`GBP` (`£`), `EUR` (`€`), `KES`, and `M-Pesa` are completely absent from `intake.html`**.
  - Missing a clear currency switcher or side-by-side International (`USD` / `GBP` / `EUR` via Card/Bank/SWIFT/Remit) + Kenya/East Africa (`KES` via M-Pesa Paybill/Till/Line `+254 727 953 458`) giving section right on `/partners`.

### 2.5 Admin Isolation — `[PARTIAL / NEEDS FIX]`
- **Critical Security & UX Finding:**
  - The Staff/Admin Desk (`#court-admin`: Appointment Control Desk + Availability & Slot Manager) is **exposed directly on the public homepage (`index.html`)** as Tab 5 of Courts of Heaven (`?chamber=courtroom-101&admin=1`).
  - `index.html` contains a **hardcoded client-side fallback PIN (`KEK-ADMIN-2026`)** readable by anyone viewing page source (`index.html` line ~3314).
  - Admin tooling is fragmented across **4 separate locations**: `index.html` (Tab 5 Appointments & Slot Manager), `admin.html` (Citizens Roster, Academy Courses, Decrees, Audit Ledger), `playlist.html` (500+ Broadcast Playlist), and `admin/index.html` (Decap CMS).
- **Required v2 fix:** Remove `#court-admin` (and the hardcoded fallback PIN) from the public homepage completely, consolidate all staff workflows (Appointments, Slot Manager, Playlist, Citizens/Academy/Decrees, and future AI tools) onto a single hidden, `noindex`, Firebase-Auth-gated `/admin` desk, and block `/admin` in `robots.txt`.

---

## 3. Mobile & Performance Audit (Kenya 3G/4G Focus)

### 3.1 Initial Page Weight & Media Bloat — `[PARTIAL / NEEDS FIX]`
- **HTML/JS Initial Payload:**
  - `index.html`: **`231.9 KB`** uncompressed HTML + `kek-nav.js` (`45.8 KB`) + 2 Google Fonts families + Firebase 10.14.1 ESM modules (`firebase-app`, `firebase-auth`, `firebase-firestore` loaded on initial page load even if the visitor never opens booking or radio!) + 3 client-side JSON/API fetches (`content/photos/index.json`, GitHub API, `content/videos/index.json`).
  - `watch-hub.html`: **`141.5 KB`** uncompressed HTML + `kek-nav.js` (`45.8 KB`) + Firebase SDK.
  - Unused/legacy file `kek-radio.js` (`15.6 KB`) remains in the repo root.
- **Unoptimized Image Assets (Critical on Kenyan 3G/4G):**
  - `Ngomeni_Conference_3.jpg`: **`4.60 MB`**
  - `ikime_6.jpg`: **`4.37 MB`**
  - `Lamu_4.jpg`: **`4.27 MB`**
  - `Mwingi_Women_Prison_3.jpg`: **`4.13 MB`**
  - `Lamu_1.jpg`: **`4.08 MB`**
  - `Lamu_8.jpg`: **`3.02 MB`**
  - `ikime_11.jpg`: **`963.8 KB`**
  - `Ezer_4_Israel_Summit.jpg`: **`894.5 KB`**
  - `ikime_1.jpg`: **`779.0 KB`**
  - `kek-emblem.png`: **`445.5 KB`** *(loaded eagerly in subpage headers!)*
  - **Total raw images:** **`~27.5 MB`**. Even with `loading="lazy"`, any user opening Gallery or Full Scroll View downloads `25+ MB` of unresized camera JPEGs. Converting to responsive WebP (`<=120 KB` gallery photos, `<=25 KB` emblem) will reduce payload by **>95%**.

### 3.2 Lazy-Loading & Lightweight Video Facades — `[PARTIAL / NEEDS FIX]`
- **Working:** Gallery images injected in `index.html` include `loading="lazy"`; `watch-hub.html` keeps `#kek-video-player` iframe `src` empty until clicked.
- **Needs Fix:**
  - `index.html` has **no** lightweight YouTube welcome/featured video facade (poster thumbnail + SVG play button that injects the YouTube iframe only on click).
  - Subpage `<img>` tags (`portal.html`, `intake.html`, `watch-hub.html`, `privacy.html`) lack explicit `width`/`height` attributes (causing CLS) and modern WebP sources.
  - Firebase SDK imports on the public `/` homepage should be deferred or isolated to interactive pages (`/book-session`, `/watches`, `/portal`, `/admin`) so `/` stays ultra-fast (`<35 KB` HTML + minimal JS).

### 3.3 Readability, Mobile Typography, Contrast & Touch Targets — `[PARTIAL / NEEDS FIX]`
- **Readable Line Lengths (`65ch–75ch` / `max-w-3xl`):** **`[MISSING]`** — `0` CSS `ch` limits exist across the site; prose blocks inside `.chamber-panel` stretch across full stage width (`>1000px` / `120+` characters per line).
- **Minimum `16px` Mobile Body Font:** **`[PARTIAL / NEEDS FIX]`** — No explicit `font-size: 16px` mobile floor on `body`; `index.html` contains **39 CSS rules smaller than `0.8rem` (`<12.8px`)** and `watch-hub.html` contains **34 rules smaller than `0.8rem`** (down to `0.64rem`–`0.72rem`), with body card copy frequently set to `0.82rem–0.91rem` (`13px–14.5px`).
- **Color Contrast (`4.5:1+` WCAG AA):** **`[PARTIAL / NEEDS FIX]`**
  - **Passing:** `--gold-bright` (`#e6be49`) on `--navy` (`#0a1628`) = **`10.21:1`** (AAA); `--slate` (`#475569`) on white = **`7.58:1`** (AAA); `#cbd5e1` on `#0a1628` = **`12.21:1`** (AAA).
  - **Failing:** `--gold` (`#c59b27`) used as text on white (`#ffffff`) = **`2.60:1`** (**FAIL**) and on `#f8fafc` = **`2.48:1`** (**FAIL**). Affects `.stepper-tag`, `.log-date`, `.service-number`, `.tier-price`, and gold links on light cards. Fix: use `#8a6508` (**`5.45:1`** on white) for gold text on light surfaces while reserving `#c59b27`/`#e6be49` for dark navy backgrounds and borders.
- **Minimum `44px × 44px` Touch Targets:** **`[PARTIAL / NEEDS FIX]`** — Multiple interactive controls measure under `44px` vertically on mobile: `.mode-btn` (`padding: 5px 10px`), `.step-nav-btn` (`padding: 6px 12px`), `.rail-hide-inner` (`padding: 2px 8px`), `.subtab-btn` (`padding: 8px 13px`), `.filter-pill` (`padding: 7px 13px`), and `.kek-radio-btn-secondary` in `kek-nav.js`.

---

## 4. Existing Backend Systems to Preserve (`[ALREADY WORKING]`)

Every system below is currently live and verified and **MUST NOT be broken** during the v2 refactor:

1. **PWA Manifest & Service Worker (`[ALREADY WORKING]`):**
   - `manifest.json` (`id: "/"`, `short_name: "KEK Portal"`, `theme_color: "#0c1b33"`, 192px & 512px maskable icons) and `service-worker.js` (`CACHE_NAME = 'kek-portal-v6'`, network-first with cache fallback) + `beforeinstallprompt` / `triggerKEKInstall()` modal. *(Note: Update `CORE_ASSETS` and bump cache version whenever new routes are added.)*
2. **Live Nairobi (EAT) & Jerusalem (IST) Watch Clocks & Hebrew Calendar (`[ALREADY WORKING]`):**
   - `window.KEKTimezones` in `kek-nav.js` (dispatches `kek:watch-tick`, computes 8 biblical 3-hour watches anchored to `18:00` `Asia/Jerusalem`, displays Jerusalem IST, Nairobi `Africa/Nairobi` EAT, and User Local TZ).
   - Hebrew Biblical Calendar, 12 Tribes of Israel, and Appointed Feasts (Moedim) engine on `watch-hub.html`.
3. **Millisecond-Synced 24/7 Altar Radio & Live Watchman Takeover (`[ALREADY WORKING]`):**
   - Shared epoch `GLOBAL_RADIO_EPOCH_MS = Date.UTC(2026, 0, 1, 0, 0, 0)` across `watch-hub.html` and `kek-nav.js`.
   - 9 real Archive.org recordings (`2023-05-13-22.15.46-kingdom-ekklesias-koinonia/...`) + Firestore real-time subscriptions to `altar_playlist`, `altar_live/playlist_sync`, and `altar_live/status`.
   - Indefinite rotation (`audio.loop = false`, `ended` auto-advance at `0:00`, `1500ms` `error` recovery, seek clamping), `window.KEK_HUB_RADIO_CONTROL` single-stream delegation, VDO.Ninja broadcaster (`&novideo&audiobitrate=64&autostart&easyexit`, `250px` iframe) & listener (`&view&cleanoutput&noheader&autostart`), and Admin-only `playlist.html` (500+ Archive.org importer & Broadcast to All).
4. **Mon–Fri 48-Hour Booking Rules, EAT Slot-Locking & Admin Availability Manager (`[ALREADY WORKING]`):**
   - Live Google Apps Script endpoint: `https://script.google.com/macros/s/AKfycbxktandxGxdW357N6cs83AmQ8kI0W7GVY-7Cba_VVW9ZivNZP8DUS1QGLrS_XYdP_M2jg/exec` + FormSubmit email fallback (`kingdom.ekklesias.inv@gmail.com`, CC `ekmwangi@kingdomekklesiaskoinonia.org`).
   - Enforces Mon–Fri (with Admin special-weekend override), minimum 48-hour advance notice, 4 default EAT slots (`10:00–11:00`, `11:00–12:00`, `14:00–15:00`, `22:30–23:30` EAT), dynamic custom/blocked slots via Firestore `courtroom_availability/config` & `courtroom_availability_dates/{dateIso}`, real-time slot locks via `courtroom_slots` + Apps Script, Google Calendar/`.ics` export, WhatsApp confirmation (`+254727953458`), and Post-Session Feedback.
5. **Firebase Auth, Cloud Firestore & Member Portal (`[ALREADY WORKING]`):**
   - Project `kek-ministry` (`firebase-config.js`, `firebase.json`, `.firebaserc`) with deployed, hardened `firestore.rules` (Rules v2).
   - `portal.html` (Google / Email / QR Quick-Pass `?autogoogle=1` login, Digital Citizen ID `KEK-2026-XXXX`, Ekklesias Academy `classes_catalog` / `class_enrollments`, Member Dossier `members`, Immutable Audit Ledger `kek_audit_logs`).
   - `admin.html` Executive Command Desk (`members`, `classes_catalog`, `class_enrollments`, `watch_decrees`, `kek_audit_logs`).
   - `intake.html` Formspree endpoint (`https://formspree.io/f/mppapvnl`).
6. **Original KEK Apostolic Ministry Wording (`[ALREADY WORKING]`):**
   - Hero (*"Manifesting the Sons of God • Seated in Heavenly Places, Building on Earth"* / *"Kingdom Ekklesias Koinonia (KEK)"* / *"An Apostolic-Prophetic Governance Assembly..."*), *Who We Are* + *"The Transition from Fellowship to Koinonia"*, *Our Core Governance Mandates* (01–03), *The 8 Pillars of the Goshen Ecosystem* (1–8), and *Our Six Functional Pillars* (01–06).

---

## 5. In-House Low-Cost AI & Pastoral Tools Readiness

### Architectural Prerequisite (Crucial Constraint)
Because `kingdomekklesiaskoinonia.org` is hosted on **GitHub Pages (static files only)**, **Gemini API keys and Resend API keys MUST NEVER be embedded in frontend HTML/JS**. All three tools below require a thin, low-cost serverless API layer:
- **Recommended Zero/Low-Cost Backend:** **Cloudflare Workers** (free tier: 100,000 requests/day, zero cold starts, native Secrets storage, CORS locked to `https://kingdomekklesiaskoinonia.org`) **OR** **Firebase Cloud Functions v2** (requires Blaze plan; integrates natively with Firebase Admin SDK token verification). Either option can verify Firebase Auth ID tokens for `/admin` endpoints and enforce per-IP rate limits on the public Concierge endpoint.

### 5.1 (a) On-Site RAG AI Spiritual Concierge Widget — `[MISSING]`
- **Current Readiness:** **High content readiness** — All 10 foundational PDFs are already in the repository totaling only **`460.8 KB`**, meaning the entire corpus easily fits into a clean chunked knowledge base (and even Gemini context caching!). `window.KEKTimezones` already handles EAT/IST/Local timezone conversion client-side.
- **What Is Needed to Build It:**
  1. **Offline Ingestion Script (Build-time):** Extract clean text from all 10 PDFs (`pdf-parse` / Python `pypdf`), chunk into ~400–600 token passages with `{ docTitle, pdfUrl, section, text }`, and store as a compact grounded index (`knowledge-base.json` + optional embeddings or BM25/hybrid retrieval) hosted inside the Worker/Function.
  2. **Serverless Concierge API (`POST /api/concierge`):**
     - Calls **Gemini 2.5 Flash-Lite / Gemini 2.5 Flash** (`@google/genai` SDK) with strict system instructions: answer **strictly from retrieved KEK PDF passages** with clickable PDF citations, refuse doctrinal fabrication, respond in the user's language (English, Swahili, French, etc.), and compute exact EAT/IST/Local session equivalents.
     - Built-in **3-Question Docket Triage Flow** (maps user situation → one of the 5 Courts of Heaven dockets and returns a deep link to `/book-session/?docket=...`).
     - Hard **Crisis & Pastoral Guardrails**: detects self-harm, abuse, medical emergency, or legal/financial crisis prompts → immediately displays emergency crisis resources + pastoral escalation contact (`+254 727 953 458` / `ekmwangi@kingdomekklesiaskoinonia.org`) without attempting medical/legal/psychiatric advice.
  3. **Lazy-Loaded Frontend Widget:** Tiny `<3 KB` launcher button (`"Ask KEK Concierge"`) that loads the chat UI JS only when clicked (zero impact on Kenya 3G/4G initial load).

### 5.2 (b) `/admin` Sermon-to-SEO-Article Generator (Gemini API) — `[MISSING]`
- **Current Readiness:** **Zero existing implementation**; `admin.html` has no content/AI tab yet, and no `/articles/` or `/teachings/` static blog template exists yet.
- **What Is Needed to Build It:**
  1. **Protected Serverless Endpoint (`POST /api/admin/sermon-to-article`):** Verifies the caller's Firebase Auth ID token belongs to an authorized Admin (`k.mwangi012@gmail.com` or Firestore `role == 'admin'`), then calls **Gemini 2.5 Flash / Pro** with **Structured Output (JSON Schema)** to transform a YouTube transcript / sermon notes / Archive.org audio summary into: SEO `title`, `meta_description`, `slug`, `summary`, H2/H3 structured article body, scripture references, `FAQPage` + `Article` JSON-LD, and social snippets.
  2. **`/admin` Studio UI:** Paste transcript/notes (or YouTube link), review & edit the generated article, copy/download a ready-to-publish static HTML page (or one-click commit via a GitHub App/PAT serverless endpoint to trigger automatic GitHub Pages rebuild + sitemap update).

### 5.3 (c) `/admin` Post-Session Courtroom Verdict & Decree Emailer (Resend + `/partners`) — `[MISSING]`
- **Current Readiness:** **High data readiness** — Booking records already exist in Firestore (`courtroom_bookings`) and Google Apps Script; `kek_audit_logs` already tracks admin actions. However, **Resend is not configured** and no DNS sending verification exists yet.
- **What Is Needed to Build It:**
  1. **Resend Domain Setup (`kingdomekklesiaskoinonia.org`):** Create a Resend account (free tier: 3,000 emails/month, 100/day) and add Resend's SPF, DKIM, and DMARC TXT/MX records to your DNS provider so emails sent from `courtroom@kingdomekklesiaskoinonia.org` or `ekmwangi@kingdomekklesiaskoinonia.org` land in Primary inboxes.
  2. **Protected Serverless Endpoint (`POST /api/admin/send-verdict`):** Verifies Firebase Admin ID token, validates recipient + docket payload, renders a branded KEK navy-and-gold HTML email template (containing the session summary, spoken Courtroom Verdicts & Decrees, scripture anchors, post-session feedback link, and a warm **Aaron & Hur Partnership invitation linking to `https://kingdomekklesiaskoinonia.org/partners`**), sends via **Resend API**, and logs `VERDICT_EMAIL_SENT` to Firestore `kek_audit_logs`.
  3. **`/admin` Verdict Composer UI:** Select any completed appointment from `courtroom_bookings`, draft/review decrees (optional AI formatting assist), preview the email, and send with one click.

---

## 6. Recommended Phased Upgrade Roadmap (On `feat/kek-v2-upgrade`)

1. **Phase 1 — Foundation, SEO/GEO & Clean Multi-Page Architecture:** Add `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `ReligiousOrganization` JSON-LD, per-page canonical + OG tags, and clean static routes (`/`, `/about/`, `/book-session/`, `/partners/`, `/resources/`, `/watches/`, `/admin/` with Decap CMS moved to `/cms/`).
2. **Phase 2 — UX, Mobile & Kenya 3G/4G Optimization:** Streamline `/` into the 5-section funnel with a lightweight YouTube facade, convert booking into the 3-step wizard, add PDF sizes/page counts to `/resources`, add USD/GBP/EUR + KES M-Pesa options to `/partners`, compress gallery images & emblem to WebP, fix gold-on-light contrast (`#8a6508`), enforce `65ch–75ch` prose width, `>=16px` mobile body text, and `44×44px` touch targets.
3. **Phase 3 — Staff Isolation & Security Hardening:** Remove `#court-admin` and the hardcoded fallback PIN from `/`, consolidate all Admin desks onto `noindex` `/admin/` protected strictly by Firebase Auth.
4. **Phase 4 — Serverless AI & Pastoral Tools:** Deploy a Cloudflare Worker (or Firebase Function v2) holding `GEMINI_API_KEY` and `RESEND_API_KEY` to power the 10-PDF RAG Spiritual Concierge widget, `/admin` Sermon-to-SEO-Article Generator, and `/admin` Resend Courtroom Verdict & Decree Emailer.
