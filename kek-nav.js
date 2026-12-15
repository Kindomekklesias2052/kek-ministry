(function () {
  const MODE_KEY = "kek_reading_mode";
  const HIDDEN_KEY = "kek_subpage_nav_hidden";
  const SIDEBAR_WIDTH = "284px";

  const currentFile = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  const isHomePage = currentFile === "" || currentFile === "index.html";

  // =========================================================================
  // PART A: SUBPAGE LEFT NAVIGATION RAIL (Skipped on index.html)
  // =========================================================================
  if (isHomePage) {
    document.body.classList.remove(
      "kek-left-nav-enabled",
      "kek-left-nav-hidden",
      "kek-right-col-active",
      "kek-is-subpage"
    );
  } else {
    let readingMode = localStorage.getItem(MODE_KEY) || "focused";
    let isHidden = localStorage.getItem(HIDDEN_KEY) === "1";

    const MAIN_PAGES = [
      { icon: "🏛️", label: "Main Sanctuary", badge: "Home", href: "index.html", pageMatch: "index.html" },
      { icon: "📅", label: "Book Judicial Session", badge: "Book", href: "index.html?chamber=courtroom-101&book=1", pageMatch: "" },
      { icon: "⏱️", label: "24/7 Watch & Hebrew Cal", badge: "Live", href: "watch-hub.html", pageMatch: "watch-hub.html" },
      { icon: "🎓", label: "Member & Classes Portal", badge: "Portal", href: "portal.html", pageMatch: "portal.html" },
      { icon: "📋", label: "Aaron & Hur Intercession", badge: "Watch", href: "aaron-and-hur/", pageMatch: "aaron-and-hur" },
      { icon: "📰", label: "Newsletters & Publications", badge: "New", href: "newsletters.html", pageMatch: "newsletters.html" },
      { icon: "🔒", label: "Privacy & Confidentiality", badge: "Policy", href: "privacy.html", pageMatch: "privacy.html" }
    ];

    const NAV_GROUPS = [
      {
        heading: "CORE FOUNDATIONS",
        items: [
          { icon: "🏛️", label: "Who We Are & Koinonia", badge: "01", chamber: "about", href: "index.html?chamber=about" },
          { icon: "⚖️", label: "Governance Mandates", badge: "3", chamber: "mandates", href: "index.html?chamber=mandates" },
          { icon: "🌾", label: "Goshen 8 Pillars", badge: "8", chamber: "goshen-pillars", href: "index.html?chamber=goshen-pillars" },
          { icon: "🛡️", label: "Functional Dockets", badge: "6", chamber: "services", href: "index.html?chamber=services" }
        ]
      },
      {
        heading: "COURTS, LIBRARY & ACTION PAGES",
        items: [
          { icon: "📜", label: "Courts of Heaven 101", badge: "Law", chamber: "courtroom-101", href: "index.html?chamber=courtroom-101" },
          { icon: "📝", label: "Session Feedback & Seed", badge: "Post", chamber: "courtroom-101", href: "index.html?chamber=courtroom-101&feedback=1" },
          { icon: "📚", label: "Documents & Decrees", badge: "10", chamber: "resources", href: "index.html?chamber=resources" },
          { icon: "🗂️", label: "Work Log & Milestones", badge: "Log", chamber: "logs", href: "index.html?chamber=logs" },
          { icon: "🎥", label: "Teachings & Video", badge: "Live", chamber: "videos", href: "index.html?chamber=videos" },
          { icon: "📝", label: "Engage & Intake Forms", badge: "Join", chamber: "forms", href: "index.html?chamber=forms" },
          { icon: "🖼️", label: "Photo & Media Gallery", badge: "Pics", chamber: "gallery", href: "index.html?chamber=gallery" }
        ]
      }
    ];

    const COMMUNITY_LINKS = [
      { icon: "💬", label: "KEK WhatsApp Community", href: "https://chat.whatsapp.com/KicB3kPctrrHHZpieyfPfA", arrow: "↗", external: true }
    ];

    if (!document.getElementById("kek-left-sidebar-styles")) {
      const style = document.createElement("style");
      style.id = "kek-left-sidebar-styles";
      style.textContent = `
        :root {
          --kek-left-w: ${SIDEBAR_WIDTH};
          --kek-bg: #050d1a;
          --kek-card: #0c172a;
          --kek-gold: #c59b27;
          --kek-gold-bright: #e3bc4b;
        }

        @media (min-width: 981px) {
          body.kek-left-nav-enabled {
            padding-left: var(--kek-left-w) !important;
            padding-right: 0;
            overflow-x: hidden;
          }

          body.kek-left-nav-enabled.kek-left-nav-hidden {
            padding-left: 0 !important;
          }

          body.kek-left-nav-enabled.kek-is-subpage header nav,
          body.kek-left-nav-enabled.kek-is-subpage header .nav-links,
          body.kek-left-nav-enabled.kek-is-subpage .kek-shared-return-bar {
            display: none !important;
          }
        }

        .kek-left-sidebar {
          position: fixed;
          top: 0;
          left: 0;
          right: auto;
          bottom: 0;
          width: var(--kek-left-w);
          background: var(--kek-bg);
          border-right: 1px solid rgba(148, 163, 184, 0.16);
          border-left: none;
          color: #e2e8f0;
          font-family: 'Montserrat', sans-serif;
          z-index: 1500;
          padding: 14px 12px 92px;
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(197, 155, 39, 0.4) transparent;
          transition: transform 0.22s ease;
        }

        @media (min-width: 981px) {
          body.kek-left-nav-enabled.kek-left-nav-hidden .kek-left-sidebar {
            transform: translateX(-100%);
          }
        }

        .kek-left-top-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 4px 6px 10px;
          margin-bottom: 4px;
          border-bottom: 1px solid rgba(148, 163, 184, 0.14);
        }

        .kek-left-brand-label {
          font-family: 'Cinzel', serif;
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--kek-gold-bright);
          letter-spacing: 0.6px;
        }

        .kek-left-hide-btn {
          background: rgba(197, 155, 39, 0.14);
          color: var(--kek-gold-bright);
          border: 1px solid rgba(197, 155, 39, 0.45);
          border-radius: 7px;
          padding: 5px 10px;
          font-family: 'Montserrat', sans-serif;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .kek-left-hide-btn:hover {
          background: var(--kek-gold);
          color: #091324;
        }

        .kek-desktop-nav-btn {
          display: none;
        }

        @media (min-width: 981px) {
          .kek-desktop-nav-btn {
            display: none;
            position: fixed;
            top: 14px;
            left: 16px;
            z-index: 2000;
            background: #0c1b33;
            color: var(--kek-gold-bright);
            border: 1.5px solid var(--kek-gold);
            border-radius: 999px;
            padding: 8px 14px;
            font-family: 'Montserrat', sans-serif;
            font-size: 0.75rem;
            font-weight: 700;
            cursor: pointer;
            box-shadow: 0 8px 22px rgba(0, 0, 0, 0.35);
            align-items: center;
            gap: 6px;
            transition: left 0.22s ease, background 0.15s ease, color 0.15s ease;
          }

          body.kek-left-nav-enabled.kek-left-nav-hidden .kek-desktop-nav-btn {
            display: inline-flex;
            left: 16px;
          }

          .kek-desktop-nav-btn:hover {
            background: var(--kek-gold);
            color: #091324;
          }
        }

        .kek-left-group-label {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 1.2px;
          text-transform: uppercase;
          color: #94a3b8;
          padding: 10px 8px 7px;
          line-height: 1.35;
        }

        .kek-left-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
          margin-bottom: 10px;
        }

        .kek-left-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          text-decoration: none;
          color: #e2e8f0;
          font-size: 0.81rem;
          font-weight: 600;
          padding: 9px 10px;
          border-radius: 10px;
          border: 1px solid transparent;
          background: transparent;
          cursor: pointer;
          text-align: left;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .kek-left-link:hover {
          background: rgba(255, 255, 255, 0.05);
          color: #ffffff;
        }

        .kek-left-link.is-active {
          background: rgba(197, 155, 39, 0.14);
          border: 1.5px solid var(--kek-gold-bright);
          color: var(--kek-gold-bright);
        }

        .kek-left-link-main {
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
        }

        .kek-left-icon {
          font-size: 0.95rem;
          flex-shrink: 0;
          line-height: 1;
        }

        .kek-left-label {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .kek-left-badge {
          background: rgba(30, 41, 59, 0.95);
          color: #e2e8f0;
          font-size: 0.7rem;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 999px;
          flex-shrink: 0;
          border: 1px solid rgba(148, 163, 184, 0.2);
        }

        .kek-left-link.is-active .kek-left-badge {
          background: var(--kek-gold);
          color: #091324;
          border-color: var(--kek-gold);
        }

        .kek-left-layout-box {
          background: rgba(15, 23, 42, 0.72);
          border: 1px solid rgba(148, 163, 184, 0.18);
          border-radius: 12px;
          padding: 12px;
          margin: 12px 0 14px;
        }

        .kek-left-layout-title {
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--kek-gold-bright);
          margin-bottom: 10px;
        }

        .kek-left-layout-btns {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }

        .kek-left-layout-btn {
          background: #0b1526;
          color: #e2e8f0;
          border: 1px solid rgba(148, 163, 184, 0.25);
          border-radius: 8px;
          padding: 8px 6px;
          font-family: 'Montserrat', sans-serif;
          font-size: 0.74rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .kek-left-layout-btn.is-selected {
          background: linear-gradient(135deg, #d4ab38 0%, #b5891b 100%);
          color: #091324;
          border-color: var(--kek-gold-bright);
        }

        .kek-left-quick-stack {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .kek-left-quick-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          text-decoration: none;
          background: rgba(15, 23, 42, 0.72);
          border: 1px solid rgba(148, 163, 184, 0.18);
          border-radius: 10px;
          padding: 10px 12px;
          color: #e2e8f0;
          font-size: 0.78rem;
          font-weight: 700;
          transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
        }

        .kek-left-quick-card:hover {
          border-color: var(--kek-gold);
          background: rgba(197, 155, 39, 0.1);
          color: var(--kek-gold-bright);
        }

        .kek-left-quick-arrow {
          color: #94a3b8;
          font-size: 0.85rem;
          flex-shrink: 0;
        }

        .kek-left-mobile-btn {
          display: none;
          position: fixed;
          bottom: 84px;
          left: 16px;
          z-index: 2000;
          background: #0c1b33;
          color: var(--kek-gold-bright);
          border: 1.5px solid var(--kek-gold);
          border-radius: 999px;
          padding: 10px 15px;
          font-family: 'Montserrat', sans-serif;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 8px 22px rgba(0, 0, 0, 0.35);
        }

        @media (max-width: 980px) {
          .kek-left-mobile-btn {
            display: inline-flex;
            align-items: center;
            gap: 6px;
          }

          .kek-left-sidebar {
            transform: translateX(-100%);
          }

          .kek-left-sidebar.is-open {
            transform: translateX(0);
          }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.classList.remove("kek-right-col-active");
    document.body.classList.add("kek-left-nav-enabled", "kek-is-subpage");

    function updateToggleLabels() {
      desktopToggleBtn.innerHTML = isHidden
        ? `<span>▶</span><span>Unhide Nav</span>`
        : `<span>◀</span><span>Hide Nav</span>`;
      desktopToggleBtn.setAttribute("aria-expanded", String(!isHidden));
      mobileToggleBtn.textContent = isHidden ? "☰ Unhide Nav" : "✕ Hide Nav";
      mobileToggleBtn.setAttribute("aria-expanded", String(!isHidden));
    }

    function applyDesktopBodyPadding() {
      if (window.innerWidth > 980) {
        document.body.style.paddingLeft = isHidden ? "0px" : SIDEBAR_WIDTH;
      } else {
        document.body.style.paddingLeft = "";
      }
    }

    function syncNavHiddenState(hidden) {
      isHidden = Boolean(hidden);
      localStorage.setItem(HIDDEN_KEY, isHidden ? "1" : "0");

      if (window.innerWidth > 980) {
        document.body.classList.toggle("kek-left-nav-hidden", isHidden);
        sidebar.classList.remove("is-open");
      } else {
        document.body.classList.remove("kek-left-nav-hidden");
        sidebar.classList.toggle("is-open", !isHidden);
      }
      applyDesktopBodyPadding();
      updateToggleLabels();
    }

    function applyReadingMode(mode) {
      readingMode = mode === "scroll" ? "scroll" : "focused";
      localStorage.setItem(MODE_KEY, readingMode);

      document.querySelectorAll(".kek-left-layout-btn").forEach((btn) => {
        btn.classList.toggle("is-selected", btn.getAttribute("data-mode") === readingMode);
      });
      window.dispatchEvent(new CustomEvent("kek:reading-mode-change", { detail: { mode: readingMode } }));
    }

    function isPageItemActive(item) {
      if (!item.pageMatch) return false;
      return currentFile === item.pageMatch;
    }

    function renderNavRow(item, active) {
      const activeClass = active ? " is-active" : "";
      const badgeHtml = item.badge ? `<span class="kek-left-badge">${item.badge}</span>` : "";
      return `
        <a href="${item.href}" class="kek-left-link${activeClass}" data-chamber="${item.chamber || ""}">
          <span class="kek-left-link-main">
            <span class="kek-left-icon">${item.icon || "•"}</span>
            <span class="kek-left-label">${item.label}</span>
          </span>
          ${badgeHtml}
        </a>
      `;
    }

    const mainPagesHtml = `
      <div class="kek-left-group-label">MAIN PAGES</div>
      <div class="kek-left-list">
        ${MAIN_PAGES.map((item) => renderNavRow(item, isPageItemActive(item))).join("")}
      </div>
    `;

    const groupsHtml = NAV_GROUPS.map((grp) => {
      const itemsHtml = grp.items.map((item) => renderNavRow(item, false)).join("");
      return `
        <div class="kek-left-group-label">${grp.heading}</div>
        <div class="kek-left-list">${itemsHtml}</div>
      `;
    }).join("");

    const communityHtml = COMMUNITY_LINKS.map(
      (q) => `
        <a href="${q.href}" class="kek-left-quick-card"${q.external ? ' target="_blank" rel="noopener noreferrer"' : ""}>
          <span class="kek-left-link-main">
            <span class="kek-left-icon">${q.icon || "•"}</span>
            <span class="kek-left-label">${q.label}</span>
          </span>
          <span class="kek-left-quick-arrow">${q.arrow || "→"}</span>
        </a>
      `
    ).join("");

    const sidebar = document.createElement("aside");
    sidebar.className = "kek-left-sidebar";
    sidebar.setAttribute("aria-label", "KEK Sanctuary Navigation");
    sidebar.innerHTML = `
      <div class="kek-left-top-bar">
        <span class="kek-left-brand-label">KEK Navigation</span>
        <button type="button" class="kek-left-hide-btn" id="kek-left-hide-btn" title="Hide Navigation">✕ Hide</button>
      </div>
      ${mainPagesHtml}
      ${groupsHtml}

      <div class="kek-left-layout-box">
        <div class="kek-left-layout-title">Reading Layout Mode</div>
        <div class="kek-left-layout-btns">
          <button type="button" class="kek-left-layout-btn ${readingMode === "focused" ? "is-selected" : ""}" data-mode="focused">Focused View</button>
          <button type="button" class="kek-left-layout-btn ${readingMode === "scroll" ? "is-selected" : ""}" data-mode="scroll">Full Scroll</button>
        </div>
      </div>

      <div class="kek-left-quick-stack">
        ${communityHtml}
      </div>
    `;

    const desktopToggleBtn = document.createElement("button");
    desktopToggleBtn.type = "button";
    desktopToggleBtn.className = "kek-desktop-nav-btn";
    desktopToggleBtn.id = "kek-desktop-nav-btn";

    const mobileToggleBtn = document.createElement("button");
    mobileToggleBtn.type = "button";
    mobileToggleBtn.className = "kek-left-mobile-btn";

    sidebar.querySelector("#kek-left-hide-btn")?.addEventListener("click", () => {
      syncNavHiddenState(true);
    });

    desktopToggleBtn.addEventListener("click", () => {
      syncNavHiddenState(!isHidden);
    });

    mobileToggleBtn.addEventListener("click", () => {
      syncNavHiddenState(!isHidden);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 980) {
        document.body.classList.toggle("kek-left-nav-hidden", isHidden);
        sidebar.classList.remove("is-open");
      } else {
        document.body.classList.remove("kek-left-nav-hidden");
        sidebar.classList.toggle("is-open", !isHidden);
      }
      applyDesktopBodyPadding();
      updateToggleLabels();
    });

    sidebar.querySelectorAll(".kek-left-layout-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyReadingMode(btn.getAttribute("data-mode"));
      });
    });

    sidebar.querySelectorAll(".kek-left-link").forEach((link) => {
      link.addEventListener("click", () => {
        if (window.innerWidth <= 980) {
          syncNavHiddenState(true);
        }
      });
    });

    document.body.insertBefore(sidebar, document.body.firstChild);
    document.body.appendChild(desktopToggleBtn);
    document.body.appendChild(mobileToggleBtn);

    if (window.innerWidth > 980 && isHidden) {
      document.body.classList.add("kek-left-nav-hidden");
    }

    applyDesktopBodyPadding();
    updateToggleLabels();
    applyReadingMode(readingMode);
  }

  // =========================================================================
  // PART B: MILLISECOND-SYNCHRONIZED CONTINUOUS 24/7 ALTAR RADIO FOOTER
  // =========================================================================
  if (window.__KEK_RADIO_INITIALIZED__) return;
  window.__KEK_RADIO_INITIALIZED__ = true;

  const GLOBAL_RADIO_EPOCH_MS = window.KEK_RADIO_EPOCH_MS || Date.UTC(2026, 0, 1, 0, 0, 0);
  const HEARTBEAT_TTL_MS = 90000;

  const DEFAULT_ALTAR_PLAYLIST = window.KEK_FALLBACK_TRACKS || [
    { id: "kek-01", title: "Apostolic Governance: The Governing Lord", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-03-14%2021.14.55%20Governing%20Lord", durationSec: 3600 },
    { id: "kek-02", title: "Apostolic Governance & Courtroom Prayer (Africa Watch I)", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-03-19%2007.54.07%20AFRICA", durationSec: 3000 },
    { id: "kek-03", title: "Territorial Alignment & Intercession (Africa Watch II)", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-03-19%2021.46.56%20AFRICA", durationSec: 2100 },
    { id: "kek-04", title: "Kingdom Equipping: Courts of Heaven Protocols", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-04-22%2022.06.35%20Kingdom%20Equipping%20Center", durationSec: 2700 },
    { id: "kek-05", title: "Kingdom Equipping: Priesthood & Melchizedek Order", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-04-29%2022.20.34%20Kingdom%20Equipping%20Center", durationSec: 3000 },
    { id: "kek-06", title: "Ekklesia Legislative Assembly & Territorial Watch", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-04%2020.21.23%20KEF", durationSec: 3900 },
    { id: "kek-07", title: "Kingdom Equipping: Sonship & Governance Maturity", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-06%2021.52.19%20Kingdom%20Equipping%20Center", durationSec: 3100 },
    { id: "kek-08", title: "Kingdom Equipping: Goshen Cities & Covenant Builders", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-13%2022.15.46%20Kingdom%20Equipping%20Center", durationSec: 4200 },
    { id: "kek-09", title: "Kingdom Equipping: Binding, Loosing & Altar Decrees", url: "https://archive.org/download/2023-05-13-22.15.46-kingdom-ekklesias-koinonia/2023-05-27%2021.37.53%20Kingdom%20Equipping%20Center", durationSec: 2700 }
  ];

  const RADIO_STORAGE = {
    muted: "kek_radio_muted",
    volume: "kek_radio_volume"
  };

  let navPlaylist = (window.KEK_SHARED_PLAYLIST && window.KEK_SHARED_PLAYLIST.length > 0)
    ? [...window.KEK_SHARED_PLAYLIST]
    : [...DEFAULT_ALTAR_PLAYLIST];
  let navRemotePlaylistSync = window.KEK_REMOTE_PLAYLIST_SYNC || null;
  let navRemoteLiveState = { is_live: false };
  let activeTrackIndex = 0;
  let errorRetryTimer = null;

  function enforceHttps(url) {
    return url ? url.trim().replace(/^http:\/\//i, "https://") : "";
  }

  function isAltarActivelyLive(state) {
    if (!state || !state.is_live) return false;
    if (state.last_heartbeat_ms && (Date.now() - state.last_heartbeat_ms > HEARTBEAT_TTL_MS)) {
      return false;
    }
    return true;
  }

  // Exact same floating-point millisecond sync calculation as watch-hub.html
  function getSynchronizedPlaylistTrack() {
    if (typeof window.KEK_GET_SYNC_POSITION === "function") {
      return window.KEK_GET_SYNC_POSITION();
    }

    const list = (window.KEK_SHARED_PLAYLIST && window.KEK_SHARED_PLAYLIST.length > 0)
      ? window.KEK_SHARED_PLAYLIST
      : (navPlaylist.length > 0 ? navPlaylist : DEFAULT_ALTAR_PLAYLIST);
    const durations = list.map((t) => Math.max(60, Number(t.durationSec) || 2700));
    const totalCycleSec = durations.reduce((sum, d) => sum + d, 0);

    const syncState = window.KEK_REMOTE_PLAYLIST_SYNC || navRemotePlaylistSync;
    if (syncState && typeof syncState.forced_track_index === "number" && syncState.started_at_ms) {
      const elapsedSinceForceSec = Math.max(0, (Date.now() - syncState.started_at_ms) / 1000);
      let rem = elapsedSinceForceSec % totalCycleSec;
      let idx = ((syncState.forced_track_index % list.length) + list.length) % list.length;
      while (rem >= durations[idx]) {
        rem -= durations[idx];
        idx = (idx + 1) % list.length;
      }
      return { trackIndex: idx, track: list[idx], offsetSec: rem };
    }

    const elapsedGlobalSec = Math.max(0, (Date.now() - GLOBAL_RADIO_EPOCH_MS) / 1000);
    let rem = elapsedGlobalSec % totalCycleSec;
    let idx = 0;
    while (rem >= durations[idx]) {
      rem -= durations[idx];
      idx = (idx + 1) % list.length;
    }
    return { trackIndex: idx, track: list[idx], offsetSec: rem };
  }

  function formatUtcOffset(offsetMinutesEast) {
    const sign = offsetMinutesEast >= 0 ? "+" : "-";
    const abs = Math.abs(offsetMinutesEast);
    const hh = String(Math.floor(abs / 60)).padStart(2, "0");
    const mm = String(abs % 60).padStart(2, "0");
    return mm === "00" ? `UTC${sign}${hh}` : `UTC${sign}${hh}:${mm}`;
  }

  function formatTimeInZone(now, timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).formatToParts(now);
      const map = {};
      for (const p of parts) {
        if (p.type !== "literal") map[p.type] = p.value;
      }
      const hour = (parseInt(map.hour, 10) || 0) % 24;
      const time = `${String(hour).padStart(2, "0")}:${map.minute || "00"}:${map.second || "00"}`;

      let shortTz = "";
      try {
        const tzParts = new Intl.DateTimeFormat("en-US", {
          timeZone,
          timeZoneName: "short"
        }).formatToParts(now);
        shortTz = tzParts.find((p) => p.type === "timeZoneName")?.value || "";
      } catch (_) {}

      return { time, hour, shortTz };
    } catch (_) {
      const pad = (n) => String(n).padStart(2, "0");
      return {
        time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
        hour: now.getHours(),
        shortTz: formatUtcOffset(-now.getTimezoneOffset())
      };
    }
  }

  function getThreeTimezones(now = new Date()) {
    const jer = formatTimeInZone(now, "Asia/Jerusalem");
    const eat = formatTimeInZone(now, "Africa/Nairobi");

    let resolvedTz = "";
    try {
      resolvedTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (_) {}

    const localOffset = formatUtcOffset(-now.getTimezoneOffset());
    const localFormatted = resolvedTz
      ? formatTimeInZone(now, resolvedTz)
      : formatTimeInZone(now, undefined);
    const localZoneLabel = resolvedTz || "Local Device Time";
    const localBadge =
      localFormatted.shortTz && localFormatted.shortTz !== localOffset
        ? `${localZoneLabel} (${localFormatted.shortTz}, ${localOffset})`
        : `${localZoneLabel} (${localOffset})`;

    return {
      jerusalem: {
        id: "Asia/Jerusalem",
        label: "Jerusalem",
        time: jer.time,
        hour: jer.hour,
        zoneLabel: jer.shortTz || "IST/IDT"
      },
      nairobi: {
        id: "Africa/Nairobi",
        label: "Nairobi",
        time: eat.time,
        hour: eat.hour,
        zoneLabel: eat.shortTz || "EAT (UTC+03)"
      },
      local: {
        id: resolvedTz || "local",
        label: resolvedTz || "Local Device Time",
        offset: localOffset,
        shortTz: localFormatted.shortTz || localOffset,
        badge: localBadge,
        time: localFormatted.time,
        hour: localFormatted.hour
      }
    };
  }

  function getJerusalemWatchIndex(jerHour) {
    return Math.floor((((jerHour % 24) + 24) % 24 - 18 + 24) % 24 / 3) + 1;
  }

  function getActiveWatchInfo(now = new Date()) {
    const tz = getThreeTimezones(now);
    const jerHour = tz.jerusalem.hour;
    const watchIndex = getJerusalemWatchIndex(jerHour);
    const isPeakCorporateWatch = watchIndex === 3 || watchIndex === 8;

    const watchNames = {
      1: "1st Watch • Evening Gate (18:00–21:00 Jerusalem)",
      2: "2nd Watch • Night Shield (21:00–00:00 Jerusalem)",
      3: "3rd Watch • Midnight Courtroom (00:00–03:00 Jerusalem)",
      4: "4th Watch • Breaking of Day (03:00–06:00 Jerusalem)",
      5: "5th Watch • Dawn Commissioning (06:00–09:00 Jerusalem)",
      6: "6th Watch • Melchizedek Council (09:00–12:00 Jerusalem)",
      7: "7th Watch • Noonday Gate (12:00–15:00 Jerusalem)",
      8: "8th Watch • 9th Hour Gate (15:00–18:00 Jerusalem)"
    };

    const synced = getSynchronizedPlaylistTrack();

    return {
      watchIndex,
      jerWatchIndex: watchIndex,
      watchName: watchNames[watchIndex],
      jerWatchName: watchNames[watchIndex],
      eatTime: tz.nairobi.time,
      jerTime: tz.jerusalem.time,
      localTime: tz.local.time,
      localZone: tz.local.badge,
      timezones: tz,
      isPeakCorporateWatch,
      stream: synced.track
    };
  }

  if (!document.getElementById("kek-radio-bar-styles")) {
    const rStyle = document.createElement("style");
    rStyle.id = "kek-radio-bar-styles";
    rStyle.textContent = `
      body { padding-bottom: 72px; }
      .kek-radio-footer {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1550;
        background: rgba(6, 14, 28, 0.98);
        backdrop-filter: blur(10px);
        border-top: 1.5px solid rgba(197, 155, 39, 0.55);
        color: #f8fafc;
        font-family: 'Montserrat', sans-serif;
        padding: 9px 18px;
        box-shadow: 0 -6px 24px rgba(0, 0, 0, 0.35);
      }
      @media (min-width: 981px) {
        body.kek-left-nav-enabled:not(.kek-left-nav-hidden) .kek-radio-footer {
          left: ${SIDEBAR_WIDTH};
        }
      }
      .kek-radio-inner {
        max-width: 1480px;
        margin: 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .kek-radio-controls { display: flex; align-items: center; gap: 8px; }
      .kek-radio-btn {
        background: linear-gradient(135deg, #d4ab38 0%, #b5891b 100%);
        color: #091324;
        border: none;
        border-radius: 999px;
        padding: 7px 14px;
        font-family: 'Montserrat', sans-serif;
        font-size: 0.76rem;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .kek-radio-btn-secondary {
        background: rgba(255, 255, 255, 0.08);
        color: #e2e8f0;
        border: 1px solid rgba(197, 155, 39, 0.35);
        border-radius: 999px;
        padding: 6px 11px;
        font-family: 'Montserrat', sans-serif;
        font-size: 0.72rem;
        font-weight: 700;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .kek-radio-btn-secondary:hover { border-color: #e3bc4b; color: #e3bc4b; }
      .kek-radio-status-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
      .kek-radio-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 0.68rem;
        font-weight: 800;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        flex-shrink: 0;
        background: rgba(34, 197, 94, 0.16);
        border: 1px solid rgba(34, 197, 94, 0.45);
        color: #86efac;
      }
      .kek-radio-pill.is-live-takeover {
        background: rgba(239, 68, 68, 0.24);
        border-color: rgba(239, 68, 68, 0.75);
        color: #fecaca;
      }
      .kek-radio-pill.is-offline {
        background: rgba(239, 68, 68, 0.16);
        border-color: rgba(239, 68, 68, 0.45);
        color: #fca5a5;
      }
      .kek-radio-meta {
        font-size: 0.76rem;
        color: #cbd5e1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .kek-radio-meta strong { color: #e3bc4b; }
      .kek-radio-right { display: flex; align-items: center; gap: 10px; }
      .kek-radio-vol { width: 78px; accent-color: #c59b27; cursor: pointer; }
      .kek-active-watch-badge {
        background: rgba(197, 155, 39, 0.14);
        color: #e3bc4b;
        border: 1px solid rgba(197, 155, 39, 0.45);
        border-radius: 999px;
        padding: 5px 11px;
        font-family: 'Montserrat', sans-serif;
        font-size: 0.71rem;
        font-weight: 700;
        white-space: nowrap;
      }
      .kek-tz-strip {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 10px;
        margin: 12px 0;
      }
      .kek-tz-card {
        background: #0c1b33;
        border: 1px solid rgba(197, 155, 39, 0.45);
        border-radius: 10px;
        padding: 11px 13px;
        color: #f8fafc;
      }
      .kek-tz-label {
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.7px;
        color: #e3bc4b;
      }
      .kek-tz-time {
        font-family: monospace;
        font-size: 1.05rem;
        font-weight: 800;
        margin: 3px 0;
        color: #ffffff;
      }
      .kek-tz-meta {
        font-size: 0.73rem;
        color: #cbd5e1;
      }
      @media (max-width: 760px) {
        body { padding-bottom: 104px; }
        .kek-radio-vol { display: none; }
      }
    `;
    document.head.appendChild(rStyle);
  }

  const footer = document.createElement("div");
  footer.className = "kek-radio-footer";
  footer.setAttribute("role", "region");
  footer.setAttribute("aria-label", "KEK 24/7 Sanctuary Radio Player");
  footer.innerHTML = `
    <div class="kek-radio-inner">
      <div class="kek-radio-controls">
        <button type="button" class="kek-radio-btn" id="kek-radio-play-btn">▶ Listen 24/7</button>
        <button type="button" class="kek-radio-btn-secondary" id="kek-radio-reconnect-btn" title="Re-sync to Master Altar Clock">↻ Sync</button>
        <button type="button" class="kek-radio-btn-secondary" id="kek-radio-mute-btn" title="Mute / Unmute">🔊</button>
      </div>
      <div class="kek-radio-status-wrap">
        <span class="kek-radio-pill" id="kek-radio-status-pill">● ALTAR 24/7</span>
        <div class="kek-radio-meta" id="kek-radio-track-info">
          <strong>KEK Altar Radio:</strong> Synchronizing Jerusalem, Nairobi &amp; Local Watches...
        </div>
      </div>
      <div class="kek-radio-right">
        <span class="kek-active-watch-badge" id="kek-active-watch-badge" title="Current Active Biblical Watch (Jerusalem Time)">⏱️ Syncing Watch...</span>
        <a href="index.html?chamber=courtroom-101&amp;book=1" class="kek-radio-btn-secondary" title="Book Judicial Session">📅 Book</a>
        <a href="watch-hub.html" class="kek-radio-btn-secondary" title="Open Live Watch Hub">📺 Watch Hub</a>
        <input type="range" class="kek-radio-vol" id="kek-radio-vol" min="0" max="1" step="0.05" value="0.85" aria-label="Radio Volume">
      </div>
    </div>
  `;
  document.body.appendChild(footer);

  const audio = new Audio();
  audio.preload = "none";
  audio.loop = false;

  const playBtn = document.getElementById("kek-radio-play-btn");
  const reconnectBtn = document.getElementById("kek-radio-reconnect-btn");
  const muteBtn = document.getElementById("kek-radio-mute-btn");
  const statusPill = document.getElementById("kek-radio-status-pill");
  const trackInfo = document.getElementById("kek-radio-track-info");
  const activeWatchBadge = document.getElementById("kek-active-watch-badge");
  const volSlider = document.getElementById("kek-radio-vol");

  const savedVol = parseFloat(localStorage.getItem(RADIO_STORAGE.volume));
  audio.volume = !Number.isNaN(savedVol) && savedVol >= 0 && savedVol <= 1 ? savedVol : 0.85;
  volSlider.value = String(audio.volume);

  audio.muted = localStorage.getItem(RADIO_STORAGE.muted) === "1";
  muteBtn.textContent = audio.muted ? "🔇" : "🔊";

  function setStatus(isOffline, label, isLiveTakeover = false) {
    statusPill.classList.toggle("is-offline", isOffline);
    statusPill.classList.toggle("is-live-takeover", isLiveTakeover && !isOffline);
    statusPill.textContent = label;
  }

  function hasHubMasterControl() {
    return Boolean(window.KEK_HUB_RADIO_CONTROL && typeof window.KEK_HUB_RADIO_CONTROL.toggle === "function");
  }

  function syncNavFromHubMaster(detail) {
    if (!detail) return;
    const info = getActiveWatchInfo();
    const tz = info.timezones;
    if (activeWatchBadge) {
      activeWatchBadge.textContent = `⏱️ ${info.watchName}`;
    }

    if (detail.isPlaying) {
      playBtn.textContent = "⏸ Pause Radio";
      if (detail.isLive) {
        setStatus(false, `🔴 LIVE: ${detail.liveHost || "WATCHMAN"}`, true);
      } else {
        setStatus(false, `● ON AIR • WATCH ${info.watchIndex}`, false);
      }
    } else {
      playBtn.textContent = "▶ Listen 24/7";
      if (detail.isLive) {
        setStatus(false, `🔴 LIVE: ${detail.liveHost || "WATCHMAN"}`, true);
      } else {
        setStatus(false, "● ALTAR 24/7", false);
      }
    }

    const displayTrack = detail.isLive
      ? `🔴 LIVE PRAYER: ${detail.liveHost || "Watchman"} (${detail.watchName || info.watchName})`
      : `${detail.trackTitle || info.stream.title}${info.isPeakCorporateWatch ? " [CORPORATE ALTAR HOUR]" : ""}`;

    trackInfo.innerHTML = `
      <strong>Jerusalem:</strong> ${tz.jerusalem.time} (${tz.jerusalem.zoneLabel}) &bull; <strong>Nairobi:</strong> ${tz.nairobi.time} (EAT) &bull; <strong>24/7 Altar:</strong> ${displayTrack}
    `;
  }

  function updateClockAndWatchDisplay() {
    if (hasHubMasterControl()) {
      syncNavFromHubMaster(window.KEK_HUB_RADIO_CONTROL.getState());
      return;
    }

    const info = getActiveWatchInfo();
    const synced = getSynchronizedPlaylistTrack();
    activeTrackIndex = synced.trackIndex;
    const peakTag = info.isPeakCorporateWatch ? " [CORPORATE ALTAR HOUR]" : "";
    const tz = info.timezones;
    const liveActive = isAltarActivelyLive(navRemoteLiveState);

    if (activeWatchBadge) {
      activeWatchBadge.textContent = `⏱️ ${info.watchName}`;
    }

    if (liveActive) {
      setStatus(false, `🔴 LIVE: ${navRemoteLiveState.host_name || "WATCHMAN"}`, true);
    } else if (!audio.paused) {
      setStatus(false, `● ON AIR • WATCH ${info.watchIndex}`, false);
    }

    const streamDisplay = liveActive
      ? `🔴 LIVE PRAYER: ${navRemoteLiveState.host_name || "Watchman"} — <a href="watch-hub.html#radio" style="color:#fde047;font-weight:700;">Join Live Audio in Watch Hub</a>`
      : `${synced.track.title}${peakTag}`;

    trackInfo.innerHTML = `
      <strong>Jerusalem:</strong> ${tz.jerusalem.time} (${tz.jerusalem.zoneLabel}) &bull; <strong>Nairobi:</strong> ${tz.nairobi.time} (EAT) &bull; <strong>24/7 Altar:</strong> ${streamDisplay}
    `;

    window.dispatchEvent(
      new CustomEvent("kek:watch-tick", {
        detail: {
          ...info,
          selectedWatchNumber: info.watchIndex,
          selectedStreamTitle: synced.track.title,
          isPlaying: !audio.paused
        }
      })
    );
  }

  // Indefinite continuous playback across all non-hub pages
  function loadAndPlay(advanceToNextFromStart = false) {
    if (hasHubMasterControl()) {
      audio.pause();
      window.KEK_HUB_RADIO_CONTROL.play();
      return;
    }

    if (errorRetryTimer) {
      clearTimeout(errorRetryTimer);
      errorRetryTimer = null;
    }

    const info = getActiveWatchInfo();
    const list = (window.KEK_SHARED_PLAYLIST && window.KEK_SHARED_PLAYLIST.length > 0)
      ? window.KEK_SHARED_PLAYLIST
      : (navPlaylist.length > 0 ? navPlaylist : DEFAULT_ALTAR_PLAYLIST);

    let targetTrack;
    let startOffset = 0;

    if (advanceToNextFromStart) {
      activeTrackIndex = (activeTrackIndex + 1) % list.length;
      targetTrack = list[activeTrackIndex];
      startOffset = 0;
    } else {
      const synced = getSynchronizedPlaylistTrack();
      activeTrackIndex = synced.trackIndex;
      targetTrack = synced.track;
      startOffset = synced.offsetSec;
    }

    const safeUrl = enforceHttps(targetTrack.url);
    setStatus(false, "● SYNCING...");

    if (audio.src !== safeUrl) {
      audio.src = safeUrl;
    }

    const seekAndBegin = () => {
      if (!advanceToNextFromStart && Number.isFinite(audio.duration) && audio.duration > 10) {
        const safeMax = Math.max(0, audio.duration - 2.5);
        audio.currentTime = Math.min(startOffset % audio.duration, safeMax);
      } else {
        audio.currentTime = 0;
      }

      audio
        .play()
        .then(() => {
          playBtn.textContent = "⏸ Pause Radio";
          setStatus(false, `● ON AIR • WATCH ${info.watchIndex}`);
          updateClockAndWatchDisplay();
        })
        .catch((err) => {
          if (err && err.name === "AbortError") return;
          playBtn.textContent = "▶ Listen 24/7";
          setStatus(true, "● STREAM STANDBY — SYNC");
        });
    };

    if (audio.readyState >= 1) {
      seekAndBegin();
    } else {
      audio.onloadedmetadata = seekAndBegin;
      audio.play().catch(() => {});
    }
  }

  function pauseRadio() {
    if (hasHubMasterControl()) {
      audio.pause();
      window.KEK_HUB_RADIO_CONTROL.pause();
      return;
    }

    if (errorRetryTimer) {
      clearTimeout(errorRetryTimer);
      errorRetryTimer = null;
    }
    audio.pause();
    playBtn.textContent = "▶ Listen 24/7";
    setStatus(false, "● PAUSED");
    updateClockAndWatchDisplay();
  }

  // Continuous indefinite rotation on natural track end
  audio.addEventListener("ended", () => {
    if (!hasHubMasterControl()) {
      loadAndPlay(true);
    }
  });

  // Self-healing auto-skip on network/track error so 24/7 radio never stops
  audio.addEventListener("error", () => {
    if (hasHubMasterControl()) return;
    setStatus(true, "● RECONNECTING NEXT TRACK...");
    errorRetryTimer = setTimeout(() => loadAndPlay(true), 1500);
  });

  playBtn.addEventListener("click", () => {
    if (hasHubMasterControl()) {
      audio.pause();
      window.KEK_HUB_RADIO_CONTROL.toggle();
      return;
    }
    audio.paused ? loadAndPlay(false) : pauseRadio();
  });

  reconnectBtn.addEventListener("click", () => {
    if (hasHubMasterControl()) {
      audio.pause();
      window.KEK_HUB_RADIO_CONTROL.play();
      return;
    }
    loadAndPlay(false);
  });

  muteBtn.addEventListener("click", () => {
    audio.muted = !audio.muted;
    localStorage.setItem(RADIO_STORAGE.muted, audio.muted ? "1" : "0");
    muteBtn.textContent = audio.muted ? "🔇" : "🔊";
    if (hasHubMasterControl()) {
      window.KEK_HUB_RADIO_CONTROL.setVolume(audio.muted ? 0 : audio.volume);
    }
  });

  volSlider.addEventListener("input", () => {
    const val = parseFloat(volSlider.value);
    audio.volume = val;
    localStorage.setItem(RADIO_STORAGE.volume, String(val));
    if (val > 0 && audio.muted) {
      audio.muted = false;
      muteBtn.textContent = "🔊";
    }
    if (hasHubMasterControl()) {
      window.KEK_HUB_RADIO_CONTROL.setVolume(audio.muted ? 0 : val);
    }
  });

  // Mirror watch-hub.html state events in real time
  window.addEventListener("kek:hub-radio-state", (e) => {
    audio.pause();
    syncNavFromHubMaster(e.detail);
  });

  window.addEventListener("kek:playlist-updated", (e) => {
    if (e.detail && Array.isArray(e.detail.playlist) && e.detail.playlist.length > 0) {
      navPlaylist = [...e.detail.playlist];
    }
  });

  // Subscribe to Firestore playlist & sync state on all non-hub pages so every page matches millisecond-for-millisecond
  if (!hasHubMasterControl()) {
    Promise.all([
      import("./firebase-config.js"),
      import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
    ])
      .then(([{ db }, { doc, collection, onSnapshot }]) => {
        if (!db) return;

        onSnapshot(collection(db, "altar_playlist"), (snap) => {
          const loaded = [];
          snap.forEach((d) => loaded.push({ id: d.id, ...d.data() }));
          loaded.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
          if (loaded.length > 0) {
            navPlaylist = loaded;
            window.KEK_SHARED_PLAYLIST = loaded;
            updateClockAndWatchDisplay();
          }
        });

        onSnapshot(doc(db, "altar_live", "playlist_sync"), (snap) => {
          navRemotePlaylistSync = snap.exists() ? snap.data() : null;
          window.KEK_REMOTE_PLAYLIST_SYNC = navRemotePlaylistSync;
          if (!audio.paused) {
            loadAndPlay(false);
          } else {
            updateClockAndWatchDisplay();
          }
        });

        onSnapshot(doc(db, "altar_live", "status"), (snap) => {
          navRemoteLiveState = snap.exists() ? snap.data() : { is_live: false };
          if (isAltarActivelyLive(navRemoteLiveState) && !audio.paused) {
            audio.pause();
            playBtn.textContent = "▶ Listen 24/7";
          }
          updateClockAndWatchDisplay();
        });
      })
      .catch(() => {});
  }

  function renderThreeTimezoneStrip(containerEl, now = new Date()) {
    if (!containerEl) return null;
    const info = getActiveWatchInfo(now);
    const tz = info.timezones;
    containerEl.innerHTML = `
      <div class="kek-tz-strip">
        <div class="kek-tz-card kek-tz-jerusalem">
          <div class="kek-tz-label">Jerusalem (Zion Standard)</div>
          <div class="kek-tz-time">${tz.jerusalem.time}</div>
          <div class="kek-tz-meta">Asia/Jerusalem &bull; ${tz.jerusalem.zoneLabel} &bull; ${info.watchName}</div>
        </div>
        <div class="kek-tz-card kek-tz-nairobi">
          <div class="kek-tz-label">Nairobi (Apostolic Hub)</div>
          <div class="kek-tz-time">${tz.nairobi.time}</div>
          <div class="kek-tz-meta">Africa/Nairobi &bull; ${tz.nairobi.zoneLabel}</div>
        </div>
        <div class="kek-tz-card kek-tz-local">
          <div class="kek-tz-label">Your Login / Local Timezone</div>
          <div class="kek-tz-time">${tz.local.time}</div>
          <div class="kek-tz-meta">${tz.local.badge}</div>
        </div>
      </div>
    `;
    return info;
  }

  window.KEKTimezones = {
    getJerusalemWatchIndex,
    getThreeTimezones,
    getActiveWatchInfo,
    renderThreeTimezoneStrip
  };

  window.KEKRadio = {
    play: () => loadAndPlay(false),
    pause: pauseRadio,
    reconnect: () => loadAndPlay(false),
    getActiveWatchInfo
  };

  updateClockAndWatchDisplay();
  setInterval(updateClockAndWatchDisplay, 1000);

  // =========================================================================
  // PART C: ULTRA-LIGHT LAZY LAUNCHER FOR RAG AI SPIRITUAL CONCIERGE (<2 KB)
  // =========================================================================
  if (currentFile !== "admin.html" && currentFile !== "playlist.html" && !document.getElementById("kek-concierge-launcher")) {
    const cBtn = document.createElement("button");
    cBtn.type = "button";
    cBtn.id = "kek-concierge-launcher";
    cBtn.setAttribute("aria-label", "Open KEK AI Spiritual Concierge");
    cBtn.textContent = "✨ Ask KEK AI";
    cBtn.style.cssText =
      "position:fixed;right:16px;bottom:84px;z-index:2400;background:linear-gradient(135deg,#0c1b33 0%,#162f59 100%);" +
      "color:#e3bc4b;border:1.5px solid #c59b27;border-radius:999px;padding:10px 15px;min-height:44px;" +
      "font-family:'Montserrat',sans-serif;font-size:0.78rem;font-weight:700;cursor:pointer;" +
      "box-shadow:0 8px 24px rgba(0,0,0,0.42);display:inline-flex;align-items:center;gap:6px;";
    if (window.innerWidth <= 760) cBtn.style.bottom = "112px";

    cBtn.addEventListener("click", () => {
      if (window.KEKConcierge && typeof window.KEKConcierge.open === "function") {
        window.KEKConcierge.open();
        return;
      }
      cBtn.textContent = "⏳ Loading Concierge...";
      const s = document.createElement("script");
      s.src = "assets/kek-concierge.js";
      s.onload = () => {
        cBtn.textContent = "✨ Ask KEK AI";
      };
      s.onerror = () => {
        cBtn.textContent = "✨ Ask KEK AI";
      };
      document.body.appendChild(s);
    });
    document.body.appendChild(cBtn);
  }
})();
