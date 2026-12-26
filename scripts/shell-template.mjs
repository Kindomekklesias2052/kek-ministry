/**
 * Shared static HTML template for Kingdom Ekklesias Koinonia (KEK) public shell.
 * Used by scripts/prerender-shell.mjs so non-JS crawlers (Googlebot, Bingbot,
 * GPTBot, ClaudeBot, PerplexityBot) see all primary navigation and footer links
 * in raw HTML while assets/kek-shell.js hydrates live EAT/IST clocks & menus.
 */

export const NAV_ITEMS = [
  { key: "home", label: "Home", href: "" },
  { key: "about", label: "About", href: "about/" },
  { key: "watches", label: "Watches", href: "watches/" },
  { key: "resources", label: "Resources", href: "resources/" },
  { key: "newsletters", label: "Newsletters", href: "newsletters.html" },
  { key: "aaron-and-hur", label: "Aaron &amp; Hur Intercession", href: "aaron-and-hur/" },
  { key: "giving", label: "Giving", href: "giving/" },
  { key: "testimonies", label: "Testimonies", href: "testimonies/" },
  { key: "portal", label: "Portal", href: "portal.html" }
];

export function renderHeaderHtml(root = "./", activeRoute = "home") {
  const r = String(activeRoute || "home").toLowerCase();
  const navLinks = NAV_ITEMS.map(
    (item) =>
      `        <a href="${root}${item.href}" class="kek-nav-link${r === item.key ? " is-active" : ""}">${item.label}</a>`
  ).join("\n");

  return [
    `<header class="kek-navbar">`,
    `  <div class="kek-navbar-inner">`,
    `    <a href="${root}" class="kek-nav-brand">`,
    `      <img src="${root}assets/img/kek-emblem.webp" onerror="this.onerror=null;this.src='${root}kek-emblem.png';" alt="Kingdom Ekklesias Koinonia Emblem" width="38" height="38">`,
    `      <span>KEK</span>`,
    `    </a>`,
    ``,
    `    <a href="${root}watches/" class="kek-watch-pill" id="kek-top-watch-pill" title="Live Nairobi EAT &amp; Jerusalem IST Altar Watch">`,
    `      <span class="kek-watch-dot" aria-hidden="true"></span>`,
    `      <span id="kek-top-watch-text">Live EAT / IST Watch</span>`,
    `    </a>`,
    ``,
    `    <div class="kek-nav-mobile-actions">`,
    `      <a href="${root}newsletters.html" class="kek-nav-mobile-cta kek-nav-mobile-cta-alt${r === "newsletters" ? " is-active" : ""}">📰 <span class="kek-mobile-cta-label">News</span></a>`,
    `      <a href="${root}book-session/" class="kek-nav-mobile-cta${r === "book-session" ? " is-active" : ""}">⚖️ <span class="kek-mobile-cta-label">Book</span></a>`,
    `      <button type="button" class="kek-menu-toggle" id="kek-mobile-menu-btn" aria-expanded="false" aria-controls="kek-main-nav" aria-label="Open Navigation Menu">`,
    `        <span class="kek-hamburger" aria-hidden="true"><span></span><span></span><span></span></span>`,
    `      </button>`,
    `    </div>`,
    ``,
    `    <nav class="kek-nav-links" id="kek-main-nav" aria-label="Primary Navigation">`,
    navLinks,
    `        <a href="${root}book-session/" class="kek-nav-cta${r === "book-session" ? " is-active" : ""}">⚖️ Book Session</a>`,
    `    </nav>`,
    `  </div>`,
    `</header>`
  ].join("\n");
}

export function renderFooterHtml(root = "./") {
  return [
    `<footer class="kek-footer">`,
    `  <div class="kek-footer-grid">`,
    `    <div>`,
    `      <h4>Kingdom Ekklesias Koinonia (KEK)</h4>`,
    `      <p style="font-size:0.88rem;line-height:1.65;margin:0 0 10px;">`,
    `        An Apostolic-Prophetic Governance Assembly led by <strong>Apostle Elizaphan Kamau Mwangi</strong> (Nairobi, Kenya). Manifesting the Sons of God &bull; Seated in Heavenly Places, Building on Earth.`,
    `      </p>`,
    `      <p style="font-size:0.84rem;margin:0;">`,
    `        WhatsApp Desk: <a href="https://wa.me/254727953458" target="_blank" rel="noopener noreferrer" style="display:inline;min-height:auto;color:#e6be49;">+254 727 953 458</a><br>`,
    `        Email: <a href="mailto:ekmwangi@kingdomekklesiaskoinonia.org" style="display:inline;min-height:auto;color:#e6be49;">ekmwangi@kingdomekklesiaskoinonia.org</a>`,
    `      </p>`,
    `    </div>`,
    `    <div>`,
    `      <h4>Sanctuary Routes</h4>`,
    `      <ul>`,
    `        <li><a href="${root}about/">Who We Are, Mandates &amp; Goshen Pillars</a></li>`,
    `        <li><a href="${root}book-session/">Courtrooms of Heaven Sessions (1-on-1 Prayer)</a></li>`,
    `        <li><a href="${root}watches/">24/7 Tabernacle of David Watch &amp; Radio</a></li>`,
    `        <li><a href="${root}resources/">Resources, Handbooks &amp; Decrees</a></li>`,
    `        <li><a href="${root}newsletters.html">Daily KEK Newsletters &amp; Publications</a></li>`,
    `        <li><a href="${root}aaron-and-hur/">Aaron &amp; Hur Intercession</a></li>`,
    `        <li><a href="${root}giving/">Love Offering, Love Gift &amp; Co-partnership</a></li>`,
    `        <li><a href="${root}testimonies/">Verified Breakthrough Testimonies</a></li>`,
    `      </ul>`,
    `    </div>`,
    `    <div>`,
    `      <h4>Community &amp; Portals</h4>`,
    `      <ul>`,
    `        <li><a href="${root}portal.html">Member &amp; Journey of Sonship Academy Portal</a></li>`,
    `        <li><a href="${root}verify/">🔐 Verify Official KEK Certificate</a></li>`,
    `        <li><a href="${root}downloads/KEK-Portal.apk" download="KEK-Portal.apk">📲 Download KEK Android App (.apk)</a></li>`,
    `        <li><a href="https://youtube.com/@KingdomEkklesiasKoinonia" target="_blank" rel="noopener noreferrer">YouTube (@KingdomEkklesiasKoinonia) ↗</a></li>`,
    `        <li><a href="https://www.facebook.com/kamaumwangi012" target="_blank" rel="noopener noreferrer">Facebook (@kamaumwangi012) ↗</a></li>`,
    `        <li><a href="https://chat.whatsapp.com/KicB3kPctrrHHZpieyfPfA" target="_blank" rel="noopener noreferrer">KEK WhatsApp Community ↗</a></li>`,
    `        <li><a href="https://t.me/+_ehoRz2YkgA3M2Nk" target="_blank" rel="noopener noreferrer">Telegram Ekklesia Channel ↗</a></li>`,
    `        <li><a href="${root}privacy.html">Privacy &amp; Pastoral Confidentiality</a></li>`,
    `        <li><button type="button" data-kek-share="" style="background:none;border:none;color:#e6be49;font-family:inherit;font-size:0.9rem;font-weight:700;cursor:pointer;padding:0;min-height:44px;display:inline-flex;align-items:center;">🔗 Share KEK Portal Links</button></li>`,
    `      </ul>`,
    `    </div>`,
    `  </div>`,
    `  <div class="kek-footer-bottom">`,
    `    <span>&copy; 2026 Kingdom Ekklesias Koinonia (KEK). All Rights Reserved.</span>`,
    `    <span style="display:inline-flex;align-items:center;flex-wrap:wrap;gap:14px;">`,
    `      <span>Nairobi (EAT) &bull; Jerusalem (IST) &bull; Global Ekklesia Circuit</span>`,
    `      <a href="${root}admin/" rel="nofollow" class="kek-footer-staff-link">Staff Desk</a>`,
    `    </span>`,
    `  </div>`,
    `</footer>`
  ].join("\n");
}
