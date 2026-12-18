/**
 * Lightweight Click-to-Load YouTube Video Facade (Zero iframe bytes until clicked)
 * Supports:
 *  - data-yt-id="VIDEO_ID"            -> mounts youtube-nocookie.com embed iframe on click
 *  - data-yt-playlist="PLAYLIST_ID"   -> mounts youtube-nocookie.com playlist iframe on click
 *  - data-channel-url="https://..."   -> opens official broadcast URL cleanly on click if no ID yet
 *  - data-video-slot="0|1|2"          -> optionally hydrates youtube_id from content/videos/index.json
 */
(function () {
  let cmsVideosPromise = null;

  function resolveRootPrefix() {
    const path = window.location.pathname || "/";
    const segs = path.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
    const isFile = segs.length > 0 && segs[segs.length - 1].includes(".");
    const depth = isFile ? segs.length - 1 : segs.length;
    return depth > 0 ? "../".repeat(depth) : "./";
  }

  function extractYouTubeId(input) {
    const raw = String(input || "").trim();
    if (!raw) return "";
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
    const m = raw.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : "";
  }

  function loadCmsVideos() {
    if (!cmsVideosPromise) {
      cmsVideosPromise = fetch(`${resolveRootPrefix()}content/videos/index.json`)
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []);
    }
    return cmsVideosPromise;
  }

  function injectFacadeControlStyles() {
    if (document.getElementById("kek-vf-ctrl-styles")) return;
    const st = document.createElement("style");
    st.id = "kek-vf-ctrl-styles";
    st.textContent = `
      .kek-vf-active { position: relative; display: flex; flex-direction: column; background: #060e1c; }
      .kek-vf-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 6px 10px; background: #0a1a33; border-bottom: 1px solid rgba(201,154,36,0.5);
        color: #f8fafc; font-size: 0.76rem; font-weight: 700; flex-shrink: 0;
      }
      .kek-vf-bar-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #f0cf65; }
      .kek-vf-bar-btns { display: inline-flex; gap: 6px; flex-shrink: 0; }
      .kek-vf-btn {
        background: rgba(255,255,255,0.1); color: #f8fafc; border: 1px solid rgba(201,154,36,0.55);
        border-radius: 6px; padding: 4px 9px; min-height: 30px; font-size: 0.72rem; font-weight: 700;
        cursor: pointer; white-space: nowrap;
      }
      .kek-vf-btn:hover { background: #c99a24; color: #081326; }
      .kek-vf-frame-wrap { flex: 1; width: 100%; min-height: 0; position: relative; }
      .kek-vf-expanded {
        position: fixed !important; inset: 0 !important; z-index: 9999 !important;
        width: 100vw !important; height: 100dvh !important; aspect-ratio: auto !important;
        border-radius: 0 !important; max-width: none !important; margin: 0 !important;
      }
    `;
    document.head.appendChild(st);
  }

  function toggleElementFullscreen(el, btnEl) {
    const isNativeFs = document.fullscreenElement === el || document.webkitFullscreenElement === el;
    const isTheaterFs = el.classList.contains("kek-vf-expanded");
    if (isNativeFs) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
      if (btnEl) btnEl.textContent = "⛶ Fullscreen";
      return;
    }
    if (isTheaterFs) {
      el.classList.remove("kek-vf-expanded");
      document.body.style.overflow = "";
      if (btnEl) btnEl.textContent = "⛶ Fullscreen";
      return;
    }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) {
      Promise.resolve(req.call(el)).then(() => {
        if (btnEl) btnEl.textContent = "🗗 Exit Full";
      }).catch(() => {
        el.classList.add("kek-vf-expanded");
        document.body.style.overflow = "hidden";
        if (btnEl) btnEl.textContent = "🗗 Exit Full";
      });
    } else {
      el.classList.add("kek-vf-expanded");
      document.body.style.overflow = "hidden";
      if (btnEl) btnEl.textContent = "🗗 Exit Full";
    }
  }

  function bindFacade(el) {
    if (el.dataset.facadeReady === "1") return;
    el.dataset.facadeReady = "1";
    injectFacadeControlStyles();

    const getYtId = () => extractYouTubeId(el.getAttribute("data-yt-id") || "");
    const getYtList = () => String(el.getAttribute("data-yt-playlist") || "").trim();
    const getChannelUrl = () => String(el.getAttribute("data-channel-url") || "").trim();
    const title = el.getAttribute("data-yt-title") || el.getAttribute("data-title") || "Play Kingdom Ekklesias Koinonia Broadcast";
    const safeTitle = title.replace(/"/g, "&quot;");

    const ytIdInitial = getYtId();
    const poster =
      el.getAttribute("data-yt-poster") ||
      (ytIdInitial ? `https://i.ytimg.com/vi/${encodeURIComponent(ytIdInitial)}/hqdefault.jpg` : "");

    if (!el.querySelector("img") && poster) {
      el.innerHTML = `
        <img src="${poster}" alt="${safeTitle}" loading="lazy" decoding="async" width="640" height="360">
        <button type="button" class="kek-video-play-btn" aria-label="Play ${safeTitle}">▶</button>
        <div class="kek-video-caption">${title}</div>
      `;
    }
    const savedPosterHtml = el.innerHTML;

    const collapseBack = (e) => {
      if (e) e.stopPropagation();
      if (document.fullscreenElement === el) document.exitFullscreen?.().catch(() => {});
      el.classList.remove("kek-vf-active", "kek-vf-expanded");
      document.body.style.overflow = "";
      el.innerHTML = savedPosterHtml;
    };

    const activate = () => {
      if (el.classList.contains("kek-vf-active")) return;
      const ytId = getYtId();
      const ytList = getYtList();
      if (ytId || ytList) {
        const src = ytId
          ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0`
          : `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(ytList)}&autoplay=1`;
        el.classList.add("kek-vf-active");
        el.innerHTML = `
          <div class="kek-vf-bar">
            <span class="kek-vf-bar-title">${safeTitle}</span>
            <div class="kek-vf-bar-btns">
              <button type="button" class="kek-vf-btn" data-vf-fs>⛶ Fullscreen</button>
              <button type="button" class="kek-vf-btn" data-vf-close>🗕 Collapse</button>
            </div>
          </div>
          <div class="kek-vf-frame-wrap">
            <iframe src="${src}" title="${safeTitle}" style="width:100%;height:100%;border:0;display:block;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>
          </div>
        `;
        const fsBtn = el.querySelector("[data-vf-fs]");
        fsBtn?.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleElementFullscreen(el, fsBtn);
        });
        el.querySelector("[data-vf-close]")?.addEventListener("click", collapseBack);
        return;
      }
      const fallbackUrl = getChannelUrl();
      if (fallbackUrl && /^https?:\/\//i.test(fallbackUrl)) {
        window.open(fallbackUrl, "_blank", "noopener,noreferrer");
      }
    };

    document.addEventListener("fullscreenchange", () => {
      const fsBtn = el.querySelector("[data-vf-fs]");
      if (fsBtn && document.fullscreenElement !== el && !el.classList.contains("kek-vf-expanded")) {
        fsBtn.textContent = "⛶ Fullscreen";
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && el.classList.contains("kek-vf-expanded")) {
        el.classList.remove("kek-vf-expanded");
        document.body.style.overflow = "";
        const fsBtn = el.querySelector("[data-vf-fs]");
        if (fsBtn) fsBtn.textContent = "⛶ Fullscreen";
      }
    });

    el.addEventListener("click", activate);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  }

  function initVideoFacades() {
    const nodes = document.querySelectorAll(
      ".kek-video-facade[data-yt-id], .kek-video-facade[data-yt-playlist], .kek-video-facade[data-channel-url]"
    );
    nodes.forEach(bindFacade);

    const slotted = Array.from(nodes).filter((el) => el.hasAttribute("data-video-slot"));
    if (slotted.length > 0) {
      loadCmsVideos().then((list) => {
        if (!Array.isArray(list)) return;
        slotted.forEach((el) => {
          const idx = Number(el.getAttribute("data-video-slot"));
          const item = list[idx];
          if (!item) return;
          const id = extractYouTubeId(item.youtube_id || item.video_url || "");
          if (id && !el.getAttribute("data-yt-id")) {
            el.setAttribute("data-yt-id", id);
            const img = el.querySelector("img");
            if (img && !el.getAttribute("data-yt-poster")) {
              img.src = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
            }
          }
        });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initVideoFacades);
  } else {
    initVideoFacades();
  }
  window.KEKInitVideoFacades = initVideoFacades;
})();
