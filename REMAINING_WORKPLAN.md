# Kingdom Ekklesias Koinonia (`kingdomekklesiaskoinonia.org`) — Execution Workplan for All Remaining Fixes

- **Source Audit:** `KEK_COMPLETION_AUDIT.md` (Audited against `main` @ `b8e535e`, 2026-12-14)
- **Scope:** Every `[PARTIAL / NEEDS IMPROVEMENT]` and `[REMAINING / NOT DONE]` item across Checklists A, B & Git pre-check
- **Ongoing Monthly Cost:** **$0 / month** (zero paid APIs, zero credit-card services)
- **Total Estimated Effort:** **~3.5 – 4.5 hours** across 5 modular phases
- **Status:** **PAUSED — Awaiting User Approval Before Editing Any Code**

---

## 4 Decisions Needed Before Execution

1. **Git Branching (`P0`):** Fast-forward `feat/kek-v2-upgrade` to `main` (`b8e535e`) or create a fresh `feat/kek-v2-fine-tuning` branch off `main`? *(Default: create `feat/kek-v2-fine-tuning` off `main` so `main` stays frozen at `b8e535e`.)*
2. **3-Video YouTube Facade Grid (`1.1`):** Do you have **3 specific YouTube video URLs / IDs** from `@KingdomEkklesiasKoinonia` to feature on the homepage grid?
3. **JSON-LD Location (`3.2`):** Keep `Nairobi, Kenya` only (per commit `eb9165f`), or include `Juja / Nairobi` in `ReligiousOrganization` JSON-LD?
4. **Footer `Staff Desk` Link (`3.3`) & `/resources/` Filter Labels (`3.4`):** Confirm adding a discreet `Staff Desk` link in the footer bottom bar and whether to rename `/resources/` filter pills to `All`, `Courtroom Manuals`, `Prayer Decrees`, `Governance`.

---

## Phase 0 — Git Branch Alignment (~5 min)

| Task | Audit ID | Action & Files | Verification Test |
| :--- | :---: | :--- | :--- |
| **0.1** | `GIT` | Branch cleanly off `main` (`b8e535e`) onto the approved feature branch so `main` remains untouched. Leave `AGENTS.md` untouched unless asked otherwise. | `git branch -a -v` confirms feature branch active and `main` frozen at `b8e535e`. |

---

## Phase 1 — Public UX, Media & Conversion Fixes (~1 hr 50 min)

| Task | Audit IDs | Exact Fix Required | Exact Files to Modify | Est. Time | Desktop (`1366×800`) & Mobile (`375×812`) Test |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **1.1** | `B6`, `A4` | **3-Video Lazy-Loaded YouTube Facade Grid:** Replace the single dead `data-channel-url` card on `index.html:316-324` with a responsive 3-card `.kek-video-grid` (3 cols desktop / 1 col mobile) with lazy-loaded thumbnails (`loading="lazy"`) and zero iframe scripts until click. Upgrade `assets/kek-video-facade.js` to support `data-yt-id`, `data-yt-playlist`, AND `data-channel-url` fallback cleanly. Update `content/videos/index.json`. | `index.html`<br>`assets/kek-video-facade.js`<br>`assets/kek-theme.css`<br>`content/videos/index.json` | 45 min | Verify `0` YouTube iframe requests on initial load; 3 responsive thumbnails render cleanly; clicking Play mounts `youtube-nocookie.com` iframe (or channel fallback) with zero console errors. |
| **1.2** | `B4` | **Docket Deep-Link, Tab Switch & 5 `"Book [Name] Docket →"` Buttons:** Add 5 individual docket cards with `"Book [Name] Docket →"` buttons in `book-session/index.html` (`#pane-overview`); sync visible docket selector/cards; fix `[data-quick-docket]` (`assets/kek-booking.js:559-565`) to activate `#pane-wizard` tab first + select docket + smooth-scroll to `#booking-wizard`; extend `?docket=` parser (`L600-610`) to match both full titles and short slugs (`personal`, `generational`, `financial`, `ministry`, `territorial`) + smooth-scroll. | `book-session/index.html`<br>`assets/kek-booking.js` | 40 min | Click all 5 `"Book [Name] Docket →"` buttons from *Overview* tab → switches to Wizard, selects exact docket, scrolls to `#booking-wizard`. Test `/book-session/?docket=financial`, `?docket=generational`, and Concierge 3-Q Triage link. |
| **1.3** | `B5` | **International Online Giving Placeholder (`USD/GBP/EUR`):** Add a high-contrast `"💳 Card / International Online Giving (USD / GBP / EUR)"` button placeholder (configurable via `window.KEK_ONLINE_GIVING_URL`, Paystack/Flutterwave/Stripe ready, with clean inline info/fallback notice when unset) beside the M-Pesa/Airtel (`+254 727 953 458`) card on `/partners/` and in `/book-session/#feedback`. | `partners/index.html`<br>`book-session/index.html` | 25 min | Verify M-Pesa (`+254 727 953 458`) and International Card Giving (`USD/GBP/EUR`) cards sit cleanly side-by-side on desktop and stack cleanly on `375×812` with `>=44px` tap targets. |

---

## Phase 2 — Mobile Header Consolidation & Ergonomics Polish (~1 hr 15 min)

| Task | Audit IDs | Exact Fix Required | Exact Files to Modify | Est. Time | Desktop (`1366×800`) & Mobile (`375×812`) Test |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **2.1** | `B2` | **Compact Single-Row Mobile Navbar (`<768px`):** Add a mobile-visible `.kek-nav-mobile-cta` (`Book Session`) beside the Logo and single `☰` Hamburger toggle inside `.kek-navbar-inner` (`flex-wrap: nowrap`) so `375×812` displays `[Logo] [Book Session] [☰]` on one compact sticky row with `>=44px` tap targets. | `assets/kek-shell.js`<br>`assets/kek-theme.css` | 30 min | Load all public routes at `375×812`: verify single sticky row (`Logo + Book Session + ☰`), zero multi-row wrapping, zero horizontal overflow (`scrollWidth <= 375`). |
| **2.2** | `B2`, `A7` | **Retire Legacy `kek-nav.js` on `portal.html`:** Migrate `portal.html` to `assets/kek-theme.css` + `#kek-header-mount` + `#kek-footer-mount` + `assets/kek-ai-config.js` + `assets/kek-shell.js` (removing inline multi-row `<header>` and legacy `kek-nav.js` left rail / Focused-Full Scroll toggle); guard `#logout-btn` with `?.` (keeping `#dash-logout-btn`); update dashboard links (`L707-709`) to `book-session/`, `book-session/#feedback`, `watches/`; enforce `>=44px` tabs/inputs. | `portal.html` | 25 min | Load `/portal.html` at `375×812` and `1366×800`: zero left Governance Rail, zero `"Show Chambers Rail"` bar, Google/Email/QR login + Citizen Dashboard + Sign Out intact. |
| **2.3** | `A7` | **Mobile Typography (`>=16px`), Touch Targets (`>=44px`) & Lazy-Load Polish:** Remove shadowing inline `body` override in `watches/index.html:47-52` and enforce `min-height: 44px` on `.h-month-tab` on mobile; raise `.kek-concierge-close` (`44×44px`), `.kek-c-chip` (`44px` mobile), and `.kek-concierge-input` (`16px` mobile) in `assets/kek-concierge.js`; add `loading="lazy" decoding="async"` to `partners/index.html:274`. | `watches/index.html`<br>`assets/kek-concierge.js`<br>`partners/index.html` | 20 min | On `375×812`: computed `body` font-size `>=16px` across all routes; Concierge close/chips & Hebrew calendar month tabs `>=44px`; zero iOS focus zoom. |

---

## Phase 3 — SEO / GEO Crawler Hardening, Footer Staff Desk & Resources Polish (~35 min)

| Task | Audit IDs | Exact Fix Required | Exact Files to Modify | Est. Time | Desktop & Mobile / CLI Test |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **3.1** | `B1` | **RFC 9309 `robots.txt` Hardening:** Mirror `Disallow: /admin`, `/admin/`, `/admin.html`, `/cms`, `/cms/`, `/playlist.html` under all 5 named bot blocks (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`) alongside `Allow: /`. | `robots.txt` | 10 min | Inspect `/robots.txt`: every named bot explicitly allows `/` and blocks `/admin`, `/admin/`, `/admin.html`, `/cms/`, `/playlist.html`. |
| **3.2** | `A3`, `B1` | **JSON-LD Location Alignment (`Juja` Decision):** Keep `Nairobi, Kenya` only OR add `Juja / Nairobi` in `ReligiousOrganization` JSON-LD on `index.html:98-106` per user decision #3. | `index.html` *(if requested)* | 5 min | Validate `<script type="application/ld+json">` via `JSON.parse()` + inspect `addressLocality`/`areaServed`. |
| **3.3** | `B3` | **Discreet Footer `"Staff Desk"` Link:** Add a muted `Staff Desk` link (`href="${ROOT}admin/"`, `rel="nofollow"`) inside `.kek-footer-bottom` in `assets/kek-shell.js` (per user decision #4), keeping zero passcode boxes anywhere on public pages. | `assets/kek-shell.js` | 10 min | Scroll to footer on `/` and `/book-session/`: discreet `Staff Desk` link (`>=44px` mobile tap target) opens `/admin/` Firebase sign-in screen. |
| **3.4** | `A6` | **Resources PDF #10 URL Encoding & Filter Labels:** Encode `Legislative_Decree_Alignment_Four_Winds_%26_Elements.pdf` at `resources/index.html:235`; align filter tab labels to `All`, `Courtroom Manuals`, `Prayer Decrees`, `Governance` per user decision #4. | `resources/index.html` | 10 min | Open `/resources/`: test all filter pills + search + click PDF #10 download (`HTTP 200`). |

---

## Phase 4 — Phase 4 AI & Pastoral Backend Telemetry & Config Cleanup (~25 min)

| Task | Audit IDs | Exact Fix Required | Exact Files to Modify | Est. Time | Verification Test |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **4.1** | `A8(d)` | **Firestore Audit Logging on Verdict & Testimony Emails:** Call `await writeAuditLog(...)` with `VERDICT_EMAIL_SENT` and `TESTIMONY_REQUEST_SENT` after successful dispatch in `admin/index.html:1280-1308`, and refresh the Audit Ledger table. | `admin/index.html` | 15 min | Sign in to `/admin/`, send test Verdict & Testimony emails → verify `VERDICT_EMAIL_SENT` & `TESTIMONY_REQUEST_SENT` entries appear in Firestore `kek_audit_logs` (*Audit Ledger* tab). |
| **4.2** | `A8(b)` | **Clean Canonical URLs in `kek-ai-config.js` & Bump SW Cache:** Replace legacy `index.html?chamber=...` / `intake.html` in `assets/kek-ai-config.js:17-19` with `book-session/`, `partners/`, `testimonies/`, and bump `service-worker.js` cache to `kek-portal-v8` upon completion. | `assets/kek-ai-config.js`<br>`service-worker.js` | 10 min | Test AI Concierge on `/`, `/about/`, `/portal.html`: verify zero 404s, working 3-Q triage deep-links, and clean SW activation. |

---

## Phase 5 — Final Verification & Zero-Regression Gate (~25 min)

1. `node --check` on all `.js` files + JSON / XML / JSON-LD validation + secret/PIN grep scan.
2. Local preview server (`127.0.0.1:8765`) full walkthrough at **Desktop (`1366×800`)** and **Mobile (`375×812`)** across all 10 routes with zero uncaught JS console errors and zero `HTTP 404`s.
3. Re-verify all 7 Checklist C Preservation items (PWA, EAT/IST clocks, 24/7 synced radio, Mon–Fri 48-hr booking & slot-locking, Firebase Auth/portal, original KEK wording, zero exposed keys/PINs).
4. Update `KEK_COMPLETION_AUDIT.md` so all fixed items are recorded `[DONE & VERIFIED]` with line citations, and present `git diff --stat` before any push or merge.
