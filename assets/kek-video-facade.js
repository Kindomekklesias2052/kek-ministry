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

  function bindFacade(el) {
    if (el.dataset.facadeReady === "1") return;
    el.dataset.facadeReady = "1";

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

    const activate = () => {
      const ytId = getYtId();
      const ytList = getYtList();
      if (ytId || ytList) {
        const src = ytId
          ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0`
          : `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(ytList)}&autoplay=1`;
        el.innerHTML = `<iframe src="${src}" title="${safeTitle}" style="width:100%;height:100%;border:0;display:block;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
        return;
      }
      const fallbackUrl = getChannelUrl();
      if (fallbackUrl && /^https?:\/\//i.test(fallbackUrl)) {
        window.open(fallbackUrl, "_blank", "noopener,noreferrer");
      }
    };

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
