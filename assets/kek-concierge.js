/**
 * Kingdom Ekklesias Koinonia (KEK) — Lazy-Loaded RAG AI Spiritual Concierge
 * Grounded strictly in the 10 KEK PDFs (assets/kek-knowledge.json) + synced Public Google Drive folders.
 * Supports: Multilingual Gemini RAG (Path A Apps Script / Path B Cloudflare Worker), offline local BM25 fallback,
 * live EAT/IST/Local timezone converter, 3-question Courts of Heaven docket triage, and hard crisis guardrails.
 */
(function () {
  if (window.__KEK_CONCIERGE_LOADED__) return;
  window.__KEK_CONCIERGE_LOADED__ = true;

  const CRISIS_PATTERNS = [
    /\b(kill myself|suicide|suicidal|end my life|want to die|hurt myself|self[- ]?harm|overdose)\b/i,
    /\b(domestic violence|being abused|beating me|sexual assault|rape|child abuse)\b/i,
    /\b(chest pain|can't breathe|having a stroke|emergency bleeding|unconscious)\b/i
  ];

  const TRIAGE_DOCKETS = {
    personal: "Personal Battles & Destiny Constraints",
    family: "Generational & Family Altars",
    financial: "Financial, Business, & Career Shifting",
    ministry: "Ministry Alignment & Spiritual Authority",
    territorial: "Territorial & Jurisdictional Clearance"
  };

  let knowledgeCache = null;
  let resolvedEndpointUrl = (window.KEK_AI_CONFIG && window.KEK_AI_CONFIG.endpointUrl) || localStorage.getItem("kek_ai_endpoint_url") || "";
  let triageState = null;

  function resolveRootPrefix() {
    const path = window.location.pathname || "/";
    const depth = (path.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean).length) - (path.endsWith(".html") ? 1 : 0);
    return depth > 0 ? "../".repeat(depth) : "";
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function loadPublicEndpointFromFirestore() {
    if (resolvedEndpointUrl) return resolvedEndpointUrl;
    try {
      const prefix = resolveRootPrefix();
      const firebaseConfigUrl = new URL(`${prefix}firebase-config.js`, window.location.href).href;
      const [{ db }, { doc, getDoc }] = await Promise.all([
        import(firebaseConfigUrl),
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
      ]);
      if (!db) return "";
      const snap = await getDoc(doc(db, "knowledge_sources", "public_config"));
      if (snap.exists() && snap.data().ai_endpoint_url) {
        resolvedEndpointUrl = String(snap.data().ai_endpoint_url).trim();
        localStorage.setItem("kek_ai_endpoint_url", resolvedEndpointUrl);
      }
    } catch (_) {}
    return resolvedEndpointUrl;
  }

  async function loadKnowledgeIndex() {
    if (knowledgeCache) return knowledgeCache;
    const prefix = resolveRootPrefix();
    const url = `${prefix}${(window.KEK_AI_CONFIG && window.KEK_AI_CONFIG.knowledgeIndexUrl) || "assets/kek-knowledge.json"}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Unable to load KEK knowledge index.");
    knowledgeCache = await res.json();
    return knowledgeCache;
  }

  // Fast client-side BM25-inspired retrieval over all 124 chunks (zero paid vector DB)
  function retrieveTopPassages(queryText, kb, topK = 4) {
    const chunks = (kb && kb.chunks) || [];
    const terms = String(queryText || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2);
    if (terms.length === 0 || chunks.length === 0) return [];

    const N = chunks.length;
    const df = {};
    terms.forEach((t) => {
      let count = 0;
      for (let i = 0; i < N; i++) {
        const hay = `${chunks[i].docTitle} ${chunks[i].text}`.toLowerCase();
        if (hay.includes(t)) count++;
      }
      df[t] = count;
    });

    const scored = chunks.map((ch) => {
      const titleLow = String(ch.docTitle || "").toLowerCase();
      const textLow = String(ch.text || "").toLowerCase();
      let score = 0;
      for (const t of terms) {
        const idf = Math.log(1 + (N - (df[t] || 0) + 0.5) / ((df[t] || 0) + 0.5));
        if (titleLow.includes(t)) score += idf * 3.0;
        const occurrences = textLow.split(t).length - 1;
        if (occurrences > 0) score += idf * Math.min(occurrences, 4);
      }
      return { chunk: ch, score };
    });

    return scored
      .filter((x) => x.score > 0.2)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map((x) => x.chunk);
  }

  function buildTimezoneSummaryText() {
    const now = new Date();
    const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";
    const fmt = (tz) =>
      new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: true }).format(now);
    const watchInfo = window.KEKTimezones && typeof window.KEKTimezones.getActiveWatchInfo === "function"
      ? window.KEKTimezones.getActiveWatchInfo(now)
      : null;

    const sampleDate = new Date(Date.now() + 72 * 3600 * 1000).toISOString().slice(0, 10);
    const eatSlots = [
      { label: "10:00–11:00 EAT", h: 10, m: 0, eh: 11, em: 0 },
      { label: "11:00–12:00 EAT", h: 11, m: 0, eh: 12, em: 0 },
      { label: "14:00–15:00 EAT", h: 14, m: 0, eh: 15, em: 0 },
      { label: "22:30–23:30 EAT", h: 22, m: 30, eh: 23, em: 30 }
    ];

    const slotLines = eatSlots.map((s) => {
      const sd = new Date(`${sampleDate}T${String(s.h).padStart(2, "0")}:${String(s.m).padStart(2, "0")}:00+03:00`);
      const ed = new Date(`${sampleDate}T${String(s.eh).padStart(2, "0")}:${String(s.em).padStart(2, "0")}:00+03:00`);
      const locStart = new Intl.DateTimeFormat("en-US", { timeZone: localZone, hour: "2-digit", minute: "2-digit", hour12: true }).format(sd);
      const locEnd = new Intl.DateTimeFormat("en-US", { timeZone: localZone, hour: "2-digit", minute: "2-digit", hour12: true }).format(ed);
      const jerStart = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit", hour12: true }).format(sd);
      return `• **${s.label}** → Your Time (${localZone}): **${locStart} – ${locEnd}** | Jerusalem: ${jerStart}`;
    });

    return {
      contextLine: `Now — Jerusalem (IST): ${fmt("Asia/Jerusalem")} | Nairobi (EAT): ${fmt("Africa/Nairobi")} | Visitor (${localZone}): ${fmt(localZone)}${watchInfo ? " | Active Watch: " + watchInfo.watchName : ""}`,
      html: `
        <div style="font-size:0.82rem;line-height:1.55;">
          <div style="font-weight:700;color:#e6be49;margin-bottom:6px;">🌍 Live KEK Altar Timezone Alignment</div>
          <div><strong>Jerusalem (IST):</strong> ${fmt("Asia/Jerusalem")} &bull; <strong>Nairobi (EAT):</strong> ${fmt("Africa/Nairobi")}</div>
          <div><strong>Your Local (${escapeHtml(localZone)}):</strong> ${fmt(localZone)}</div>
          ${watchInfo ? `<div style="margin-top:4px;color:#86efac;"><strong>Active Watch:</strong> ${escapeHtml(watchInfo.watchName)}</div>` : ""}
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.14);">
            <strong>Standard Mon–Fri Courtroom Slots (48+ hrs notice):</strong><br>
            ${slotLines.map((l) => l.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")).join("<br>")}
          </div>
        </div>
      `
    };
  }

  function injectStyles() {
    if (document.getElementById("kek-concierge-styles")) return;
    const style = document.createElement("style");
    style.id = "kek-concierge-styles";
    style.textContent = `
      .kek-concierge-panel {
        position: fixed;
        right: 16px;
        bottom: 84px;
        width: min(390px, calc(100vw - 24px));
        max-height: min(600px, calc(100vh - 110px));
        background: #081326;
        color: #f8fafc;
        border: 1.5px solid #c59b27;
        border-radius: 16px;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.52);
        z-index: 2600;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        font-family: 'Montserrat', -apple-system, sans-serif;
      }
      .kek-concierge-head {
        background: linear-gradient(135deg, #0c1b33 0%, #152b50 100%);
        padding: 12px 14px;
        border-bottom: 1px solid rgba(197, 155, 39, 0.45);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .kek-concierge-title {
        font-family: 'Cinzel', serif;
        font-size: 0.92rem;
        font-weight: 700;
        color: #e6be49;
      }
      .kek-concierge-sub {
        font-size: 0.7rem;
        color: #cbd5e1;
      }
      .kek-concierge-close {
        background: rgba(255, 255, 255, 0.08);
        color: #f8fafc;
        border: 1px solid rgba(255, 255, 255, 0.22);
        border-radius: 8px;
        min-width: 44px;
        min-height: 44px;
        cursor: pointer;
        font-weight: 700;
      }
      .kek-concierge-quick {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 8px 12px;
        background: rgba(255, 255, 255, 0.03);
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .kek-c-chip {
        background: rgba(197, 155, 39, 0.14);
        color: #e6be49;
        border: 1px solid rgba(197, 155, 39, 0.45);
        border-radius: 999px;
        padding: 8px 12px;
        min-height: 40px;
        font-size: 0.75rem;
        font-weight: 700;
        cursor: pointer;
      }
      .kek-c-chip:hover {
        background: #c59b27;
        color: #081326;
      }
      .kek-concierge-feed {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .kek-c-msg {
        max-width: 92%;
        padding: 10px 12px;
        border-radius: 12px;
        font-size: 0.82rem;
        line-height: 1.55;
        word-break: break-word;
      }
      .kek-c-msg.bot {
        align-self: flex-start;
        background: #10213d;
        border: 1px solid rgba(148, 163, 184, 0.22);
        color: #f1f5f9;
      }
      .kek-c-msg.user {
        align-self: flex-end;
        background: linear-gradient(135deg, #d4ab38 0%, #b5891b 100%);
        color: #081326;
        font-weight: 600;
      }
      .kek-c-msg.crisis {
        align-self: stretch;
        max-width: 100%;
        background: rgba(127, 29, 29, 0.92);
        border: 1.5px solid #f87171;
        color: #fef2f2;
      }
      .kek-c-cites {
        margin-top: 8px;
        padding-top: 6px;
        border-top: 1px solid rgba(255, 255, 255, 0.12);
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .kek-c-cite-link {
        display: inline-block;
        background: rgba(255, 255, 255, 0.08);
        color: #e6be49;
        text-decoration: none;
        font-size: 0.7rem;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 6px;
        border: 1px solid rgba(197, 155, 39, 0.35);
      }
      .kek-c-triage-opts {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 8px;
      }
      .kek-c-triage-btn {
        background: rgba(255, 255, 255, 0.07);
        color: #f8fafc;
        border: 1px solid rgba(197, 155, 39, 0.45);
        border-radius: 8px;
        padding: 8px 10px;
        text-align: left;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
      }
      .kek-c-triage-btn:hover {
        background: rgba(197, 155, 39, 0.25);
        color: #e6be49;
      }
      .kek-concierge-form {
        display: flex;
        gap: 6px;
        padding: 10px;
        background: #060e1c;
        border-top: 1px solid rgba(148, 163, 184, 0.2);
      }
      .kek-concierge-input {
        flex: 1;
        background: #0f1d35;
        color: #ffffff;
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 8px;
        padding: 9px 10px;
        font-size: 0.84rem;
      }
      .kek-concierge-send {
        background: #c59b27;
        color: #081326;
        border: none;
        border-radius: 8px;
        padding: 0 14px;
        font-weight: 800;
        font-size: 0.8rem;
        cursor: pointer;
      }
      @media (max-width: 760px) {
        .kek-concierge-panel {
          right: 10px;
          left: 10px;
          bottom: 112px;
          width: auto;
        }
        .kek-c-chip {
          min-height: 44px;
        }
        .kek-concierge-input {
          font-size: 16px;
          min-height: 44px;
        }
        .kek-concierge-send {
          min-height: 44px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function mountPanel() {
    injectStyles();
    const existing = document.getElementById("kek-concierge-panel");
    if (existing) {
      existing.style.display = "flex";
      return existing;
    }

    const panel = document.createElement("aside");
    panel.id = "kek-concierge-panel";
    panel.className = "kek-concierge-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "KEK AI Spiritual Concierge");
    panel.innerHTML = `
      <div class="kek-concierge-head">
        <div>
          <div class="kek-concierge-title">✨ KEK Spiritual Concierge</div>
          <div class="kek-concierge-sub">Grounded in KEK's Resources &amp; Ministry Sources • Multilingual</div>
        </div>
        <button type="button" class="kek-concierge-close" id="kek-c-close" aria-label="Close Concierge">✕</button>
      </div>
      <div class="kek-concierge-quick">
        <button type="button" class="kek-c-chip" id="kek-c-triage-btn">⚖️ 3-Q Docket Triage</button>
        <button type="button" class="kek-c-chip" id="kek-c-tz-btn">🌍 EAT / IST Times</button>
        <button type="button" class="kek-c-chip" id="kek-c-pdf-btn">📚 Resources Overview</button>
      </div>
      <div class="kek-concierge-feed" id="kek-c-feed" aria-live="polite"></div>
      <form class="kek-concierge-form" id="kek-c-form">
        <input type="text" class="kek-concierge-input" id="kek-c-input" placeholder="Ask in English, Swahili, French..." autocomplete="off" required>
        <button type="submit" class="kek-concierge-send" id="kek-c-send">Send</button>
      </form>
    `;

    document.body.appendChild(panel);

    const feed = panel.querySelector("#kek-c-feed");
    const input = panel.querySelector("#kek-c-input");
    const sendBtn = panel.querySelector("#kek-c-send");

    function appendMessage(role, htmlContent) {
      const div = document.createElement("div");
      div.className = `kek-c-msg ${role}`;
      div.innerHTML = htmlContent;
      feed.appendChild(div);
      feed.scrollTop = feed.scrollHeight;
      return div;
    }

    appendMessage(
      "bot",
      `Shalom! I am the <strong>KEK Spiritual Concierge</strong>. Ask me anything from our <strong>Courts of Heaven &amp; Goshen resources</strong> (in English, Swahili, French, or any language), convert session times to your local timezone, or start the <strong>3-Question Docket Triage</strong> above.`
    );

    panel.querySelector("#kek-c-close").addEventListener("click", () => {
      panel.style.display = "none";
    });

    panel.querySelector("#kek-c-tz-btn").addEventListener("click", () => {
      appendMessage("bot", buildTimezoneSummaryText().html);
    });

    panel.querySelector("#kek-c-pdf-btn").addEventListener("click", async () => {
      try {
        const kb = await loadKnowledgeIndex();
        const prefix = resolveRootPrefix();
        const links = kb.documents.map(
          (d) => `<a class="kek-c-cite-link" href="${prefix}${d.url}" target="_blank" rel="noopener noreferrer">📄 ${escapeHtml(d.title)} (${d.pageCount}p • ${d.sizeKb} KB)</a>`
        ).join("");
        appendMessage(
          "bot",
          `<strong>All ${kb.totalDocuments} KEK Foundational PDFs Indexed (${kb.totalChunks} passages):</strong><div class="kek-c-cites">${links}</div>`
        );
      } catch (err) {
        appendMessage("bot", `Could not load PDF catalog: ${escapeHtml(err.message)}`);
      }
    });

    // 3-QUESTION DOCKET TRIAGE FLOW
    function startDocketTriage() {
      triageState = { step: 1, area: "", pattern: "", scope: "" };
      const msg = appendMessage(
        "bot",
        `<strong>⚖️ 3-Question Docket Triage (Step 1 of 3):</strong><br>Which area is currently facing the greatest spiritual resistance?
        <div class="kek-c-triage-opts">
          <button type="button" class="kek-c-triage-btn" data-t1="personal">🧬 Personal battles, chronic delays, health or soul wounds</button>
          <button type="button" class="kek-c-triage-btn" data-t1="family">🏛️ Recurring family, marital, or generational bloodline patterns</button>
          <button type="button" class="kek-c-triage-btn" data-t1="financial">🌾 Finances, business doors, debt discharge, or career stagnation</button>
          <button type="button" class="kek-c-triage-btn" data-t1="ministry">🛡️ Ministry calling, leadership fatigue, or spiritual authority</button>
          <button type="button" class="kek-c-triage-btn" data-t1="territorial">🌍 Land, territory, city altar, or corporate/national assignment</button>
        </div>`
      );
      msg.querySelectorAll("[data-t1]").forEach((btn) => {
        btn.addEventListener("click", () => {
          triageState.area = btn.getAttribute("data-t1");
          triageState.step = 2;
          appendMessage("user", escapeHtml(btn.textContent));
          const m2 = appendMessage(
            "bot",
            `<strong>Step 2 of 3:</strong> How long has this pattern persisted?
            <div class="kek-c-triage-opts">
              <button type="button" class="kek-c-triage-btn" data-t2="recent">Recent season (past few months)</button>
              <button type="button" class="kek-c-triage-btn" data-t2="cyclical">Cyclical / recurring across several years</button>
              <button type="button" class="kek-c-triage-btn" data-t2="generational">Visible across parents or multiple generations</button>
            </div>`
          );
          m2.querySelectorAll("[data-t2]").forEach((b2) => {
            b2.addEventListener("click", () => {
              triageState.pattern = b2.getAttribute("data-t2");
              triageState.step = 3;
              appendMessage("user", escapeHtml(b2.textContent));
              const m3 = appendMessage(
                "bot",
                `<strong>Step 3 of 3:</strong> Who is this session covering?
                <div class="kek-c-triage-opts">
                  <button type="button" class="kek-c-triage-btn" data-t3="individual">Myself (Private Individual Session)</button>
                  <button type="button" class="kek-c-triage-btn" data-t3="household">My Family / Household</button>
                  <button type="button" class="kek-c-triage-btn" data-t3="group">Enterprise, Ministry Team, or Territory</button>
                </div>`
              );
              m3.querySelectorAll("[data-t3]").forEach((b3) => {
                b3.addEventListener("click", () => {
                  triageState.scope = b3.getAttribute("data-t3");
                  appendMessage("user", escapeHtml(b3.textContent));
                  let recommendedKey = triageState.area;
                  if (triageState.pattern === "generational" && triageState.area === "personal") {
                    recommendedKey = "family";
                  }
                  const docketName = TRIAGE_DOCKETS[recommendedKey] || TRIAGE_DOCKETS.personal;
                  const prefix = resolveRootPrefix();
                  const bookHref = `${prefix}book-session/?docket=${encodeURIComponent(docketName)}`;
                  appendMessage(
                    "bot",
                    `<strong>Recommended Courts of Heaven Docket:</strong><br><span style="color:#e6be49;font-weight:800;">${escapeHtml(docketName)}</span><br><br>Sessions run <strong>Monday–Friday</strong> with a <strong>48-hour advance notice</strong>.<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;"><a class="kek-c-cite-link" style="background:#c59b27;color:#081326;padding:7px 12px;" href="${bookHref}">📅 Book This Docket &rarr;</a><a class="kek-c-cite-link" href="${prefix}aaron-and-hur/">🛡️ Need Daily Cover? Aaron &amp; Hur</a></div>`
                  );
                  triageState = null;
                });
              });
            });
          });
        });
      });
    }

    panel.querySelector("#kek-c-triage-btn").addEventListener("click", startDocketTriage);

    async function handleUserQuestion(text) {
      appendMessage("user", escapeHtml(text));

      // 1. Instant Client-Side Crisis & Pastoral Guardrail
      if (CRISIS_PATTERNS.some((rx) => rx.test(text))) {
        appendMessage(
          "crisis",
          `<strong>⚠️ Immediate Care &amp; Crisis Support</strong><br>You are deeply valued, and you do not have to walk through this alone. Please contact live emergency or crisis care right now:<br><br>` +
          `• <strong>Kenya Emergency:</strong> Call <strong>999 / 112</strong> &bull; Kenya Red Cross: <strong>1199</strong> &bull; Befrienders Kenya: <strong>+254 722 178 177</strong><br>` +
          `• <strong>International:</strong> Call your local emergency line (<strong>988</strong> US/Canada, <strong>999 / 111</strong> UK)<br>` +
          `• <strong>KEK Pastoral Care:</strong> <a href="https://wa.me/254727953458" target="_blank" rel="noopener noreferrer" style="color:#fde047;font-weight:700;">WhatsApp +254 727 953 458</a> or <strong>ekmwangi@kingdomekklesiaskoinonia.org</strong>`
        );
        return;
      }

      const thinkingEl = appendMessage("bot", `<em>Searching KEK's resources &amp; synced ministry sources...</em>`);
      sendBtn.disabled = true;

      try {
        const kb = await loadKnowledgeIndex();
        const topPassages = retrieveTopPassages(text, kb, 4);
        const endpoint = await loadPublicEndpointFromFirestore();
        const tzInfo = buildTimezoneSummaryText();
        const prefix = resolveRootPrefix();

        // 2. If $0 Serverless Endpoint (Path A Apps Script or Path B Worker) is configured, run full multilingual Gemini RAG + Drive Sources
        if (endpoint && endpoint.startsWith("https://")) {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              action: "concierge",
              message: text,
              repoPassages: topPassages,
              timezoneContext: tzInfo.contextLine
            })
          });
          if (res.ok) {
            const data = await res.json();
            if (data.ok && data.reply) {
              const citeLinks = (data.citations || [])
                .filter((c) => c && c.title)
                .map((c) => {
                  const href = c.url && c.url.startsWith("http") ? c.url : `${prefix}${c.url || "resources/"}`;
                  const label = c.sourceType === "google_drive"
                    ? `📂 ${c.title}`
                    : `📄 ${c.title}${c.page ? ` (p.${c.page})` : ""}`;
                  return `<a class="kek-c-cite-link" href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
                })
                .join("");

              thinkingEl.className = `kek-c-msg ${data.crisisFlag ? "crisis" : "bot"}`;
              thinkingEl.innerHTML =
                escapeHtml(data.reply).replace(/\n/g, "<br>") +
                (citeLinks ? `<div class="kek-c-cites">${citeLinks}</div>` : "");
              return;
            }
          }
        }

        // 3. Offline / Pre-Key Local Grounded Fallback (works immediately at $0 using local BM25 over the 10 KEK PDFs!)
        if (topPassages.length > 0) {
          const excerpts = topPassages.slice(0, 2).map((p) => {
            const snippet = p.text.length > 260 ? p.text.slice(0, 260) + "…" : p.text;
            return `<div style="margin-bottom:8px;"><strong style="color:#e6be49;">${escapeHtml(p.docTitle)} (Page ${p.page}):</strong><br>${escapeHtml(snippet)}</div>`;
          }).join("");
          const cites = topPassages.slice(0, 3).map(
            (p) => `<a class="kek-c-cite-link" href="${prefix}${p.pdfUrl}" target="_blank" rel="noopener noreferrer">📄 Open ${escapeHtml(p.docTitle)} (p.${p.page})</a>`
          ).join("");
          thinkingEl.innerHTML =
            `<div style="font-size:0.72rem;color:#94a3b8;margin-bottom:6px;">📚 Direct KEK PDF Grounded Excerpts:</div>` +
            excerpts +
            `<div class="kek-c-cites">${cites}</div>`;
        } else {
          thinkingEl.innerHTML =
            `I didn't find a direct passage for that phrasing in our resources yet. Try asking about <strong>Courts of Heaven</strong>, <strong>Bloodline Cleansing</strong>, <strong>Goshen Pillars</strong>, <strong>Debt Discharge</strong>, or <strong>Aaron &amp; Hur Covering</strong> — or use <strong>⚖️ 3-Q Docket Triage</strong> above to book a private session.`;
        }
      } catch (err) {
        thinkingEl.innerHTML = `Could not reach the KEK Knowledge Well right now (${escapeHtml(err.message)}). You can still explore our Resources library or book a session directly.`;
      } finally {
        sendBtn.disabled = false;
        feed.scrollTop = feed.scrollHeight;
      }
    }

    panel.querySelector("#kek-c-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      input.value = "";
      handleUserQuestion(q);
    });

    return panel;
  }

  window.KEKConcierge = {
    open: mountPanel,
    retrieveTopPassages,
    loadKnowledgeIndex
  };

  mountPanel();
})();
