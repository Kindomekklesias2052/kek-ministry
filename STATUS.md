# Project Status: Kingdom Ekklesias Koinonia (KEK) Website
**Last Updated:** 2026-12-24

## Current Objective
- Maintain SEO health, Google Search Console indexing, dynamic newsletter display, universal AI form autofill assistance across all existing and future forms, and seamless Android app & web navigation across `https://kingdomekklesiaskoinonia.org/`.

## Recently Completed
- `newsletters.html`, `newsletter/index.html`, `newsletters/index.html` & `404.html`: Added clean redirect routes for `/newsletter` (`/newsletter/`) and `/newsletters` (`/newsletters/`) -> `/newsletters.html`, removed the unused top-level Firebase ESM import that could block startup on slow mobile connections, rendered `data/newsletters.json` immediately without waiting on Render.com cold starts (4.5s background timeout), formatted Markdown headings/bold/links cleanly, and wired per-issue `🔗 Share` to the KEK Share Modal (`kek-portal-v38`).
- `assets/kek-theme.css`, `assets/kek-shell.js`, `scripts/shell-template.mjs` & `newsletters.html`: Fixed mobile/Android-app top navbar overflow on 320px–390px phone screens so the crisp 3-line toggle (`#kek-mobile-menu-btn` with animated 3-bar-to-`✕` icon) stays pinned on the top-right corner, raised `.kek-navbar` (`z-index: 2550`) + tap-outside backdrop (`2540`) above `✨ Ask KEK AI` and the bottom radio bar, added Android safe-area-inset support, and migrated `newsletters.html` from legacy `kek-nav.js` to the unified `kek-shell.js` navigator (`kek-portal-v37`).
- `downloads/KEK-Portal.apk`, `.well-known/assetlinks.json` & `manifest.json`: Built and cryptographically signed the official fullscreen **KEK Portal Android App (`org.kingdomekklesiaskoinonia.app`, 414.8 KB, Android 6.0+ / Target SDK 35)** with Digital Asset Links (`SHA-256` verified), 4 long-press home-screen shortcuts, and download links across the homepage install modal, footer, mobile navigator, and Ask KEK AI (`kek-portal-v36`).
- `assets/kek-shell.js`, `assets/kek-concierge.js` & `.agent/rules/form-autofill.md`: Added **Universal Form AI Auto-Fill Engine** across all website forms (Booking, Post-Session Feedback, Aaron & Hur Partner Dossier, Breakthrough Testimony, Member Dossier, Watchman Decree) + automatic `MutationObserver` discovery & `buildSchemaFromDomForm()` so **every future `<form>`** automatically gets a **`✍️ Auto-Fill with KEK AI`** assistant (`kek-portal-v35`).
- `assets/kek-booking.js` (`c984266`): Added prominent green **Booking Successful & Slot Locked** receipt, automatic form reset, and **➕ Book Another Session** refresh button.
- `assets/kek-concierge.js` (`809c4a0`, `14ab912`, `d8f131a`): Added live-slot **Guided Booking Agent** (soonest open Firestore dates + auto-fill), instant verified Contacts & Giving/Paybill/USDT cards, and direct command-based page navigation.
- `sitemap.xml`, `newsletters.html` & `google8cbc2725124a9c97.html`: Verified Google Search Console ownership, submitted XML sitemap with 11 discovered pages, and configured collapsible newsletter UI with dynamic `BlogPosting` JSON-LD and Open Graph tags.
- `assets/kek-shell.js` (`4c9adc4`, `5a64627`): Fixed bottom 24/7 Altar Radio `▶ Listen 24/7` single-gesture playback + `⏳ Connecting...` feedback; upgraded mobile `☰` menu to Quick-Jump grade **KEK Sanctuary Navigator** while keeping floating Quick Jump desktop-only.
- `watches/index.html` & `assets/kek-video-facade.js` (`1b12072`, `fb1792a`, `af6a499`): Set default Google Meet (`https://meet.google.com/efz-ntwv-ipt`) for all 8 watches, added Admin Screen-Share Google Meet capture, Fullscreen/Collapse controls across all video stages, and 1-click Watch/Meet browser recorder.
- `giving/index.html` & `aaron-and-hur/index.html` (`eac62d2`): Added scannable **USDT (TRC-20)** QR code (`TC5M8Aaq2bevXFnciLiVG9V1Ve8kQi2CQq`) and 1-click copy; disconnected legacy Netlify `cms/` (`1c604af`).

## Open Issues / Blockers
- Remove mistakenly submitted `/newsletters.html` from Google Search Console Sitemaps table (actual `/sitemap.xml` is operating normally).
- **Paystack Online Checkout Pending KYC:** `giving/index.html` and `aaron-and-hur/index.html` await the live Paystack Payment Page URL (`https://paystack.shop/pay/...`) or `pk_live_...` key once approved.

## Next Exact Step
- Review Google Search Console URL inspection results once crawler finishes indexing discovered pages, and wire live Paystack checkout into `giving/index.html` and `aaron-and-hur/index.html` when KYC completes.
