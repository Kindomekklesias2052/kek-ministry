/**
 * Kingdom Ekklesias Koinonia (KEK) — Unified v2 Shell (Phase 1.1)
 * Renders:
 *  1. Single sticky top navbar with compact live EAT / IST Watch pill + mobile drawer (NO left Governance Rail!)
 *  2. Clean site footer (NO public /admin link)
 *  3. Lightweight live EAT/IST clock + lazy-loaded 24/7 radio bar + lazy AI Concierge launcher (<2 KB)
 * Zero eager Firebase SDK downloads on non-interactive pages like `/` (Kenya 3G/4G fast!).
 */
(function () {
  if (window.__KEK_SHELL_READY__) return;
  window.__KEK_SHELL_READY__ = true;

  const path = window.location.pathname || "/";
  const cleanSegments = path.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
  const isFileEnd = cleanSegments.length > 0 && cleanSegments[cleanSegments.length - 1].includes(".");
  const depth = isFileEnd ? cleanSegments.length - 1 : cleanSegments.length;
  const ROOT = depth > 0 ? "../".repeat(depth) : "./";
  const activeRoute = (document.body.getAttribute("data-kek-route") || "home").toLowerCase();

  // =========================================================================
  // 1. TIMEZONE & 8 BIBLICAL WATCHES ENGINE (Jerusalem IST + Nairobi EAT + Local)
  // =========================================================================
  const JERUSALEM_WATCHES = [
    { index: 1, name: "1st Watch • Evening Gate", window: "18:00–21:00 IST" },
    { index: 2, name: "2nd Watch • Night Shield", window: "21:00–00:00 IST" },
    { index: 3, name: "3rd Watch • Midnight Command", window: "00:00–03:00 IST" },
    { index: 4, name: "4th Watch • Morning Breakthrough", window: "03:00–06:00 IST" },
    { index: 5, name: "5th Watch • Dawn Altar", window: "06:00–09:00 IST" },
    { index: 6, name: "6th Watch • Marketplace Decree", window: "09:00–12:00 IST" },
    { index: 7, name: "7th Watch • Midday Alignment", window: "12:00–15:00 IST" },
    { index: 8, name: "8th Watch • Ninth Hour Gate", window: "15:00–18:00 IST" }
  ];

  function formatClock(date, timeZone) {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).format(date);
    } catch (_) {
      return date.toTimeString().slice(0, 8);
    }
  }

  function formatShortClock(date, timeZone) {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).format(date);
    } catch (_) {
      return date.toTimeString().slice(0, 5);
    }
  }

  function getJerusalemWatchIndex(now = new Date()) {
    const hh = Number(
      new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hour12: false }).format(now)
    );
    const shifted = (hh - 18 + 24) % 24;
    return Math.floor(shifted / 3) + 1;
  }

  function getThreeTimezones(now = new Date()) {
    let localZone = "Africa/Nairobi";
    try {
      localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Nairobi";
    } catch (_) {}
    let shortTz = "EAT";
    try {
      const parts = new Intl.DateTimeFormat("en-US", { timeZone: localZone, timeZoneName: "short" }).formatToParts(now);
      shortTz = parts.find((p) => p.type === "timeZoneName")?.value || localZone;
    } catch (_) {}
    return {
      jerusalem: { time: formatClock(now, "Asia/Jerusalem"), short: formatShortClock(now, "Asia/Jerusalem"), zoneLabel: "IST" },
      nairobi: { time: formatClock(now, "Africa/Nairobi"), short: formatShortClock(now, "Africa/Nairobi"), zoneLabel: "EAT" },
      local: { time: formatClock(now, localZone), short: formatShortClock(now, localZone), zone: localZone, shortTz, badge: `${localZone} (${shortTz})` }
    };
  }

  function getActiveWatchInfo(now = new Date()) {
    const idx = getJerusalemWatchIndex(now);
    const w = JERUSALEM_WATCHES[idx - 1] || JERUSALEM_WATCHES[0];
    const tz = getThreeTimezones(now);
    const isPeakCorporateWatch = idx === 3 || idx === 8;
    return {
      watchIndex: idx,
      watchName: `${w.name} (${w.window})`,
      watchShort: `W${idx} • ${w.name.split("•")[1]?.trim() || w.name}`,
      isPeakCorporateWatch,
      timezones: tz
    };
  }

  if (!window.KEKTimezones) {
    window.KEKTimezones = {
      getJerusalemWatchIndex,
      getThreeTimezones,
      getActiveWatchInfo,
      renderThreeTimezoneStrip(containerEl, now = new Date()) {
        if (!containerEl) return null;
        const info = getActiveWatchInfo(now);
        const tz = info.timezones;
        containerEl.innerHTML = `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;">
            <div style="background:#0c1b33;color:#f8fafc;border:1px solid rgba(197,155,39,0.45);border-left:4px solid #e6be49;border-radius:10px;padding:12px;">
              <div style="font-size:0.72rem;color:#e6be49;font-weight:700;text-transform:uppercase;">Nairobi (EAT — Home Hub)</div>
              <div style="font-family:monospace;font-size:1.15rem;font-weight:800;margin:2px 0;">${tz.nairobi.time}</div>
              <div style="font-size:0.75rem;color:#cbd5e1;">Africa/Nairobi (EAT)</div>
            </div>
            <div style="background:#0c1b33;color:#f8fafc;border:1px solid rgba(197,155,39,0.45);border-left:4px solid #e6be49;border-radius:10px;padding:12px;">
              <div style="font-size:0.72rem;color:#e6be49;font-weight:700;text-transform:uppercase;">Jerusalem (Zion Standard)</div>
              <div style="font-family:monospace;font-size:1.15rem;font-weight:800;margin:2px 0;">${tz.jerusalem.time}</div>
              <div style="font-size:0.75rem;color:#cbd5e1;">${info.watchName}</div>
            </div>
            <div style="background:#0c1b33;color:#f8fafc;border:1px solid rgba(197,155,39,0.45);border-left:4px solid #e6be49;border-radius:10px;padding:12px;">
              <div style="font-size:0.72rem;color:#e6be49;font-weight:700;text-transform:uppercase;">Your Local Timezone</div>
              <div style="font-family:monospace;font-size:1.15rem;font-weight:800;margin:2px 0;">${tz.local.time}</div>
              <div style="font-size:0.75rem;color:#cbd5e1;">${tz.local.badge}</div>
            </div>
          </div>
        `;
        return info;
      }
    };
  }

  const KEK_JUMP_GROUPS = [
    {
      heading: "Main Sanctuary",
      items: [
        { icon: "🏛️", label: "Home", href: `${ROOT}`, route: "home" },
        { icon: "🤖", label: "Download Android App (.apk)", href: `${ROOT}downloads/KEK-Portal.apk` },
        { icon: "📰", label: "Daily KEK Newsletters", href: `${ROOT}newsletters.html`, route: "newsletters" },
        { icon: "▶️", label: "Teachings & Video Broadcasts", href: `${ROOT}#teachings` },
        { icon: "🙌", label: "Breakthrough Testimonies", href: `${ROOT}testimonies/`, route: "testimonies" },
        { icon: "🎓", label: "Member & Academy Portal", href: `${ROOT}portal.html`, route: "portal" },
        { icon: "🔐", label: "Verify KEK Certificate", href: `${ROOT}verify/`, route: "verify" }
      ]
    },
    {
      heading: "Stewardship & Covering",
      items: [
        { icon: "💛", label: "Love Offering, Gift & Co-partnership", href: `${ROOT}giving/`, route: "giving" },
        { icon: "💳", label: "NCBA Paybill & Card Giving", href: `${ROOT}giving/#giving-channels` },
        { icon: "🛡️", label: "Aaron & Hur Intercession", href: `${ROOT}aaron-and-hur/`, route: "aaron-and-hur" },
        { icon: "📋", label: "Aaron & Hur Intake Dossier", href: `${ROOT}aaron-and-hur/#enroll-dossier` }
      ]
    },
    {
      heading: "Courtrooms & 24/7 Altar",
      items: [
        { icon: "⚖️", label: "Book 1-on-1 Prayer Session", href: `${ROOT}book-session/`, route: "book-session" },
        { icon: "📝", label: "Post-Session Feedback", href: `${ROOT}book-session/#feedback` },
        { icon: "🕯️", label: "24/7 Watch & Hebrew Hub", href: `${ROOT}watches/`, route: "watches" },
        { icon: "📚", label: "Resources & Decrees", href: `${ROOT}resources/`, route: "resources" }
      ]
    },
    {
      heading: "About & Goshen Ecosystem",
      items: [
        { icon: "📖", label: "Who We Are & Koinonia", href: `${ROOT}about/#about`, route: "about" },
        { icon: "📰", label: "Daily KEK Newsletters", href: `${ROOT}newsletters.html`, route: "newsletters" },
        { icon: "👑", label: "Core Governance Mandates", href: `${ROOT}about/#mandates` },
        { icon: "🌾", label: "Goshen Pillars", href: `${ROOT}about/#goshen-pillars` },
        { icon: "⚙️", label: "Functional Pillars", href: `${ROOT}about/#services` },
        { icon: "🗂️", label: "Ministry Work Log", href: `${ROOT}about/#logs` },
        { icon: "🤝", label: "Engage & Onboarding Forms", href: `${ROOT}about/#forms` },
        { icon: "🖼️", label: "Regional Photo Gallery", href: `${ROOT}about/#gallery` },
        { icon: "🔒", label: "Privacy & Confidentiality", href: `${ROOT}privacy.html`, route: "privacy" }
      ]
    }
  ];

  function renderJumpGroupsHtml() {
    return KEK_JUMP_GROUPS.map(
      (g) => `
      <div class="kek-jump-group" data-jump-group>
        <div class="kek-jump-group-title">${g.heading}</div>
        ${g.items
          .map(
            (it) =>
              `<a href="${it.href}" class="kek-jump-link${it.route && activeRoute === it.route ? " is-active" : ""}" data-jump-link><span class="kek-jump-ico" aria-hidden="true">${it.icon}</span><span>${it.label}</span></a>`
          )
          .join("")}
      </div>`
    ).join("");
  }

  function bindJumpFilter(containerEl, inputEl) {
    if (!containerEl || !inputEl) return;
    inputEl.addEventListener("input", () => {
      const q = inputEl.value.toLowerCase().trim();
      containerEl.querySelectorAll("[data-jump-group]").forEach((grp) => {
        let visibleInGroup = 0;
        grp.querySelectorAll("[data-jump-link]").forEach((a) => {
          const match = !q || a.textContent.toLowerCase().includes(q);
          a.style.display = match ? "flex" : "none";
          if (match) visibleInGroup++;
        });
        grp.style.display = visibleInGroup > 0 ? "block" : "none";
      });
    });
  }

  // =========================================================================
  // 2. SINGLE STICKY TOP NAVBAR + COMPACT LIVE EAT/IST PILL
  // =========================================================================
  const headerMount = document.getElementById("kek-header-mount");
  if (headerMount) {
    if (!headerMount.querySelector(".kek-navbar")) {
      const navItems = [
        { key: "home", label: "Home", href: `${ROOT}` },
        { key: "about", label: "About", href: `${ROOT}about/` },
        { key: "watches", label: "Watches", href: `${ROOT}watches/` },
        { key: "resources", label: "Resources", href: `${ROOT}resources/` },
        { key: "newsletters", label: "Newsletters", href: `${ROOT}newsletters.html` },
        { key: "aaron-and-hur", label: "Aaron &amp; Hur Intercession", href: `${ROOT}aaron-and-hur/` },
        { key: "giving", label: "Giving", href: `${ROOT}giving/` },
        { key: "testimonies", label: "Testimonies", href: `${ROOT}testimonies/` },
        { key: "portal", label: "Portal", href: `${ROOT}portal.html` }
      ];

      headerMount.innerHTML = `
        <header class="kek-navbar">
          <div class="kek-navbar-inner">
            <a href="${ROOT}" class="kek-nav-brand">
              <img src="${ROOT}assets/img/kek-emblem.webp" onerror="this.onerror=null;this.src='${ROOT}kek-emblem.png';" alt="Kingdom Ekklesias Koinonia Emblem" width="38" height="38">
              <span>KEK</span>
            </a>

            <a href="${ROOT}watches/" class="kek-watch-pill" id="kek-top-watch-pill" title="Live Nairobi EAT &amp; Jerusalem IST Altar Watch">
              <span class="kek-watch-dot" aria-hidden="true"></span>
              <span id="kek-top-watch-text">Live EAT / IST Watch</span>
            </a>

            <div class="kek-nav-mobile-actions">
              <a href="${ROOT}newsletters.html" class="kek-nav-mobile-cta kek-nav-mobile-cta-alt${activeRoute === "newsletters" ? " is-active" : ""}">📰 <span class="kek-mobile-cta-label">News</span></a>
              <a href="${ROOT}book-session/" class="kek-nav-mobile-cta${activeRoute === "book-session" ? " is-active" : ""}">⚖️ <span class="kek-mobile-cta-label">Book</span></a>
              <button type="button" class="kek-menu-toggle" id="kek-mobile-menu-btn" aria-expanded="false" aria-controls="kek-main-nav" aria-label="Open Navigation Menu">
                <span class="kek-hamburger" aria-hidden="true"><span></span><span></span><span></span></span>
              </button>
            </div>

            <nav class="kek-nav-links" id="kek-main-nav" aria-label="Primary Navigation">
              ${navItems
                .map(
                  (item) =>
                    `<a href="${item.href}" class="kek-nav-link${activeRoute === item.key ? " is-active" : ""}">${item.label}</a>`
                )
                .join("")}
              <a href="${ROOT}book-session/" class="kek-nav-cta${activeRoute === "book-session" ? " is-active" : ""}">⚖️ Book Session</a>
            </nav>
          </div>
        </header>
      `;
    }

    // Ensure mobile actions stay compact so the 3-line toggle never clips offscreen on 320px-390px phones
    const mobileActions = headerMount.querySelector(".kek-nav-mobile-actions");
    if (mobileActions) {
      let nlMobileBtn = mobileActions.querySelector('a[href*="newsletters.html"]');
      if (!nlMobileBtn) {
        nlMobileBtn = document.createElement("a");
        nlMobileBtn.href = `${ROOT}newsletters.html`;
        nlMobileBtn.className = `kek-nav-mobile-cta kek-nav-mobile-cta-alt${activeRoute === "newsletters" ? " is-active" : ""}`;
        nlMobileBtn.innerHTML = `📰 <span class="kek-mobile-cta-label">News</span>`;
        mobileActions.insertBefore(nlMobileBtn, mobileActions.firstChild);
      }
      const bookMobileBtn = mobileActions.querySelector('a[href*="book-session"]');
      if (bookMobileBtn && /book\s+session/i.test(bookMobileBtn.textContent || "")) {
        bookMobileBtn.innerHTML = `⚖️ <span class="kek-mobile-cta-label">Book</span>`;
      }
    }

    const menuBtn = document.getElementById("kek-mobile-menu-btn");
    if (menuBtn && !menuBtn.querySelector(".kek-hamburger")) {
      menuBtn.innerHTML = `<span class="kek-hamburger" aria-hidden="true"><span></span><span></span><span></span></span>`;
    }
    const mainNav = document.getElementById("kek-main-nav");
    let mobileBackdrop = document.getElementById("kek-mobile-nav-backdrop");
    if (!mobileBackdrop) {
      mobileBackdrop = document.createElement("div");
      mobileBackdrop.id = "kek-mobile-nav-backdrop";
      mobileBackdrop.className = "kek-mobile-nav-backdrop";
      document.body.appendChild(mobileBackdrop);
    }
    if (mainNav && !mainNav.querySelector("#kek-mobile-nav-rich")) {
      const richMobile = document.createElement("div");
      richMobile.id = "kek-mobile-nav-rich";
      richMobile.className = "kek-mobile-nav-rich";
      richMobile.innerHTML = `
        <div class="kek-mobile-nav-head">
          <div>
            <div class="kek-jump-title">🧭 KEK Sanctuary Navigator</div>
            <div class="kek-jump-sub">Jump directly to any page or section</div>
          </div>
          <button type="button" id="kek-mobile-nav-close" class="kek-jump-close" aria-label="Close Navigation Menu">&times;</button>
        </div>
        <div class="kek-jump-search-wrap">
          <input type="search" id="kek-mobile-nav-filter" class="kek-jump-search" placeholder="Filter sections (e.g. Giving, Goshen, Watch)..." aria-label="Filter navigation links">
        </div>
        <div class="kek-mobile-nav-body">
          ${renderJumpGroupsHtml()}
        </div>
        <div class="kek-mobile-nav-foot">
          <a href="${ROOT}book-session/" class="kek-btn-gold" style="width:100%;min-height:44px;font-size:0.86rem;" data-jump-link>⚖️ Book 1-on-1 Prayer Session</a>
          <button type="button" class="kek-btn-outline" style="width:100%;min-height:44px;font-size:0.84rem;" data-kek-share="">🔗 Share Any KEK Link</button>
        </div>
      `;
      mainNav.appendChild(richMobile);
      mainNav.classList.add("has-rich-mobile-nav");
      bindJumpFilter(richMobile, richMobile.querySelector("#kek-mobile-nav-filter"));
    }

    const setMobileNavOpen = (open) => {
      if (!mainNav || !menuBtn) return;
      mainNav.classList.toggle("is-open", open);
      menuBtn.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close Navigation Menu" : "Open Navigation Menu");
      mobileBackdrop?.classList.toggle("is-open", open);
      document.body.classList.toggle("kek-mobile-nav-locked", open);
    };

    menuBtn?.addEventListener("click", () => {
      setMobileNavOpen(!mainNav.classList.contains("is-open"));
    });
    mobileBackdrop?.addEventListener("click", () => setMobileNavOpen(false));
    mainNav?.querySelector("#kek-mobile-nav-close")?.addEventListener("click", () => setMobileNavOpen(false));
    mainNav?.addEventListener("click", (e) => {
      if (e.target.closest("[data-jump-link]") || e.target.closest("[data-kek-share]")) {
        setMobileNavOpen(false);
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 1180 && mainNav?.classList.contains("is-open")) {
        setMobileNavOpen(false);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mainNav?.classList.contains("is-open")) setMobileNavOpen(false);
    });
  }

  // =========================================================================
  // 3. CLEAN PUBLIC FOOTER (ZERO /admin EXPOSURE)
  // =========================================================================
  const footerMount = document.getElementById("kek-footer-mount");
  if (footerMount && !footerMount.querySelector(".kek-footer")) {
    footerMount.innerHTML = `
      <footer class="kek-footer">
        <div class="kek-footer-grid">
          <div>
            <h4>Kingdom Ekklesias Koinonia (KEK)</h4>
            <p style="font-size:0.88rem;line-height:1.65;margin:0 0 10px;">
              An Apostolic-Prophetic Governance Assembly led by <strong>Apostle Elizaphan Kamau Mwangi</strong> (Nairobi, Kenya). Manifesting the Sons of God &bull; Seated in Heavenly Places, Building on Earth.
            </p>
            <p style="font-size:0.84rem;margin:0;">
              WhatsApp Desk: <a href="https://wa.me/254727953458" target="_blank" rel="noopener noreferrer" style="display:inline;min-height:auto;color:#e6be49;">+254 727 953 458</a><br>
              Email: <a href="mailto:ekmwangi@kingdomekklesiaskoinonia.org" style="display:inline;min-height:auto;color:#e6be49;">ekmwangi@kingdomekklesiaskoinonia.org</a>
            </p>
          </div>
          <div>
            <h4>Sanctuary Routes</h4>
            <ul>
              <li><a href="${ROOT}about/">Who We Are, Mandates &amp; Goshen Pillars</a></li>
              <li><a href="${ROOT}book-session/">Courtrooms of Heaven Sessions (1-on-1 Prayer)</a></li>
              <li><a href="${ROOT}watches/">24/7 Tabernacle of David Watch &amp; Radio</a></li>
              <li><a href="${ROOT}resources/">Resources, Handbooks &amp; Decrees</a></li>
              <li><a href="${ROOT}newsletters.html">Daily KEK Newsletters &amp; Publications</a></li>
              <li><a href="${ROOT}aaron-and-hur/">Aaron &amp; Hur Intercession</a></li>
              <li><a href="${ROOT}giving/">Love Offering, Love Gift &amp; Co-partnership</a></li>
              <li><a href="${ROOT}testimonies/">Verified Breakthrough Testimonies</a></li>
            </ul>
          </div>
          <div>
            <h4>Community &amp; Portals</h4>
            <ul>
              <li><a href="${ROOT}portal.html">Member &amp; Journey of Sonship Academy Portal</a></li>
              <li><a href="${ROOT}verify/">🔐 Verify Official KEK Certificate</a></li>
              <li><a href="${ROOT}downloads/KEK-Portal.apk" download="KEK-Portal.apk">📲 Download KEK Android App (.apk)</a></li>
              <li><a href="https://youtube.com/@KingdomEkklesiasKoinonia" target="_blank" rel="noopener noreferrer">YouTube (@KingdomEkklesiasKoinonia) ↗</a></li>
              <li><a href="https://www.facebook.com/kamaumwangi012" target="_blank" rel="noopener noreferrer">Facebook (@kamaumwangi012) ↗</a></li>
              <li><a href="https://chat.whatsapp.com/KicB3kPctrrHHZpieyfPfA" target="_blank" rel="noopener noreferrer">KEK WhatsApp Community ↗</a></li>
              <li><a href="https://t.me/+_ehoRz2YkgA3M2Nk" target="_blank" rel="noopener noreferrer">Telegram Ekklesia Channel ↗</a></li>
              <li><a href="${ROOT}privacy.html">Privacy &amp; Pastoral Confidentiality</a></li>
              <li><button type="button" data-kek-share="" style="background:none;border:none;color:#e6be49;font-family:inherit;font-size:0.9rem;font-weight:700;cursor:pointer;padding:0;min-height:44px;display:inline-flex;align-items:center;">🔗 Share KEK Portal Links</button></li>
            </ul>
          </div>
        </div>
        <div class="kek-footer-bottom">
          <span>&copy; 2026 Kingdom Ekklesias Koinonia (KEK). All Rights Reserved.</span>
          <span style="display:inline-flex;align-items:center;flex-wrap:wrap;gap:14px;">
            <span>Nairobi (EAT) &bull; Jerusalem (IST) &bull; Global Ekklesia Circuit</span>
            <a href="${ROOT}admin/" rel="nofollow" class="kek-footer-staff-link">Staff Desk</a>
          </span>
        </div>
      </footer>
    `;
  }

  // =========================================================================
  // 4. MILLISECOND-SYNCHRONIZED 24/7 ALTAR RADIO BAR (DEFERRED FIRESTORE ON PLAY)
  // =========================================================================
  if (!window.__KEK_RADIO_INITIALIZED__) {
    window.__KEK_RADIO_INITIALIZED__ = true;

    const GLOBAL_RADIO_EPOCH_MS = window.KEK_RADIO_EPOCH_MS || Date.UTC(2026, 0, 1, 0, 0, 0);
    const TRACK_TITLE_MAP = {
      "2023-03-14 21.14.55 Governing Lord": "Apostolic Governance: The Governing Lord",
      "2023-03-19 07.54.07 AFRICA": "Apostolic Governance & Courtroom Prayer (Africa Watch I)",
      "2023-03-19 21.46.56 AFRICA": "Territorial Alignment & Intercession (Africa Watch II)",
      "2023-04-22 22.06.35 Kingdom Equipping Center": "Kingdom Equipping: Courts of Heaven Protocols",
      "2023-04-29 22.20.34 Kingdom Equipping Center": "Kingdom Equipping: Priesthood & Melchizedek Order",
      "2023-05-04 20.21.23 KEF": "Ekklesia Legislative Assembly & Territorial Watch",
      "2023-05-06 21.52.19 Kingdom Equipping Center": "Kingdom Equipping: Sonship & Governance Maturity",
      "2023-05-13 22.15.46 Kingdom Equipping Center": "Kingdom Equipping: Goshen Cities & Covenant Builders",
      "2023-05-27 21.37.53 Kingdom Equipping Center": "Kingdom Equipping: Binding, Loosing & Altar Decrees"
    };

    function formatTrackTitle(rawTitle) {
      const s = String(rawTitle || "").trim();
      if (!s) return "Apostolic Governance & Courtroom Prayer";
      if (TRACK_TITLE_MAP[s]) return TRACK_TITLE_MAP[s];
      const cleaned = s
        .replace(/^\d{4}-\d{2}-\d{2}[\s_]+\d{2}[.:]\d{2}(?:[.:]\d{2})?[\s_-]*/i, "")
        .replace(/\.(mp3|m4a|wav|ogg)$/i, "")
        .replace(/[_]+/g, " ")
        .trim();
      if (!cleaned || /^africa$/i.test(cleaned)) return "Apostolic Governance & Courtroom Prayer (Africa Watch)";
      if (/^kef$/i.test(cleaned)) return "Ekklesia Legislative Assembly & Territorial Watch";
      return cleaned;
    }
    window.KEKFormatTrackTitle = formatTrackTitle;

    const DEFAULT_PLAYLIST = window.KEK_FALLBACK_TRACKS || [
      { id: "kek-01", title: TRACK_TITLE_MAP["2023-03-14 21.14.55 Governing Lord"], url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-03-14%2021.14.55%20Governing%20Lord", durationSec: 4046 },
      { id: "kek-02", title: TRACK_TITLE_MAP["2023-03-19 07.54.07 AFRICA"], url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-03-19%2007.54.07%20AFRICA", durationSec: 3285 },
      { id: "kek-03", title: TRACK_TITLE_MAP["2023-03-19 21.46.56 AFRICA"], url: "https://archive.org/download/2023-03-19-22.15.46-kingdom-ekklesias-koinonia/2023-03-19%2021.46.56%20AFRICA".replace("2023-03-19-22.15.46", "2023-05-13-22.15.46"), durationSec: 2127 },
      { id: "kek-04", title: TRACK_TITLE_MAP["2023-04-22 22.06.35 Kingdom Equipping Center"], url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-04-22%2022.06.35%20Kingdom%20Equipping%20Center", durationSec: 2830 },
      { id: "kek-05", title: TRACK_TITLE_MAP["2023-04-29 22.20.34 Kingdom Equipping Center"], url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-04-29%2022.20.34%20Kingdom%20Equipping%20Center", durationSec: 3272 },
      { id: "kek-06", title: TRACK_TITLE_MAP["2023-05-04 20.21.23 KEF"], url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-04%2020.21.23%20KEF", durationSec: 4383 },
      { id: "kek-07", title: TRACK_TITLE_MAP["2023-05-06 21.52.19 Kingdom Equipping Center"], url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-06%2021.52.19%20Kingdom%20Equipping%20Center", durationSec: 3431 },
      { id: "kek-08", title: TRACK_TITLE_MAP["2023-05-13 22.15.46 Kingdom Equipping Center"], url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-13%2022.15.46%20Kingdom%20Equipping%20Center", durationSec: 4888 },
      { id: "kek-09", title: TRACK_TITLE_MAP["2023-05-27 21.37.53 Kingdom Equipping Center"], url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-27%2021.37.53%20Kingdom%20Equipping%20Center", durationSec: 2902 }
    ];

    let navPlaylist = [...DEFAULT_PLAYLIST];
    let remoteSync = null;
    let remoteLive = { is_live: false };
    let activeTrackIndex = 0;
    let errorRetryTimer = null;
    let firestoreRadioAttached = false;
    let wantPlaying = false;
    let pendingSeekSec = null;

    const rStyle = document.createElement("style");
    rStyle.id = "kek-v2-radio-styles";
    rStyle.textContent = `
      .kek-radio-footer {
        position: fixed; left: 0; right: 0; bottom: 0; z-index: 1600;
        background: linear-gradient(90deg, #061124 0%, #0a1a33 40%, #0a4235 76%, #061124 100%);
        border-top: 2.5px solid #c99a24; box-shadow: inset 0 1px 0 rgba(230, 236, 242, 0.45);
        color: #f8fafc; padding: 8px 14px max(8px, env(safe-area-inset-bottom, 8px)); font-family: 'Montserrat', sans-serif;
      }
      .kek-radio-inner {
        max-width: 1240px; margin: 0 auto; display: flex; align-items: center;
        justify-content: space-between; gap: 10px; flex-wrap: wrap;
      }
      .kek-radio-controls, .kek-radio-right { display: flex; align-items: center; gap: 8px; }
      .kek-radio-btn {
        background: linear-gradient(135deg, #e0b742 0%, #c59b27 100%); color: #081326;
        border: none; border-radius: 8px; padding: 9px 14px; min-height: 44px;
        font-weight: 800; font-size: 0.82rem; cursor: pointer; white-space: nowrap;
      }
      .kek-radio-btn-secondary {
        background: rgba(255,255,255,0.08); color: #f8fafc; border: 1px solid rgba(255,255,255,0.2);
        border-radius: 8px; padding: 8px 11px; min-height: 44px; min-width: 44px;
        font-size: 0.8rem; font-weight: 700; cursor: pointer; text-decoration: none;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .kek-radio-meta { flex: 1; min-width: 180px; font-size: 0.78rem; color: #cbd5e1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .kek-radio-meta strong { color: #e6be49; }
      .kek-active-watch-badge {
        background: rgba(197,155,39,0.16); border: 1px solid rgba(197,155,39,0.45);
        color: #e6be49; font-size: 0.74rem; font-weight: 700; padding: 6px 10px; border-radius: 999px; white-space: nowrap;
      }
      @media (max-width: 760px) {
        .kek-radio-vol, .kek-active-watch-badge { display: none; }
      }
    `;
    document.head.appendChild(rStyle);

    const bar = document.createElement("div");
    bar.className = "kek-radio-footer";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "KEK 24/7 Synchronized Altar Radio");
    bar.innerHTML = `
      <div class="kek-radio-inner">
        <div class="kek-radio-controls">
          <button type="button" class="kek-radio-btn" id="kek-radio-play-btn">▶ Listen 24/7</button>
          <button type="button" class="kek-radio-btn-secondary" id="kek-radio-next-btn" title="Skip to Next Altar Teaching" aria-label="Next Altar Teaching">⏭</button>
          <button type="button" class="kek-radio-btn-secondary" id="kek-radio-mute-btn" aria-label="Mute or Unmute">🔊</button>
        </div>
        <div class="kek-radio-meta" id="kek-radio-track-info"><strong>24/7 Altar:</strong> Synchronizing...</div>
        <div class="kek-radio-right">
          <span class="kek-active-watch-badge" id="kek-active-watch-badge">⏱️ Watch</span>
          <a href="${ROOT}watches/" class="kek-radio-btn-secondary" title="Open 24/7 Watch Hub">📺 Hub</a>
          <input type="range" class="kek-radio-vol" id="kek-radio-vol" min="0" max="1" step="0.05" value="0.85" aria-label="Radio Volume" style="width:76px;accent-color:#c59b27;">
        </div>
      </div>
    `;
    document.body.appendChild(bar);

    const audio = new Audio();
    audio.preload = "none";
    audio.loop = false;
    audio.volume = 0.85;

    const playBtn = document.getElementById("kek-radio-play-btn");
    const nextBtn = document.getElementById("kek-radio-next-btn");
    const muteBtn = document.getElementById("kek-radio-mute-btn");
    const trackInfo = document.getElementById("kek-radio-track-info");
    const watchBadge = document.getElementById("kek-active-watch-badge");
    const volSlider = document.getElementById("kek-radio-vol");
    let stallWatchdogTimer = null;
    let manualOverrideMode = false;

    function clearStallWatchdog() {
      if (stallWatchdogTimer) {
        clearTimeout(stallWatchdogTimer);
        stallWatchdogTimer = null;
      }
    }

    function armStallWatchdog() {
      clearStallWatchdog();
      stallWatchdogTimer = setTimeout(() => {
        if (!wantPlaying || hasHubMaster() || isLiveNow()) return;
        // Re-trigger stream or advance if stalled on 3G/4G for > 12s
        const resumeAt = audio.currentTime || 0;
        if (resumeAt > 5) {
          pendingSeekSec = resumeAt;
          try { audio.load(); audio.play().catch(() => loadAndPlay(true)); } catch (_) { loadAndPlay(true); }
        } else {
          loadAndPlay(true);
        }
      }, 12000);
    }

    function updateMediaSessionMeta(rawTitle, playingState) {
      if (!("mediaSession" in navigator)) return;
      try {
        if (typeof MediaMetadata === "function") {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: formatTrackTitle(rawTitle),
            artist: "Apostle Elizaphan Kamau Mwangi • KEK",
            album: "Kingdom Ekklesias Koinonia 24/7 Altar",
            artwork: [
              { src: "https://kingdomekklesiaskoinonia.org/kek-icon-192.png", sizes: "192x192", type: "image/png" },
              { src: "https://kingdomekklesiaskoinonia.org/kek-emblem.png", sizes: "512x512", type: "image/png" }
            ]
          });
        }
        navigator.mediaSession.playbackState = playingState ? "playing" : "paused";
      } catch (_) {}
    }

    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.setActionHandler("play", () => loadAndPlay(false));
        navigator.mediaSession.setActionHandler("pause", () => {
          wantPlaying = false;
          clearStallWatchdog();
          audio.pause();
          playBtn.textContent = "▶ Listen 24/7";
          updateMediaSessionMeta(null, false);
        });
        navigator.mediaSession.setActionHandler("stop", () => hardStopPlaylist());
        navigator.mediaSession.setActionHandler("nexttrack", () => {
          manualOverrideMode = true;
          loadAndPlay(true);
        });
      } catch (_) {}
    }

    function hasHubMaster() {
      return Boolean(window.KEK_HUB_RADIO_CONTROL && typeof window.KEK_HUB_RADIO_CONTROL.toggle === "function");
    }

    function isLiveNow() {
      if (!remoteLive || !remoteLive.is_live) return false;
      if (remoteLive.last_heartbeat_ms && Date.now() - remoteLive.last_heartbeat_ms > 90000) return false;
      return true;
    }

    function getSyncedTrack() {
      const list = navPlaylist.length > 0 ? navPlaylist : DEFAULT_PLAYLIST;
      const durations = list.map((t) => Math.max(60, Number(t.durationSec) || 2700));
      const total = durations.reduce((a, b) => a + b, 0);
      if (remoteSync && typeof remoteSync.forced_track_index === "number" && remoteSync.started_at_ms) {
        let rem = Math.max(0, (Date.now() - remoteSync.started_at_ms) / 1000) % total;
        let idx = ((remoteSync.forced_track_index % list.length) + list.length) % list.length;
        while (rem >= durations[idx]) { rem -= durations[idx]; idx = (idx + 1) % list.length; }
        return { trackIndex: idx, track: list[idx], offsetSec: rem };
      }
      let rem = Math.max(0, (Date.now() - GLOBAL_RADIO_EPOCH_MS) / 1000) % total;
      let idx = 0;
      while (rem >= durations[idx]) { rem -= durations[idx]; idx = (idx + 1) % list.length; }
      return { trackIndex: idx, track: list[idx], offsetSec: rem };
    }

    function attachFirestoreRadioListeners() {
      if (firestoreRadioAttached || hasHubMaster()) return;
      firestoreRadioAttached = true;
      const fbUrl = new URL(`${ROOT}firebase-config.js`, window.location.href).href;
      Promise.all([
        import(fbUrl),
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
      ]).then(([{ db }, { doc, collection, onSnapshot }]) => {
        if (!db) return;
        onSnapshot(collection(db, "altar_playlist"), (snap) => {
          const loaded = [];
          snap.forEach((d) => loaded.push({ id: d.id, ...d.data() }));
          loaded.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
          if (loaded.length > 0) navPlaylist = loaded;
        }, () => {});
        onSnapshot(doc(db, "altar_live", "playlist_sync"), (snap) => {
          remoteSync = snap.exists() ? snap.data() : null;
          if (wantPlaying && !isLiveNow()) loadAndPlay(false);
        }, () => {});
        onSnapshot(doc(db, "altar_live", "status"), (snap) => {
          remoteLive = snap.exists() ? snap.data() : { is_live: false };
          if (isLiveNow()) {
            hardStopPlaylist();
          }
          tickClocks();
        }, () => {});
      }).catch(() => {});
    }

    function hardStopPlaylist() {
      wantPlaying = false;
      pendingSeekSec = null;
      clearStallWatchdog();
      if (errorRetryTimer) { clearTimeout(errorRetryTimer); errorRetryTimer = null; }
      audio.pause();
      if (audio.getAttribute("src")) {
        audio.removeAttribute("src");
        try { audio.load(); } catch (_) {}
      }
      playBtn.textContent = "▶ Listen 24/7";
      updateMediaSessionMeta(null, false);
    }

    function applyPendingSeek() {
      if (pendingSeekSec === null) return;
      if (Number.isFinite(audio.duration) && audio.duration > 10) {
        try {
          audio.currentTime = Math.min(pendingSeekSec % audio.duration, Math.max(0, audio.duration - 2.5));
        } catch (_) {}
      }
      pendingSeekSec = null;
    }

    function loadAndPlay(nextFromZero = false) {
      if (hasHubMaster()) {
        hardStopPlaylist();
        window.KEK_HUB_RADIO_CONTROL.play();
        return;
      }
      attachFirestoreRadioListeners();
      if (isLiveNow()) {
        hardStopPlaylist();
        tickClocks();
        return;
      }
      wantPlaying = true;
      playBtn.textContent = "⏳ Connecting...";
      if (errorRetryTimer) { clearTimeout(errorRetryTimer); errorRetryTimer = null; }
      const list = navPlaylist.length > 0 ? navPlaylist : DEFAULT_PLAYLIST;
      let target, startOffset = 0;
      if (nextFromZero) {
        activeTrackIndex = (activeTrackIndex + 1) % list.length;
        target = list[activeTrackIndex];
      } else {
        const s = getSyncedTrack();
        activeTrackIndex = s.trackIndex;
        target = s.track;
        startOffset = s.offsetSec;
      }
      const safeUrl = String(target.url || "").replace(/^http:\/\//i, "https://");
      pendingSeekSec = nextFromZero ? 0 : startOffset;

      if (audio.src !== safeUrl) {
        audio.src = safeUrl;
        audio.load();
      } else if (audio.readyState >= 1) {
        applyPendingSeek();
      }

      // Call play() ONCE synchronously inside the user gesture so desktop & mobile Safari/Chrome unlock audio cleanly
      const playPromise = audio.play();
      armStallWatchdog();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise.then(() => {
          if (!wantPlaying) { audio.pause(); return; }
          clearStallWatchdog();
          applyPendingSeek();
          playBtn.textContent = "⏸ Pause Radio";
          updateMediaSessionMeta(target.title, true);
          tickClocks();
        }).catch((err) => {
          if (!wantPlaying) return;
          if (err && err.name === "AbortError") return;
          // Auto-advance once if the stream fails to start
          errorRetryTimer = setTimeout(() => {
            if (wantPlaying && !hasHubMaster() && !isLiveNow()) loadAndPlay(true);
          }, 1200);
        });
      }
    }

    audio.addEventListener("loadedmetadata", () => {
      const list = navPlaylist.length > 0 ? navPlaylist : DEFAULT_PLAYLIST;
      if (list[activeTrackIndex] && Number.isFinite(audio.duration) && audio.duration > 60) {
        list[activeTrackIndex].durationSec = Math.round(audio.duration);
      }
      if (wantPlaying) applyPendingSeek();
    });
    audio.addEventListener("playing", () => {
      clearStallWatchdog();
      if (wantPlaying) {
        const list = navPlaylist.length > 0 ? navPlaylist : DEFAULT_PLAYLIST;
        playBtn.textContent = "⏸ Pause Radio";
        updateMediaSessionMeta(list[activeTrackIndex]?.title, true);
        tickClocks();
      }
    });
    audio.addEventListener("timeupdate", () => {
      if (wantPlaying && !audio.paused) clearStallWatchdog();
    });
    audio.addEventListener("waiting", () => {
      if (wantPlaying && !audio.paused) {
        playBtn.textContent = "⏳ Buffering...";
        armStallWatchdog();
      }
    });
    audio.addEventListener("stalled", () => {
      if (wantPlaying && !audio.paused) {
        armStallWatchdog();
      }
    });
    audio.addEventListener("pause", () => {
      clearStallWatchdog();
      if (!wantPlaying) {
        playBtn.textContent = "▶ Listen 24/7";
        updateMediaSessionMeta(null, false);
      }
    });
    audio.addEventListener("ended", () => {
      if (wantPlaying && !hasHubMaster() && !isLiveNow()) loadAndPlay(true);
    });
    audio.addEventListener("error", () => {
      if (wantPlaying && !hasHubMaster() && !isLiveNow() && audio.getAttribute("src")) {
        playBtn.textContent = "⏳ Reconnecting...";
        errorRetryTimer = setTimeout(() => {
          if (wantPlaying && !hasHubMaster() && !isLiveNow()) loadAndPlay(true);
        }, 1500);
      }
    });

    playBtn.addEventListener("click", () => {
      if (hasHubMaster()) {
        wantPlaying = false;
        audio.pause();
        window.KEK_HUB_RADIO_CONTROL.toggle();
        return;
      }
      if (wantPlaying) {
        wantPlaying = false;
        if (errorRetryTimer) { clearTimeout(errorRetryTimer); errorRetryTimer = null; }
        audio.pause();
        playBtn.textContent = "▶ Listen 24/7";
      } else {
        loadAndPlay(false);
      }
    });

    nextBtn?.addEventListener("click", () => {
      if (hasHubMaster() && typeof window.KEK_HUB_RADIO_CONTROL.next === "function") {
        window.KEK_HUB_RADIO_CONTROL.next();
        return;
      }
      manualOverrideMode = true;
      loadAndPlay(true);
    });

    muteBtn.addEventListener("click", () => {
      audio.muted = !audio.muted;
      muteBtn.textContent = audio.muted ? "🔇" : "🔊";
      if (hasHubMaster()) window.KEK_HUB_RADIO_CONTROL.setVolume(audio.muted ? 0 : audio.volume);
    });

    volSlider.addEventListener("input", () => {
      audio.volume = parseFloat(volSlider.value);
      if (hasHubMaster()) window.KEK_HUB_RADIO_CONTROL.setVolume(audio.muted ? 0 : audio.volume);
    });

    window.addEventListener("kek:hub-radio-state", (e) => {
      audio.pause();
      const d = e.detail;
      if (!d) return;
      playBtn.textContent = d.isPlaying ? "⏸ Pause Radio" : "▶ Listen 24/7";
      tickClocks(d);
    });

    function tickClocks(hubDetail = null) {
      const info = getActiveWatchInfo(new Date());
      const tz = info.timezones;
      const topWatchEl = document.getElementById("kek-top-watch-text");
      if (topWatchEl) {
        const wShortParts = info.watchShort.split("•");
        const wCode = (wShortParts[0] || "").trim();
        const wLabel = (wShortParts[1] || "").trim();
        topWatchEl.innerHTML = `<strong>EAT</strong> ${tz.nairobi.short} &bull; <strong>IST</strong> ${tz.jerusalem.short} &bull; ${wCode}${wLabel ? `<span class="kek-watch-pill-long"> &bull; ${wLabel}</span>` : ""}`;
      }
      if (watchBadge) watchBadge.textContent = `⏱️ ${info.watchName}`;

      if (hasHubMaster() && !hubDetail) hubDetail = window.KEK_HUB_RADIO_CONTROL.getState();
      if (hubDetail) {
        const label = hubDetail.isLive ? `🔴 LIVE: ${hubDetail.liveHost}` : formatTrackTitle(hubDetail.trackTitle || "24/7 Altar");
        trackInfo.innerHTML = `<strong>EAT:</strong> ${tz.nairobi.time} &bull; <strong>IST:</strong> ${tz.jerusalem.time} &bull; <strong>24/7 Altar:</strong> ${label}`;
      } else {
        const list = navPlaylist.length > 0 ? navPlaylist : DEFAULT_PLAYLIST;
        const activeTitle = (wantPlaying && manualOverrideMode && list[activeTrackIndex])
          ? list[activeTrackIndex].title
          : getSyncedTrack().track.title;
        const label = isLiveNow()
          ? `🔴 LIVE PRAYER: ${remoteLive.host_name || "Watchman"} — <a href="${ROOT}watches/" style="color:#fde047;">Join Hub</a>`
          : formatTrackTitle(activeTitle);
        trackInfo.innerHTML = `<strong>EAT:</strong> ${tz.nairobi.time} &bull; <strong>IST:</strong> ${tz.jerusalem.time} &bull; <strong>24/7 Altar:</strong> ${label}`;
      }
      window.dispatchEvent(new CustomEvent("kek:watch-tick", { detail: info }));
    }

    window.KEKRadio = {
      play: () => loadAndPlay(false),
      pause: () => { if (hasHubMaster()) window.KEK_HUB_RADIO_CONTROL.pause(); else { audio.pause(); playBtn.textContent = "▶ Listen 24/7"; } },
      getActiveWatchInfo
    };

    tickClocks();
    setInterval(() => tickClocks(), 1000);
  }

  // =========================================================================
  // 5. LAZY AI SPIRITUAL CONCIERGE LAUNCHER (<2 KB, ZERO INITIAL RAG PAYLOAD)
  // =========================================================================
  if (activeRoute !== "admin" && !document.getElementById("kek-concierge-launcher")) {
    const cBtn = document.createElement("button");
    cBtn.type = "button";
    cBtn.id = "kek-concierge-launcher";
    cBtn.setAttribute("aria-label", "Open KEK AI Spiritual Concierge");
    cBtn.textContent = "✨ Ask KEK AI";
    cBtn.style.cssText =
      "position:fixed;right:16px;bottom:84px;z-index:2400;background:linear-gradient(135deg,#0a1a33 0%,#0b6b45 100%);" +
      "color:#f0cf65;border:1.5px solid #c99a24;border-radius:999px;padding:10px 16px;min-height:44px;" +
      "font-family:'Montserrat',sans-serif;font-size:0.82rem;font-weight:700;cursor:pointer;" +
      "box-shadow:0 8px 24px rgba(6,17,36,0.48), inset 0 0 0 1px rgba(230,236,242,0.4);display:inline-flex;align-items:center;gap:6px;";
    if (window.innerWidth <= 760) cBtn.style.bottom = "112px";

    cBtn.addEventListener("click", () => {
      if (window.KEKConcierge && typeof window.KEKConcierge.open === "function") {
        window.KEKConcierge.open();
        return;
      }
      cBtn.textContent = "⏳ Loading...";
      const s = document.createElement("script");
      s.src = `${ROOT}assets/kek-concierge.js`;
      s.onload = () => { cBtn.textContent = "✨ Ask KEK AI"; };
      s.onerror = () => { cBtn.textContent = "✨ Ask KEK AI"; };
      document.body.appendChild(s);
    });
    document.body.appendChild(cBtn);
  }

  // =========================================================================
  // 6. CANONICAL 1-CLICK SHARE & COPY LINK HUB (ALWAYS kingdomekklesiaskoinonia.org)
  // =========================================================================
  if (activeRoute !== "admin" && !window.KEKShare) {
    const CANONICAL_ORIGIN = "https://kingdomekklesiaskoinonia.org";
    const SHARE_FACILITIES = [
      { key: "book-session", label: "⚖️ 1-on-1 Prayer Booking", path: "/book-session/", title: "Book a Courtrooms of Heaven Session (1-on-1 Prayer) | KEK", text: "Shalom! Book your private 1-on-1 Courtrooms of Heaven prayer session with Kingdom Ekklesias Koinonia (Mon–Fri, 48-hr notice):" },
      { key: "giving", label: "💛 Love Offering, Love Gift & Co-partnership", path: "/giving/", title: "Love Offering, Love Gift & Co-partnership | Kingdom Ekklesias Koinonia", text: "Shalom! Sow a Love Offering, Love Gift, or Co-partnership seed into Kingdom Ekklesias Koinonia (NCBA M-Pesa Paybill 880100, Acc: 879346 or International Giving):" },
      { key: "aaron-and-hur", label: "🛡️ Aaron & Hur Intercession", path: "/aaron-and-hur/", title: "Aaron & Hur Intercession Covering | KEK", text: "Shalom! Enroll in The Aaron & Hur Altar Initiative for dedicated Mon–Fri intercessory covering:" },
      { key: "watches", label: "🕯️ 24/7 Watch & Radio Hub", path: "/watches/", title: "24/7 Tabernacle of David Watch & Altar Radio | KEK", text: "Shalom! Join the 24/7 Tabernacle of David Watch Grid, Hebrew Calendar & synchronized Altar Radio:" },
      { key: "newsletters", label: "📰 Daily KEK Newsletters", path: "/newsletters.html", title: "Daily Newsletters & Publications | Kingdom Ekklesias Koinonia (KEK)", text: "Shalom! Read the latest daily Kingdom Ekklesias Koinonia newsletters, Courts of Heaven dispatches & Goshen updates:" },
      { key: "resources", label: "📚 Resources & Decrees", path: "/resources/", title: "KEK Handbooks, Blueprints & Decrees Library", text: "Shalom! Download official Kingdom Ekklesias Koinonia handbooks, decrees, and Goshen blueprints:" },
      { key: "testimonies", label: "🙌 Breakthrough Testimonies", path: "/testimonies/?request=1", title: "Verified Breakthrough Testimonies | KEK", text: "Shalom! Read verified Courts of Heaven breakthrough testimonies or share what the Lord has done:" },
      { key: "portal", label: "🎓 Member & Academy Portal", path: "/portal.html", title: "KEK Member & Journey of Sonship Academy Portal", text: "Shalom! Access your KEK Digital Citizen ID, Member Dossier, and Journey of Sonship Academy classes:" },
      { key: "home", label: "🏛️ Main KEK Website", path: "/", title: "Kingdom Ekklesias Koinonia (KEK)", text: "Shalom! Visit Kingdom Ekklesias Koinonia (KEK) — Courts of Heaven, 24/7 Watch Hub & Goshen Ecosystem:" }
    ];

    function buildCanonicalUrl(rawPath) {
      if (rawPath && /^https:\/\/kingdomekklesiaskoinonia\.org/i.test(rawPath)) return rawPath;
      const p = String(rawPath || "").trim();
      if (!p) {
        const curPath = (window.location.pathname || "/").replace(/\/index\.html$/i, "/");
        return `${CANONICAL_ORIGIN}${curPath.startsWith("/") ? curPath : "/" + curPath}${window.location.search || ""}`;
      }
      return `${CANONICAL_ORIGIN}${p.startsWith("/") ? p : "/" + p}`;
    }

    function showToast(msg) {
      let toast = document.getElementById("kek-share-toast");
      if (!toast) {
        toast = document.createElement("div");
        toast.id = "kek-share-toast";
        toast.className = "kek-share-toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        document.body.appendChild(toast);
      }
      toast.textContent = msg;
      toast.classList.add("is-visible");
      clearTimeout(toast._t);
      toast._t = setTimeout(() => toast.classList.remove("is-visible"), 2600);
    }

    async function copyCanonical(url, btnEl) {
      try {
        await navigator.clipboard.writeText(url);
      } catch (_) {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (__) {}
        ta.remove();
      }
      showToast(`✓ Copied: ${url}`);
      if (btnEl) {
        const orig = btnEl.dataset.origLabel || btnEl.textContent;
        btnEl.dataset.origLabel = orig;
        btnEl.textContent = "✓ Link Copied!";
        clearTimeout(btnEl._t);
        btnEl._t = setTimeout(() => { btnEl.textContent = orig; }, 2200);
      }
    }

    function ensureShareModal() {
      let backdrop = document.getElementById("kek-share-modal");
      if (backdrop) return backdrop;
      backdrop = document.createElement("div");
      backdrop.id = "kek-share-modal";
      backdrop.className = "kek-share-modal-backdrop";
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.setAttribute("aria-labelledby", "kek-share-modal-title");
      backdrop.innerHTML = `
        <div class="kek-share-modal">
          <div class="kek-share-modal-head">
            <div>
              <h3 id="kek-share-modal-title">🔗 Share KEK Sanctuary Link</h3>
              <p>Official portal links always use <strong>kingdomekklesiaskoinonia.org</strong></p>
            </div>
            <button type="button" id="kek-share-close" class="kek-share-close" aria-label="Close Share Dialog">&times;</button>
          </div>
          <div class="kek-share-url-row">
            <input type="text" id="kek-share-url-input" class="kek-share-url-input" readonly aria-label="Official Shareable URL">
            <button type="button" id="kek-share-copy-btn" class="kek-btn-gold">📋 Copy</button>
          </div>
          <div class="kek-share-actions">
            <a id="kek-share-wa" href="#" target="_blank" rel="noopener noreferrer" class="kek-btn-whatsapp">💬 WhatsApp</a>
            <a id="kek-share-tg" href="#" target="_blank" rel="noopener noreferrer" class="kek-btn-navy">✈️ Telegram</a>
            <a id="kek-share-fb" href="#" target="_blank" rel="noopener noreferrer" class="kek-btn-navy">👍 Facebook</a>
            <a id="kek-share-mail" href="#" class="kek-btn-navy">✉️ Email</a>
            <button type="button" id="kek-share-native" class="kek-btn-outline" style="display:none;color:#0a1628!important;border-color:#0a1628;">📲 Device Share</button>
          </div>
          <div class="kek-share-facilities-label">Quick-Switch Any KEK Facility Link:</div>
          <div class="kek-share-facilities">
            ${SHARE_FACILITIES.map((f) => `<button type="button" class="kek-share-fac-btn" data-share-fac="${f.key}">${f.label}</button>`).join("")}
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      const close = () => backdrop.classList.remove("is-open");
      backdrop.querySelector("#kek-share-close").addEventListener("click", close);
      backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && backdrop.classList.contains("is-open")) close(); });

      backdrop.querySelector("#kek-share-copy-btn").addEventListener("click", (e) => {
        copyCanonical(backdrop.querySelector("#kek-share-url-input").value, e.currentTarget);
      });

      backdrop.querySelector("#kek-share-native").addEventListener("click", () => {
        if (navigator.share) {
          navigator.share({
            title: backdrop._shareMeta?.title || "Kingdom Ekklesias Koinonia (KEK)",
            text: backdrop._shareMeta?.text || "",
            url: backdrop._shareMeta?.url || CANONICAL_ORIGIN
          }).catch(() => {});
        }
      });

      backdrop.querySelectorAll("[data-share-fac]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const fac = SHARE_FACILITIES.find((f) => f.key === btn.getAttribute("data-share-fac"));
          if (fac) populateShareModal({ path: fac.path, title: fac.title, text: fac.text, activeKey: fac.key });
        });
      });

      return backdrop;
    }

    function populateShareModal({ path, title, text, activeKey }) {
      const backdrop = ensureShareModal();
      const url = buildCanonicalUrl(path);
      const shareTitle = title || document.title || "Kingdom Ekklesias Koinonia (KEK)";
      const shareText = text || "Shalom! Explore Kingdom Ekklesias Koinonia (KEK):";
      backdrop._shareMeta = { url, title: shareTitle, text: shareText };

      backdrop.querySelector("#kek-share-url-input").value = url;
      backdrop.querySelector("#kek-share-wa").href = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`;
      backdrop.querySelector("#kek-share-tg").href = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`;
      backdrop.querySelector("#kek-share-fb").href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
      backdrop.querySelector("#kek-share-mail").href = `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(`${shareText}\n\n${url}`)}`;

      const nativeBtn = backdrop.querySelector("#kek-share-native");
      nativeBtn.style.display = typeof navigator.share === "function" ? "inline-flex" : "none";

      backdrop.querySelectorAll("[data-share-fac]").forEach((b) => {
        const fac = SHARE_FACILITIES.find((f) => f.key === b.getAttribute("data-share-fac"));
        const match = activeKey ? b.getAttribute("data-share-fac") === activeKey : (fac && buildCanonicalUrl(fac.path) === url);
        b.classList.toggle("is-active", Boolean(match));
      });

      backdrop.classList.add("is-open");
    }

    document.addEventListener("click", (e) => {
      const copyBtn = e.target.closest("[data-kek-copy]");
      if (copyBtn) {
        e.preventDefault();
        copyCanonical(buildCanonicalUrl(copyBtn.getAttribute("data-kek-copy")), copyBtn);
        return;
      }
      const shareBtn = e.target.closest("[data-kek-share]");
      if (shareBtn) {
        e.preventDefault();
        populateShareModal({
          path: shareBtn.getAttribute("data-kek-share"),
          title: shareBtn.getAttribute("data-share-title"),
          text: shareBtn.getAttribute("data-share-text")
        });
      }
    });

    window.KEKShare = {
      buildCanonicalUrl,
      copy: (path, btnEl) => copyCanonical(buildCanonicalUrl(path), btnEl),
      open: (opts) => populateShareModal(opts || {})
    };
  }

  // =========================================================================
  // 7. COLLAPSIBLE LEFT QUICK-JUMP NAVIGATION DRAWER (DESKTOP / LAPTOP ONLY)
  // =========================================================================
  if (activeRoute !== "admin" && !document.getElementById("kek-jump-toggle")) {
    const jumpTab = document.createElement("button");
    jumpTab.type = "button";
    jumpTab.id = "kek-jump-toggle";
    jumpTab.className = "kek-jump-tab";
    jumpTab.setAttribute("aria-expanded", "false");
    jumpTab.setAttribute("aria-controls", "kek-jump-drawer");
    jumpTab.setAttribute("aria-label", "Open Left Quick-Jump Navigation");
    jumpTab.innerHTML = `<span class="kek-jump-tab-icon" aria-hidden="true">🧭</span><span class="kek-jump-tab-label">Quick Jump</span>`;

    const jumpBackdrop = document.createElement("div");
    jumpBackdrop.id = "kek-jump-backdrop";
    jumpBackdrop.className = "kek-jump-backdrop";

    const jumpDrawer = document.createElement("aside");
    jumpDrawer.id = "kek-jump-drawer";
    jumpDrawer.className = "kek-jump-drawer";
    jumpDrawer.setAttribute("aria-label", "KEK Quick-Jump Website Navigation");
    jumpDrawer.innerHTML = `
      <div class="kek-jump-head">
        <div>
          <div class="kek-jump-title">🧭 KEK Quick Jump</div>
          <div class="kek-jump-sub">Jump directly to any page or section</div>
        </div>
        <button type="button" id="kek-jump-close" class="kek-jump-close" aria-label="Close Quick Jump">&times;</button>
      </div>
      <div class="kek-jump-search-wrap">
        <input type="search" id="kek-jump-filter" class="kek-jump-search" placeholder="Filter sections (e.g. Giving, Goshen, Watch)..." aria-label="Filter navigation links">
      </div>
      <div class="kek-jump-body" id="kek-jump-body">
        ${renderJumpGroupsHtml()}
      </div>
      <div class="kek-jump-foot">
        <button type="button" class="kek-btn-gold" style="width:100%;min-height:44px;font-size:0.84rem;" data-kek-share="">🔗 Share Any KEK Link</button>
      </div>
    `;

    document.body.appendChild(jumpTab);
    document.body.appendChild(jumpBackdrop);
    document.body.appendChild(jumpDrawer);

    const setJumpOpen = (open) => {
      jumpDrawer.classList.toggle("is-open", open);
      jumpBackdrop.classList.toggle("is-open", open);
      jumpTab.setAttribute("aria-expanded", String(open));
    };

    jumpTab.addEventListener("click", () => setJumpOpen(!jumpDrawer.classList.contains("is-open")));
    jumpBackdrop.addEventListener("click", () => setJumpOpen(false));
    jumpDrawer.querySelector("#kek-jump-close").addEventListener("click", () => setJumpOpen(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && jumpDrawer.classList.contains("is-open")) setJumpOpen(false);
    });

    jumpDrawer.addEventListener("click", (e) => {
      if (e.target.closest("[data-jump-link]") || e.target.closest("[data-kek-share]")) {
        setJumpOpen(false);
      }
    });

    bindJumpFilter(jumpDrawer, jumpDrawer.querySelector("#kek-jump-filter"));
  }

  // =========================================================================
  // 8. UNIVERSAL FORM AI AUTO-FILL DISCOVERY & CROSS-PAGE AUTOFILL APPLIER
  //    Automatically accompanies EVERY eligible existing & future <form>!
  // =========================================================================
  if (activeRoute !== "admin") {
    const fStyle = document.createElement("style");
    fStyle.id = "kek-universal-form-assist-styles";
    fStyle.textContent = `
      .kek-form-ai-bar {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;
        margin: 0 0 14px; padding: 9px 13px; border-radius: 10px;
        background: linear-gradient(135deg, rgba(10, 26, 51, 0.94) 0%, rgba(11, 107, 69, 0.9) 100%);
        border: 1px solid rgba(201, 154, 36, 0.65); color: #f8fafc; font-family: 'Montserrat', sans-serif;
      }
      .kek-form-ai-bar-text { font-size: 0.8rem; color: #e2e8f0; font-weight: 600; }
      .kek-form-ai-bar-btn {
        background: linear-gradient(135deg, #e0b742 0%, #c59b27 100%); color: #081326;
        border: none; border-radius: 999px; padding: 6px 13px; min-height: 34px;
        font-family: inherit; font-size: 0.78rem; font-weight: 800; cursor: pointer; white-space: nowrap;
      }
      .kek-form-ai-bar-btn:hover { filter: brightness(1.07); }
      .kek-form-autofilled-banner {
        background: #166534; color: #dcfce7; border: 1px solid #86efac; border-radius: 8px;
        padding: 9px 13px; margin: 0 0 14px; font-size: 0.83rem; font-weight: 700;
      }
    `;
    document.head.appendChild(fStyle);

    function isEligibleFormForAi(formEl) {
      if (!formEl || formEl.nodeName !== "FORM") return false;
      if (formEl.hasAttribute("data-no-ai-assist")) return false;
      const id = (formEl.id || "").toLowerCase();
      if (id === "kek-c-form" || id === "auth-form" || id.startsWith("admin-")) return false;
      if (formEl.closest("#kek-concierge-panel") || formEl.closest("#kek-share-modal")) return false;
      if (formEl.querySelector('input[type="password"]')) return false;
      const fields = Array.from(formEl.querySelectorAll("input, select, textarea")).filter((el) => {
        const t = (el.type || "").toLowerCase();
        if (["hidden", "submit", "button", "reset", "image", "file"].includes(t)) return false;
        if (el.name === "_gotcha") return false;
        return true;
      });
      return fields.length >= 1;
    }

    function openConciergeAndRun(cb) {
      if (window.KEKConcierge && typeof cb === "function") {
        cb(window.KEKConcierge);
        return;
      }
      const launcher = document.getElementById("kek-concierge-launcher");
      if (launcher) launcher.textContent = "⏳ Loading...";
      const s = document.createElement("script");
      s.src = `${ROOT}assets/kek-concierge.js`;
      s.onload = () => {
        if (launcher) launcher.textContent = "✨ Ask KEK AI";
        if (window.KEKConcierge && typeof cb === "function") cb(window.KEKConcierge);
      };
      s.onerror = () => { if (launcher) launcher.textContent = "✨ Ask KEK AI"; };
      document.body.appendChild(s);
    }

    function attachAiBarToForm(formEl) {
      if (!isEligibleFormForAi(formEl) || formEl.dataset.kekAiAttached === "1") return;
      formEl.dataset.kekAiAttached = "1";
      const bar = document.createElement("div");
      bar.className = "kek-form-ai-bar";
      bar.innerHTML = `
        <span class="kek-form-ai-bar-text">✨ Want step-by-step help filling this form?</span>
        <button type="button" class="kek-form-ai-bar-btn">✍️ Auto-Fill with KEK AI</button>
      `;
      bar.querySelector("button").addEventListener("click", () => {
        openConciergeAndRun((concierge) => {
          concierge.open();
          if (formEl.id === "kek-session-booking-form" && typeof concierge.startBookingAgent === "function") {
            concierge.startBookingAgent("");
          } else if (typeof concierge.assistDomForm === "function") {
            concierge.assistDomForm(formEl);
          }
        });
      });
      formEl.prepend(bar);
    }

    function scanAllFormsForAi() {
      document.querySelectorAll("form").forEach(attachAiBarToForm);
    }

    function applyFormFieldValues(formEl, valuesMap) {
      if (!formEl || !valuesMap || typeof valuesMap !== "object") return false;
      let filledCount = 0;
      Object.entries(valuesMap).forEach(([selectorOrKey, val]) => {
        if (val === undefined || val === null || val === "") return;
        let el =
          formEl.querySelector(`#${CSS.escape(selectorOrKey)}`) ||
          formEl.querySelector(`[name="${CSS.escape(selectorOrKey)}"]`);
        if (!el) return;
        const tag = el.tagName.toLowerCase();
        const type = (el.type || "").toLowerCase();
        if (type === "checkbox") {
          el.checked = Boolean(val === true || val === "true" || val === "yes" || val === "on" || val === "1");
        } else if (type === "radio") {
          const rad = formEl.querySelector(`input[type="radio"][name="${CSS.escape(el.name)}"][value="${CSS.escape(String(val))}"]`);
          if (rad) { rad.checked = true; el = rad; }
        } else if (tag === "select") {
          const strVal = String(val);
          const matchOpt = Array.from(el.options).find(
            (o) => o.value === strVal || o.value.toLowerCase() === strVal.toLowerCase() || o.textContent.toLowerCase().includes(strVal.toLowerCase())
          );
          if (matchOpt) el.value = matchOpt.value;
        } else {
          el.value = String(val);
        }
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        filledCount++;
      });

      if (filledCount > 0) {
        formEl.querySelector(".kek-form-autofilled-banner")?.remove();
        const banner = document.createElement("div");
        banner.className = "kek-form-autofilled-banner";
        banner.setAttribute("role", "status");
        banner.textContent = "✨ Auto-filled by KEK AI Assistant — please review your details below and click Submit.";
        const afterBar = formEl.querySelector(".kek-form-ai-bar");
        if (afterBar && afterBar.nextSibling) formEl.insertBefore(banner, afterBar.nextSibling);
        else formEl.prepend(banner);
        requestAnimationFrame(() => formEl.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
      return filledCount > 0;
    }

    window.KEKFormAutofill = {
      applyToForm: applyFormFieldValues,
      scanForms: scanAllFormsForAi
    };

    function checkStoredCrossPageFormAutofill() {
      try {
        const raw = sessionStorage.getItem("kek_ai_universal_autofill");
        if (!raw) return;
        const payload = JSON.parse(raw);
        if (!payload || Date.now() - (payload.savedAt || 0) > 10 * 60 * 1000) {
          sessionStorage.removeItem("kek_ai_universal_autofill");
          return;
        }
        // Reveal hidden tab/pane if needed before locating the target form
        if (payload.activateSelector) {
          document.querySelector(payload.activateSelector)?.click();
        }
        const formEl =
          (payload.formId && document.getElementById(payload.formId)) ||
          (payload.formSelector && document.querySelector(payload.formSelector));
        if (!formEl) return;
        sessionStorage.removeItem("kek_ai_universal_autofill");
        setTimeout(() => applyFormFieldValues(formEl, payload.values || {}), 220);
      } catch (_) {}
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        scanAllFormsForAi();
        checkStoredCrossPageFormAutofill();
      });
    } else {
      scanAllFormsForAi();
      checkStoredCrossPageFormAutofill();
    }

    // Automatically attach AI Auto-Fill bar to any future/dynamically rendered <form>
    if (typeof MutationObserver === "function") {
      const obs = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.addedNodes && m.addedNodes.length > 0) {
            scanAllFormsForAi();
            break;
          }
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  // Register PWA Service Worker cleanly across all routes
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(`${ROOT}service-worker.js`).catch(() => {});
    });
  }
})();
