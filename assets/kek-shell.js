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

  // =========================================================================
  // 2. SINGLE STICKY TOP NAVBAR + COMPACT LIVE EAT/IST PILL
  // =========================================================================
  const headerMount = document.getElementById("kek-header-mount");
  if (headerMount) {
    const navItems = [
      { key: "home", label: "Home", href: `${ROOT}` },
      { key: "about", label: "About & Pillars", href: `${ROOT}about/` },
      { key: "watches", label: "24/7 Watches", href: `${ROOT}watches/` },
      { key: "resources", label: "Resources", href: `${ROOT}resources/` },
      { key: "partners", label: "Aaron &amp; Hur Intercession", href: `${ROOT}partners/` },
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
            <span id="kek-top-watch-text">Syncing EAT / IST...</span>
          </a>

          <div class="kek-nav-mobile-actions">
            <a href="${ROOT}book-session/" class="kek-nav-mobile-cta${activeRoute === "book-session" ? " is-active" : ""}">⚖️ Book Session</a>
            <button type="button" class="kek-menu-toggle" id="kek-mobile-menu-btn" aria-expanded="false" aria-controls="kek-main-nav" aria-label="Toggle Navigation Menu">
              ☰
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

    const menuBtn = document.getElementById("kek-mobile-menu-btn");
    const mainNav = document.getElementById("kek-main-nav");
    menuBtn?.addEventListener("click", () => {
      const open = mainNav.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.textContent = open ? "✕" : "☰";
    });
  }

  // =========================================================================
  // 3. CLEAN PUBLIC FOOTER (ZERO /admin EXPOSURE)
  // =========================================================================
  const footerMount = document.getElementById("kek-footer-mount");
  if (footerMount) {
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
              <li><a href="${ROOT}partners/">Aaron &amp; Hur Intercession</a></li>
              <li><a href="${ROOT}testimonies/">Verified Breakthrough Testimonies</a></li>
            </ul>
          </div>
          <div>
            <h4>Community &amp; Portals</h4>
            <ul>
              <li><a href="${ROOT}portal.html">Member &amp; Ekklesias Academy Portal</a></li>
              <li><a href="https://youtube.com/@KingdomEkklesiasKoinonia" target="_blank" rel="noopener noreferrer">YouTube (@KingdomEkklesiasKoinonia) ↗</a></li>
              <li><a href="https://www.facebook.com/kamaumwangi012" target="_blank" rel="noopener noreferrer">Facebook (@kamaumwangi012) ↗</a></li>
              <li><a href="https://chat.whatsapp.com/KicB3kPctrrHHZpieyfPfA" target="_blank" rel="noopener noreferrer">KEK WhatsApp Community ↗</a></li>
              <li><a href="https://t.me/+_ehoRz2YkgA3M2Nk" target="_blank" rel="noopener noreferrer">Telegram Ekklesia Channel ↗</a></li>
              <li><a href="${ROOT}privacy.html">Privacy &amp; Pastoral Confidentiality</a></li>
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
    const DEFAULT_PLAYLIST = window.KEK_FALLBACK_TRACKS || [
      { id: "kek-01", title: "2023-03-14 21.14.55 Governing Lord", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-03-14%2021.14.55%20Governing%20Lord", durationSec: 3600 },
      { id: "kek-02", title: "2023-03-19 07.54.07 AFRICA", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-03-19%2007.54.07%20AFRICA", durationSec: 3000 },
      { id: "kek-03", title: "2023-03-19 21.46.56 AFRICA", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-03-19%2021.46.56%20AFRICA", durationSec: 2100 },
      { id: "kek-04", title: "2023-04-22 22.06.35 Kingdom Equipping Center", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-04-22%2022.06.35%20Kingdom%20Equipping%20Center", durationSec: 2700 },
      { id: "kek-05", title: "2023-04-29 22.20.34 Kingdom Equipping Center", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-04-29%2022.20.34%20Kingdom%20Equipping%20Center", durationSec: 3000 },
      { id: "kek-06", title: "2023-05-04 20.21.23 KEF", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-04%2020.21.23%20KEF", durationSec: 3900 },
      { id: "kek-07", title: "2023-05-06 21.52.19 Kingdom Equipping Center", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-06%2021.52.19%20Kingdom%20Equipping%20Center", durationSec: 3100 },
      { id: "kek-08", title: "2023-05-13 22.15.46 Kingdom Equipping Center", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-13%2022.15.46%20Kingdom%20Equipping%20Center", durationSec: 4200 },
      { id: "kek-09", title: "2023-05-27 21.37.53 Kingdom Equipping Center", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-27%2021.37.53%20Kingdom%20Equipping%20Center", durationSec: 2700 }
    ];

    let navPlaylist = [...DEFAULT_PLAYLIST];
    let remoteSync = null;
    let remoteLive = { is_live: false };
    let activeTrackIndex = 0;
    let errorRetryTimer = null;
    let firestoreRadioAttached = false;

    const rStyle = document.createElement("style");
    rStyle.id = "kek-v2-radio-styles";
    rStyle.textContent = `
      .kek-radio-footer {
        position: fixed; left: 0; right: 0; bottom: 0; z-index: 1600;
        background: rgba(6, 14, 28, 0.97); border-top: 2px solid #c59b27;
        color: #f8fafc; padding: 8px 14px; font-family: 'Montserrat', sans-serif;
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
    const muteBtn = document.getElementById("kek-radio-mute-btn");
    const trackInfo = document.getElementById("kek-radio-track-info");
    const watchBadge = document.getElementById("kek-active-watch-badge");
    const volSlider = document.getElementById("kek-radio-vol");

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
          if (!audio.paused) loadAndPlay(false);
        }, () => {});
        onSnapshot(doc(db, "altar_live", "status"), (snap) => {
          remoteLive = snap.exists() ? snap.data() : { is_live: false };
          if (isLiveNow() && !audio.paused) {
            audio.pause();
            playBtn.textContent = "▶ Listen 24/7";
          }
          tickClocks();
        }, () => {});
      }).catch(() => {});
    }

    function loadAndPlay(nextFromZero = false) {
      if (hasHubMaster()) {
        audio.pause();
        window.KEK_HUB_RADIO_CONTROL.play();
        return;
      }
      attachFirestoreRadioListeners();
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
      if (audio.src !== safeUrl) audio.src = safeUrl;

      const seekAndBegin = () => {
        if (!nextFromZero && Number.isFinite(audio.duration) && audio.duration > 10) {
          audio.currentTime = Math.min(startOffset % audio.duration, Math.max(0, audio.duration - 2.5));
        } else {
          audio.currentTime = 0;
        }
        audio.play().then(() => {
          playBtn.textContent = "⏸ Pause Radio";
          tickClocks();
        }).catch(() => {
          playBtn.textContent = "▶ Listen 24/7";
        });
      };
      if (audio.readyState >= 1) seekAndBegin();
      else { audio.onloadedmetadata = seekAndBegin; audio.play().catch(() => {}); }
    }

    audio.addEventListener("ended", () => { if (!hasHubMaster()) loadAndPlay(true); });
    audio.addEventListener("error", () => {
      if (!hasHubMaster()) errorRetryTimer = setTimeout(() => loadAndPlay(true), 1500);
    });

    playBtn.addEventListener("click", () => {
      if (hasHubMaster()) { audio.pause(); window.KEK_HUB_RADIO_CONTROL.toggle(); return; }
      if (audio.paused) loadAndPlay(false);
      else { audio.pause(); playBtn.textContent = "▶ Listen 24/7"; }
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
        const label = hubDetail.isLive ? `🔴 LIVE: ${hubDetail.liveHost}` : (hubDetail.trackTitle || "24/7 Altar");
        trackInfo.innerHTML = `<strong>EAT:</strong> ${tz.nairobi.time} &bull; <strong>IST:</strong> ${tz.jerusalem.time} &bull; <strong>Altar:</strong> ${label}`;
      } else {
        const s = getSyncedTrack();
        const label = isLiveNow()
          ? `🔴 LIVE PRAYER: ${remoteLive.host_name || "Watchman"} — <a href="${ROOT}watches/" style="color:#fde047;">Join Hub</a>`
          : s.track.title;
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
      "position:fixed;right:16px;bottom:84px;z-index:2400;background:linear-gradient(135deg,#0c1b33 0%,#162f59 100%);" +
      "color:#e6be49;border:1.5px solid #c59b27;border-radius:999px;padding:10px 16px;min-height:44px;" +
      "font-family:'Montserrat',sans-serif;font-size:0.82rem;font-weight:700;cursor:pointer;" +
      "box-shadow:0 8px 24px rgba(0,0,0,0.42);display:inline-flex;align-items:center;gap:6px;";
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

  // Register PWA Service Worker cleanly across all routes
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(`${ROOT}service-worker.js`).catch(() => {});
    });
  }
})();
