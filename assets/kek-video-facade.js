/**
 * Lightweight Click-to-Load YouTube Video Facade (Zero iframe bytes until clicked)
 * Usage:
 *   <div class="kek-video-facade" data-yt-id="VIDEO_ID" data-yt-title="Title" data-yt-poster="assets/img/..."></div>
 * Or fallback channel link if data-yt-channel is provided.
 */
(function () {
  function initVideoFacades() {
    document.querySelectorAll(".kek-video-facade[data-yt-id], .kek-video-facade[data-yt-playlist]").forEach((el) => {
      if (el.dataset.facadeReady === "1") return;
      el.dataset.facadeReady = "1";

      const ytId = el.getAttribute("data-yt-id") || "";
      const ytList = el.getAttribute("data-yt-playlist") || "";
      const title = el.getAttribute("data-yt-title") || "Play Kingdom Ekklesias Koinonia Broadcast";
      const poster =
        el.getAttribute("data-yt-poster") ||
        (ytId ? `https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg` : "");

      el.innerHTML = `
        ${poster ? `<img src="${poster}" alt="${title.replace(/"/g, "&quot;")}" loading="lazy" decoding="async" width="820" height="461">` : ""}
        <button type="button" class="kek-video-play-btn" aria-label="${title.replace(/"/g, "&quot;")}">▶</button>
        <div class="kek-video-caption">${title}</div>
      `;

      const activate = () => {
        const src = ytId
          ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0`
          : `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(ytList)}&autoplay=1`;
        el.innerHTML = `<iframe src="${src}" title="${title.replace(/"/g, "&quot;")}" style="width:100%;height:100%;border:0;display:block;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      };

      el.addEventListener("click", activate, { once: true });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initVideoFacades);
  } else {
    initVideoFacades();
  }
  window.KEKInitVideoFacades = initVideoFacades;
})();
