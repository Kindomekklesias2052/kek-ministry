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
    /\b(kujiua|nataka kufa|kujidhuru|se suicider|me tuer|suicidio|quitarme la vida|matarme|suic[ií]dio|me matar)\b/i,
    /\b(domestic violence|being abused|beating me|sexual assault|rape|child abuse|unyanyasaji|violence conjugale|violencia dom[eé]stica)\b/i,
    /\b(chest pain|can't breathe|having a stroke|emergency bleeding|unconscious)\b/i
  ];

  const URGENT_PASTORAL_PATTERNS = [
    /\b(urgent pastoral|pastoral emergency|urgent prayer|crisis prayer|bereavement|loved one died|death in the family|hospitalized|critical condition|severe attack|spiritual emergency|need apostle urgently|speak to apostle|direct pastoral)\b/i,
    /\b(dharura ya kichungaji|ombi la dharura|msiba|hospitalini|urgente pastoral|urgence pastorale|oraci[oó]n urgente|emerg[eê]ncia pastoral|ora[cç][aã]o urgente)\b/i
  ];

  const TIMEZONE_QUERY_PATTERN = /\b(time\s*zone|timezone|what time|session times?|eat slots?|booking hours?|10:00|11:00|14:00|22:30|saa ngapi|masaa ya maombi|heure|fuseau|hora|horario|zona horaria|fuso hor[aá]rio)\b/i;

  const LANG_META = {
    en: {
      name: "English",
      greeting: `Shalom! I am the <strong>KEK Spiritual Concierge</strong>. Ask me anything from our <strong>Courts of Heaven &amp; Goshen resources</strong> (English, Swahili, French, Spanish, or Portuguese), convert EAT session slots to your local timezone, or start the <strong>3-Question Docket Triage</strong> above.`,
      crisisTitle: "⚠️ Immediate Care & Crisis Support",
      crisisBody: "You are deeply valued, and you do not have to walk through this alone. Please contact live emergency care right now and reach our Apostolic Pastoral Desk directly:",
      pastoralTitle: "🕊️ Urgent Pastoral & Apostolic Care Desk",
      pastoralBody: "For urgent pastoral counsel, bereavement, or immediate spiritual crisis, please reach <strong>Apostle Elizaphan Kamau Mwangi's</strong> pastoral office directly right now:",
      tzTitle: "🌍 Live KEK Altar Timezone Alignment",
      slotsHeading: "Standard Mon–Fri Courtroom Slots (48+ hrs notice):",
      bookBtn: "📅 Book Courtrooms of Heaven Session &rarr;"
    },
    sw: {
      name: "Swahili",
      greeting: `Shalom! Mimi ni <strong>Msaidizi wa Kiroho wa KEK</strong>. Uliza chochote kuhusu <strong>Mahakama za Mbinguni na rasilimali za Goshen</strong> (Kiswahili, Kiingereza, Kifaransa, Kihispania, Kireno), badilisha nyakati za EAT kwenda saa za eneo lako, au anza <strong>Triage ya Docket</strong> hapo juu.`,
      crisisTitle: "⚠️ Msaada wa Haraka wa Dharura na Kichungaji",
      crisisBody: "Una thamani kubwa mbele za Mungu, na hauko peke yako. Tafadhali wasiliana na huduma ya dharura mara moja na ofisi yetu ya kichungaji:",
      pastoralTitle: "🕊️ Ofisi ya Dharura ya Kichungaji (KEK)",
      pastoralBody: "Kwa maombi ya dharura, msiba, au ushauri wa haraka wa kichungaji, wasiliana moja kwa moja na ofisi ya <strong>Mtume Elizaphan Kamau Mwangi</strong>:",
      tzTitle: "🌍 Saa za Madhabahu ya KEK (EAT / IST / Eneo Lako)",
      slotsHeading: "Nyakati za Vikao vya Jumatatu–Ijumaa (taarifa ya saa 48+):",
      bookBtn: "📅 Weka Nafasi ya Kikao (1-on-1) &rarr;"
    },
    fr: {
      name: "French",
      greeting: `Shalom ! Je suis le <strong>Concierge Spirituel KEK</strong>. Posez vos questions sur les <strong>Cours du Ciel et les ressources Goshen</strong> (anglais, swahili, français, espagnol, portugais), convertissez les créneaux EAT dans votre fuseau horaire ou lancez le <strong>Triage de Dossier</strong> ci-dessus.`,
      crisisTitle: "⚠️ Soutien d'Urgence et Accompagnement Pastoral",
      crisisBody: "Votre vie est précieuse et vous n'êtes pas seul(e). Veuillez contacter immédiatement les secours locaux ainsi que notre bureau pastoral :",
      pastoralTitle: "🕊️ Bureau Pastoral d'Urgence (KEK)",
      pastoralBody: "Pour une urgence pastorale, un deuil ou un besoin immédiat de prière, contactez directement le bureau de l'<strong>Apôtre Elizaphan Kamau Mwangi</strong> :",
      tzTitle: "🌍 Alignement des Fuseaux Horaires de l'Autel KEK",
      slotsHeading: "Créneaux standards Lun–Ven (préavis 48h+) :",
      bookBtn: "📅 Réserver une Session 1-on-1 &rarr;"
    },
    es: {
      name: "Spanish",
      greeting: `¡Shalom! Soy el <strong>Conserje Espiritual de KEK</strong>. Pregunta sobre las <strong>Cortes del Cielo y recursos de Gosén</strong> (inglés, suajili, francés, español o portugués), convierte los horarios EAT a tu zona horaria o inicia el <strong>Triaje de Casos</strong> arriba.`,
      crisisTitle: "⚠️ Apoyo de Emergencia y Cuidado Pastoral Inmediato",
      crisisBody: "Tu vida es valiosa y no estás solo/a. Contacta de inmediato a los servicios de emergencia locales y a nuestra oficina pastoral:",
      pastoralTitle: "🕊️ Oficina Pastoral de Urgencia (KEK)",
      pastoralBody: "Para una urgencia pastoral, duelo o crisis espiritual inmediata, comunícate directamente con la oficina del <strong>Apóstol Elizaphan Kamau Mwangi</strong>:",
      tzTitle: "🌍 Horarios del Altar KEK en Tu Zona Horaria",
      slotsHeading: "Horarios estándar Lun–Vie (48+ horas de aviso):",
      bookBtn: "📅 Reservar Sesión 1-a-1 &rarr;"
    },
    pt: {
      name: "Portuguese",
      greeting: `Shalom! Sou o <strong>Concierge Espiritual da KEK</strong>. Pergunte sobre os <strong>Tribunais do Céu e recursos de Gósen</strong> (inglês, suaíli, francês, espanhol ou português), converta os horários EAT para seu fuso horário ou inicie a <strong>Triagem de Pauta</strong> acima.`,
      crisisTitle: "⚠️ Apoio de Emergência e Cuidado Pastoral Imediato",
      crisisBody: "Sua vida é preciosa e você não está sozinho(a). Procure atendimento de emergência agora mesmo e fale com nosso escritório pastoral:",
      pastoralTitle: "🕊️ Escritório Pastoral de Urgência (KEK)",
      pastoralBody: "Para emergência pastoral, luto ou crise espiritual imediata, entre em contato diretamente com o escritório do <strong>Apóstolo Elizaphan Kamau Mwangi</strong>:",
      tzTitle: "🌍 Alinhamento de Fuso Horário do Altar KEK",
      slotsHeading: "Horários padrão Seg–Sex (aviso mínimo de 48h):",
      bookBtn: "📅 Agendar Sessão 1-a-1 &rarr;"
    }
  };

  function detectVisitorLanguage(text = "") {
    const s = String(text || "").toLowerCase();
    if (/\b(habari|jambo|asante|tafadhali|maombi|mungu|saa ngapi|nataka|msaada|kichungaji|mahakama|dharura|karibu|bwana|nisaidie|ninahitaji)\b/.test(s)) return "sw";
    if (/\b(bonjour|bonsoir|merci|pri[eè]re|seigneur|dieu|besoin|comment|heure|r[eé]server|urgence|s'il vous pla[iî]t|pouvez-vous|je veux|famille)\b/.test(s)) return "fr";
    if (/\b(hola|gracias|oraci[oó]n|dios|se[nñ]or|ayuda|necesito|c[oó]mo|hora|reservar|urgencia|por favor|familia|tribunal|quiero)\b/.test(s)) return "es";
    if (/\b(ol[aá]|obrigado|obrigada|ora[cç][aã]o|deus|senhor|ajuda|preciso|hor[aá]rio|agendar|emerg[eê]ncia|por favor|fam[ií]lia|quero)\b/.test(s)) return "pt";
    if (!s) {
      const navLang = (navigator.language || "en").slice(0, 2).toLowerCase();
      if (LANG_META[navLang]) return navLang;
    }
    return "en";
  }

  function inferDocketSlugFromText(text = "") {
    const s = String(text || "").toLowerCase();
    if (/\b(bloodline|generational|family|marriage|marital|ancestral|curse|familia|famille|ukoo)\b/.test(s)) return { slug: "generational", label: TRIAGE_DOCKETS.family };
    if (/\b(debt|financial|finance|business|career|money|prosperity|provision|biashara|fedha|finances|finanzas|finan[cç]as)\b/.test(s)) return { slug: "financial", label: TRIAGE_DOCKETS.financial };
    if (/\b(ministry|calling|apostolic|pastor|leadership|mantle|authority|huduma|minist[eè]re|ministerio|minist[eé]rio)\b/.test(s)) return { slug: "ministry", label: TRIAGE_DOCKETS.ministry };
    if (/\b(territorial|land|nation|city|goshen|jurisdiction|taifa|territoire|territorio)\b/.test(s)) return { slug: "territorial", label: TRIAGE_DOCKETS.territorial };
    if (/\b(personal|destiny|delay|health|healing|battle|prayer session|book|docket|maombi|pri[eè]re|oraci[oó]n|ora[cç][aã]o)\b/.test(s)) return { slug: "personal", label: TRIAGE_DOCKETS.personal };
    return null;
  }

  const TRIAGE_DOCKETS = {
    personal: "Personal Battles & Destiny Constraints",
    family: "Generational & Family Altars",
    financial: "Financial, Business, & Career Shifting",
    ministry: "Ministry Alignment & Spiritual Authority",
    territorial: "Territorial & Jurisdictional Clearance"
  };

  const TRIAGE_SLUGS = {
    personal: "personal",
    family: "generational",
    financial: "financial",
    ministry: "ministry",
    territorial: "territorial"
  };

  let knowledgeCache = null;
  let resolvedEndpointUrl = (window.KEK_AI_CONFIG && window.KEK_AI_CONFIG.endpointUrl) || localStorage.getItem("kek_ai_endpoint_url") || "";
  let triageState = null;
  const conversationHistory = [];

  function recordHistory(role, rawText) {
    const clean = String(rawText || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 1000);
    if (!clean) return;
    conversationHistory.push({ role: role === "model" ? "model" : "user", text: clean });
    while (conversationHistory.length > 8) conversationHistory.shift();
  }

  function formatReplyHtml(rawText) {
    let safe = escapeHtml(rawText || "");
    // Override any accidental legacy booking references if an older backend/PDF slips through
    safe = safe
      .replace(/Google Calendar Booking Engine/gi, "KEK Courtrooms of Heaven Booking Desk (https://kingdomekklesiaskoinonia.org/book-session/)")
      .replace(/https?:\/\/kindomekklesias2052\.github\.io\/kek-ministry\/intake\.html/gi, "https://kingdomekklesiaskoinonia.org/aaron-and-hur/")
      .replace(/https?:\/\/kingdomekklesiaskoinonia\.org\/partners\/?/gi, "https://kingdomekklesiaskoinonia.org/aaron-and-hur/");
    // Bold **text**
    safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    // Render Markdown links [Label](https://kingdomekklesiaskoinonia.org/...) cleanly without raw brackets
    safe = safe.replace(
      /\[([^\]]+)\]\((https:\/\/kingdomekklesiaskoinonia\.org[^)\s]*)\)/gi,
      '<a href="$2" style="color:#f0cf65;font-weight:700;text-decoration:underline;">$1</a>'
    );
    // Auto-link any remaining bare KEK URLs & emails cleanly
    safe = safe.replace(
      /(^|[^"'>=])(https:\/\/kingdomekklesiaskoinonia\.org[^\s<)]*)/gi,
      '$1<a href="$2" style="color:#f0cf65;font-weight:700;text-decoration:underline;">$2</a>'
    );
    safe = safe.replace(
      /\b(ekmwangi@kingdomekklesiaskoinonia\.org|kingdom\.ekklesias\.inv@gmail\.com)\b/gi,
      '<a href="mailto:$1" style="color:#f0cf65;font-weight:700;text-decoration:underline;">$1</a>'
    );
    return safe.replace(/\n/g, "<br>");
  }

  function buildContextualInvitations(userText, replyText, recommendedResource, prefix) {
    const combined = `${userText || ""} ${replyText || ""}`.toLowerCase();
    const links = [];
    const seenHref = new Set();
    const addLink = (label, href, isPrimary = false) => {
      if (seenHref.has(href)) return;
      seenHref.add(href);
      const style = isPrimary ? ' style="background:#c59b27;color:#081326;padding:6px 11px;"' : "";
      links.push(`<a class="kek-c-cite-link"${style} href="${href}">${label}</a>`);
    };

    const inferred = inferDocketSlugFromText(combined);
    if (inferred) {
      addLink(`⚖️ Book: ${escapeHtml(inferred.label)} &rarr;`, `${prefix}book-session/?docket=${encodeURIComponent(inferred.slug)}`, true);
    } else if (/\b(book|session|appointment|schedule|prayer|court|docket|maombi|pri[eè]re|oraci[oó]n|ora[cç][aã]o)\b/.test(combined)) {
      addLink("⚖️ Book 1-on-1 Prayer Session &rarr;", `${prefix}book-session/`, true);
    }

    if (/\b(aaron|hur|intercess|covering|daily cover|covenant partner|vanguard|shield)\b/.test(combined)) {
      addLink("🛡️ Explore Aaron &amp; Hur Intercession &rarr;", `${prefix}aaron-and-hur/`);
    }

    if (/\b(newsletter|newsletters|daily update|publication|broadcast|latest teaching|article)\b/.test(combined)) {
      addLink("📰 Read KEK Daily Newsletters &rarr;", `${prefix}newsletters.html`);
    }
    if (/\b(give|giving|offering|love gift|paybill|mpesa|m-pesa|ncba|seed|tithe|co-partner|donate)\b/.test(combined)) {
      addLink("💛 Giving &amp; NCBA Paybill &rarr;", `${prefix}giving/`);
    }
    if (/\b(watch|radio|hebrew|jerusalem|24\/7|tabernacle|altar|moedim|feast)\b/.test(combined)) {
      addLink("🕯️ Enter 24/7 Watch &amp; Radio Hub &rarr;", `${prefix}watches/`);
    }
    if (/\b(testimon|praise|breakthrough|miracle|share what)\b/.test(combined)) {
      addLink("🙌 Read Breakthrough Testimonies &rarr;", `${prefix}testimonies/`);
    }
    if (/\b(goshen|mandate|pillar|who we are|apostle|about kek|koinonia|fellowship)\b/.test(combined)) {
      addLink("📖 About KEK &amp; Goshen Pillars &rarr;", `${prefix}about/`);
    }
    if (/\b(portal|academy|member|citizen id|course|class)\b/.test(combined)) {
      addLink("🎓 Member &amp; Academy Portal &rarr;", `${prefix}portal.html`);
    }

    // Only offer a single recommended public website resource when helpful (never expose Google Drive links to public visitors!)
    const isDriveUrl = recommendedResource && /drive\.google\.com|docs\.google\.com/i.test(String(recommendedResource.url || ""));
    const wantsResource = /\b(pdf|handbook|decree|blueprint|resource|read|download|guide|study|booklet|teach|document)\b/.test(combined);
    if (recommendedResource && recommendedResource.title && !isDriveUrl && recommendedResource.sourceType !== "google_drive" && (wantsResource || links.length < 2)) {
      const resHref = recommendedResource.url && recommendedResource.url.startsWith("http")
        ? recommendedResource.url
        : `${prefix}${recommendedResource.url || "resources/"}`;
      const targetAttr = recommendedResource.url ? ' target="_blank" rel="noopener noreferrer"' : "";
      links.push(`<a class="kek-c-cite-link" href="${resHref}"${targetAttr}>📚 Recommended: ${escapeHtml(recommendedResource.title)}</a>`);
    } else if (links.length === 0) {
      addLink("⚖️ Book 1-on-1 Session &rarr;", `${prefix}book-session/`, true);
      addLink("📚 Explore KEK Resources &rarr;", `${prefix}resources/`);
    }

    return `<div class="kek-c-cites">${links.slice(0, 3).join("")}</div>`;
  }

  function buildFollowUpPrompts(userText, langCode) {
    const s = String(userText || "").toLowerCase();
    let prompts;
    if (langCode === "sw") {
      prompts = ["Saa ngapi za maombi kwa eneo langu?", "Nisaidie kuchagua docket ya maombi", "Eleza kuhusu Aaron & Hur"];
    } else if (langCode === "fr") {
      prompts = ["Convertir les horaires EAT dans mon fuseau", "Aidez-moi à choisir un dossier", "Parlez-moi d'Aaron & Hur"];
    } else if (langCode === "es") {
      prompts = ["Ver horarios EAT en mi zona horaria", "Ayúdame a elegir un caso de oración", "Cuéntame sobre Aarón y Hur"];
    } else if (langCode === "pt") {
      prompts = ["Converter horários EAT para meu fuso", "Ajude-me a escolher uma pauta", "Fale sobre Arão e Hur"];
    } else if (/\b(book|session|docket|slot)\b/.test(s)) {
      prompts = ["Convert EAT slots to my timezone", "How do I prepare for a session?", "Tell me about Aaron & Hur covering"];
    } else if (/\b(aaron|hur|give|giving|paybill)\b/.test(s)) {
      prompts = ["How do I book a 1-on-1 session?", "Show me Giving & NCBA Paybill", "Explore 24/7 Watch Hub"];
    } else {
      prompts = ["Help me choose the right prayer docket", "Convert EAT session times to my timezone", "Recommend a KEK resource for me"];
    }
    return `<div class="kek-c-followups">${prompts
      .map((p) => `<button type="button" class="kek-c-followup-pill" data-followup-q="${escapeHtml(p)}">${escapeHtml(p)}</button>`)
      .join("")}</div>`;
  }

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
    const kb = await res.json();
    kb.chunks = Array.isArray(kb.chunks) ? kb.chunks.slice() : [];
    kb.documents = Array.isArray(kb.documents) ? kb.documents.slice() : [];

    // Also load published KEK Newsletters so KEK AI can read, cite, and answer from them
    try {
      let nlList = [];
      const nlRes = await fetch(`${prefix}data/newsletters.json?t=${Date.now()}`);
      if (nlRes.ok) {
        const nlData = await nlRes.json();
        nlList = Array.isArray(nlData.newsletters) ? nlData.newsletters : [];
      }
      if (!nlList.length) {
        const liveRes = await fetch("https://kek-social-studio.onrender.com/api/newsletters/public");
        if (liveRes.ok) {
          const liveData = await liveRes.json();
          nlList = Array.isArray(liveData.newsletters) ? liveData.newsletters : [];
        }
      }
      nlList.forEach((nl, idx) => {
        if (nl.status && nl.status !== "published") return;
        const slug = nl.slug || `issue-${idx + 1}`;
        const nlUrl = `newsletters.html#${encodeURIComponent(slug)}`;
        const fullText = [
          `KEK Daily Newsletter (${nl.batch_date || ""}): ${nl.title || ""}`,
          nl.subtitle ? `Subtitle: ${nl.subtitle}` : "",
          nl.scripture_anchor ? `Scripture Anchor: ${nl.scripture_anchor}` : "",
          nl.body_markdown || "",
          Array.isArray(nl.key_takeaways) && nl.key_takeaways.length
            ? `Key Takeaways: ${nl.key_takeaways.join("; ")}`
            : "",
          nl.prayer_declaration ? `Prayer Declaration: ${nl.prayer_declaration}` : ""
        ]
          .filter(Boolean)
          .join("\n");
        kb.chunks.push({
          id: `newsletter-${slug}`,
          docTitle: `KEK Newsletter: ${nl.title || "Daily Update"}`,
          pdfUrl: nlUrl,
          page: 1,
          text: fullText.slice(0, 3500)
        });
      });
    } catch (_) {}

    knowledgeCache = kb;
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

  function buildTimezoneSummaryText(langCode = "en") {
    const lang = LANG_META[langCode] || LANG_META.en;
    const prefix = resolveRootPrefix();
    const now = new Date();
    const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Nairobi";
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
      contextLine: `Detected Language: ${lang.name} | Now — Jerusalem (IST): ${fmt("Asia/Jerusalem")} | Nairobi (EAT): ${fmt("Africa/Nairobi")} | Visitor (${localZone}): ${fmt(localZone)}${watchInfo ? " | Active Watch: " + watchInfo.watchName : ""} | Mon-Fri Slots (local): ${slotLines.join(" ; ")}`,
      html: `
        <div style="font-size:0.82rem;line-height:1.55;">
          <div style="font-weight:700;color:#e6be49;margin-bottom:6px;">${lang.tzTitle}</div>
          <div><strong>Jerusalem (IST):</strong> ${fmt("Asia/Jerusalem")} &bull; <strong>Nairobi (EAT):</strong> ${fmt("Africa/Nairobi")}</div>
          <div><strong>Your Local (${escapeHtml(localZone)}):</strong> ${fmt(localZone)}</div>
          ${watchInfo ? `<div style="margin-top:4px;color:#86efac;"><strong>Active Watch:</strong> ${escapeHtml(watchInfo.watchName)}</div>` : ""}
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.14);">
            <strong>${lang.slotsHeading}</strong><br>
            ${slotLines.map((l) => l.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")).join("<br>")}
          </div>
          <div style="margin-top:10px;">
            <a class="kek-c-cite-link" style="background:#c59b27;color:#081326;padding:7px 12px;" href="${prefix}book-session/">${lang.bookBtn}</a>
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
      .kek-c-followups {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }
      .kek-c-followup-pill {
        background: rgba(11, 107, 69, 0.24);
        color: #d1fae5;
        border: 1px solid rgba(134, 239, 172, 0.38);
        border-radius: 999px;
        padding: 5px 10px;
        font-size: 0.72rem;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .kek-c-followup-pill:hover {
        background: #c59b27;
        color: #081326;
        border-color: #e6be49;
      }
      .kek-c-typing {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 0;
      }
      .kek-c-typing span {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #e6be49;
        display: inline-block;
        animation: kekPulseDot 1.2s infinite ease-in-out;
      }
      .kek-c-typing span:nth-child(2) { animation-delay: 0.2s; }
      .kek-c-typing span:nth-child(3) { animation-delay: 0.4s; }
      @keyframes kekPulseDot {
        0%, 80%, 100% { opacity: 0.25; transform: scale(0.8); }
        40% { opacity: 1; transform: scale(1.1); }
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
        <button type="button" class="kek-c-chip" id="kek-c-book-agent-btn" style="background:rgba(197,155,39,0.28);border-color:#e6be49;color:#fef08a;">📅 Book Session</button>
        <button type="button" class="kek-c-chip" id="kek-c-forms-btn" style="background:rgba(11,107,69,0.34);border-color:#86efac;color:#dcfce7;">✍️ Fill Any Form</button>
        <button type="button" class="kek-c-chip" id="kek-c-triage-btn">⚖️ 3-Q Triage</button>
        <button type="button" class="kek-c-chip" id="kek-c-tz-btn">🌍 EAT / IST</button>
        <button type="button" class="kek-c-chip" id="kek-c-pdf-btn">📚 Resources</button>
      </div>
      <div class="kek-concierge-feed" id="kek-c-feed" aria-live="polite"></div>
      <form class="kek-concierge-form" id="kek-c-form">
        <input type="text" class="kek-concierge-input" id="kek-c-input" placeholder="Ask in English, Swahili, French, Spanish, Portuguese..." autocomplete="off" required>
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

    const initialLang = detectVisitorLanguage("");
    const liveWatch = window.KEKTimezones && typeof window.KEKTimezones.getActiveWatchInfo === "function"
      ? window.KEKTimezones.getActiveWatchInfo(new Date())
      : null;
    const watchWelcome = liveWatch
      ? `<div style="font-size:0.74rem;color:#86efac;margin-bottom:6px;">🕯️ Live Altar: ${escapeHtml(liveWatch.watchName)}</div>`
      : "";
    appendMessage(
      "bot",
      watchWelcome +
      (LANG_META[initialLang] || LANG_META.en).greeting +
      buildFollowUpPrompts("welcome", initialLang)
    );

    feed.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-followup-q]");
      if (pill) {
        const q = pill.getAttribute("data-followup-q");
        if (q) handleUserQuestion(q);
      }
    });

    panel.querySelector("#kek-c-close").addEventListener("click", () => {
      panel.style.display = "none";
    });

    panel.querySelector("#kek-c-tz-btn").addEventListener("click", () => {
      appendMessage("bot", buildTimezoneSummaryText(initialLang).html);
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
          `<strong>KEK Indexed Resources (${kb.totalDocuments} documents &bull; ${kb.totalChunks} passages):</strong><div class="kek-c-cites">${links}</div>`
        );
      } catch (err) {
        appendMessage("bot", `Could not load resources catalog: ${escapeHtml(err.message)}`);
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
                  const docketSlug = TRIAGE_SLUGS[recommendedKey] || "personal";
                  const prefix = resolveRootPrefix();
                  const bookHref = `${prefix}book-session/?docket=${encodeURIComponent(docketSlug)}`;
                  const recMsg = appendMessage(
                    "bot",
                    `<strong>Recommended Courts of Heaven Docket:</strong><br><span style="color:#e6be49;font-weight:800;">${escapeHtml(docketName)}</span><br><br>Sessions run <strong>Monday–Friday</strong> with a <strong>48-hour advance notice</strong>.<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;"><button type="button" class="kek-c-cite-link" style="background:#c59b27;color:#081326;padding:7px 12px;cursor:pointer;" data-start-agent-docket="${escapeHtml(docketSlug)}">✨ Check Soonest Dates &amp; Auto-Fill &rarr;</button><a class="kek-c-cite-link" href="${bookHref}">📅 Open Form Directly</a><a class="kek-c-cite-link" href="${prefix}aaron-and-hur/">🛡️ Aaron &amp; Hur</a></div>`
                  );
                  recMsg.querySelector("[data-start-agent-docket]")?.addEventListener("click", () => {
                    startBookingAgent(docketSlug);
                  });
                  triageState = null;
                });
              });
            });
          });
        });
      });
    }

    panel.querySelector("#kek-c-triage-btn").addEventListener("click", startDocketTriage);

    // =========================================================================
    // INTERACTIVE LIVE-SLOT BOOKING AGENT + FORM AUTO-FILL
    // =========================================================================
    let bookingAgent = null;

    const AGENT_DEFAULT_SLOTS = [
      { id: "slot-1000", startH: 10, startM: 0, endH: 11, endM: 0, label: "10:00–11:00 EAT" },
      { id: "slot-1100", startH: 11, startM: 0, endH: 12, endM: 0, label: "11:00–12:00 EAT" },
      { id: "slot-1400", startH: 14, startM: 0, endH: 15, endM: 0, label: "14:00–15:00 EAT" },
      { id: "slot-2230", startH: 22, startM: 30, endH: 23, endM: 30, label: "22:30–23:30 EAT" }
    ];

    async function fetchSoonestAvailableDates(maxDates = 4) {
      const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Nairobi";
      const minNoticeMs = 48 * 3600 * 1000;
      const thresholdMs = Date.now() + minNoticeMs;
      let recurring = AGENT_DEFAULT_SLOTS.map((s) => ({ ...s }));
      const overrides = {};
      const bookedKeys = new Set();

      try {
        const prefix = resolveRootPrefix();
        const fbUrl = new URL(`${prefix}firebase-config.js`, window.location.href).href;
        const [{ db }, fs] = await Promise.all([
          import(fbUrl),
          import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
        ]);
        if (db) {
          const [cfgSnap, ovSnap, slotsSnap] = await Promise.all([
            fs.getDoc(fs.doc(db, "courtroom_availability", "config")).catch(() => null),
            fs.getDocs(fs.collection(db, "courtroom_availability_dates")).catch(() => null),
            fs.getDocs(fs.collection(db, "courtroom_slots")).catch(() => null)
          ]);
          if (cfgSnap && cfgSnap.exists() && Array.isArray(cfgSnap.data().recurring_slots) && cfgSnap.data().recurring_slots.length > 0) {
            recurring = cfgSnap.data().recurring_slots;
          }
          if (ovSnap) ovSnap.forEach((d) => { overrides[d.id] = d.data(); });
          if (slotsSnap) {
            slotsSnap.forEach((d) => {
              const data = d.data();
              if (data && (data.status === "booked" || data.status === "blocked")) {
                if (data.date_str && data.slot_id) bookedKeys.add(`${data.date_str}__${data.slot_id}`);
                if (d.id) bookedKeys.add(d.id);
              }
            });
          }
        }
      } catch (_) {}

      const eatProbe = new Date(thresholdMs + 3 * 3600 * 1000);
      let cursor = eatProbe.toISOString().slice(0, 10);
      const results = [];

      for (let i = 0; i < 21 && results.length < maxDates; i++) {
        const [y, m, d] = cursor.split("-").map(Number);
        const weekday = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
        const ov = overrides[cursor] || null;
        const isWeekend = weekday === 0 || weekday === 6;

        if ((!isWeekend || ov?.allow_weekend) && !ov?.block_whole_day) {
          const blocked = new Set(Array.isArray(ov?.blocked_slot_ids) ? ov.blocked_slot_ids : []);
          const merged = {};
          recurring.forEach((s) => { if (s && s.id) merged[s.id] = s; });
          if (ov && Array.isArray(ov.extra_slots)) {
            ov.extra_slots.forEach((s) => { if (s && s.id) merged[s.id] = s; });
          }
          const openSlots = Object.values(merged)
            .sort((a, b) => (a.startH * 60 + a.startM) - (b.startH * 60 + b.startM))
            .filter((s) => {
              const hh = String(s.startH).padStart(2, "0");
              const mm = String(s.startM).padStart(2, "0");
              const slotDt = new Date(`${cursor}T${hh}:${mm}:00+03:00`);
              if (slotDt.getTime() < thresholdMs) return false;
              if (blocked.has(s.id)) return false;
              if (bookedKeys.has(`${cursor}__${s.id}`) || bookedKeys.has(`${cursor}_${s.id}`)) return false;
              return true;
            })
            .map((s) => {
              const hh = String(s.startH).padStart(2, "0");
              const mm = String(s.startM).padStart(2, "0");
              const slotDt = new Date(`${cursor}T${hh}:${mm}:00+03:00`);
              const localStr = new Intl.DateTimeFormat("en-US", {
                timeZone: localZone,
                hour: "numeric",
                minute: "2-digit",
                hour12: true
              }).format(slotDt);
              return {
                id: s.id,
                eatLabel: s.label || `${hh}:${mm} EAT`,
                localTime: localStr
              };
            });

          if (openSlots.length > 0) {
            const niceDate = new Intl.DateTimeFormat("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              timeZone: "UTC"
            }).format(new Date(`${cursor}T12:00:00Z`));
            results.push({ dateStr: cursor, niceDate, openSlots, localZone });
          }
        }
        const nextDay = new Date(`${cursor}T12:00:00Z`);
        nextDay.setUTCDate(nextDay.getUTCDate() + 1);
        cursor = nextDay.toISOString().slice(0, 10);
      }
      return results;
    }

    function launchAutofillToBookingPage(draft) {
      try {
        sessionStorage.setItem("kek_ai_booking_autofill", JSON.stringify({ ...draft, savedAt: Date.now() }));
      } catch (_) {}
      const onBookingPage = Boolean(document.getElementById("kek-session-booking-form"));
      if (onBookingPage) {
        window.dispatchEvent(new CustomEvent("kek:ai-autofill-booking", { detail: draft }));
        panel.style.display = "none";
        return;
      }
      const prefix = resolveRootPrefix();
      window.location.href = `${prefix}book-session/?autofill=1&docket=${encodeURIComponent(draft.docketSlug || "personal")}`;
    }

    async function promptAgentDateAndSlot() {
      const loadingMsg = appendMessage(
        "bot",
        `<span class="kek-c-typing"><span></span><span></span><span></span></span> <em style="margin-left:6px;font-size:0.78rem;color:#cbd5e1;">Checking live soonest available dates &amp; open EAT slots...</em>`
      );
      const dates = await fetchSoonestAvailableDates(4);
      if (dates.length === 0) {
        loadingMsg.innerHTML = `I couldn't load live slots right now, but you can pick your preferred date directly on the <a href="${resolveRootPrefix()}book-session/" style="color:#f0cf65;font-weight:700;">Booking Page &rarr;</a>.`;
        bookingAgent = null;
        return;
      }
      const localZone = dates[0].localZone;
      const soonest = dates[0];
      const slotButtonsHtml = dates.map((d, idx) => {
        const btns = d.openSlots.map(
          (sl) => `<button type="button" class="kek-c-triage-btn" data-ag-date="${d.dateStr}" data-ag-nice="${escapeHtml(d.niceDate)}" data-ag-slot="${sl.id}" data-ag-eat="${escapeHtml(sl.eatLabel)}" data-ag-local="${escapeHtml(sl.localTime)}">⏰ ${escapeHtml(sl.eatLabel)} <span style="color:#86efac;">(${escapeHtml(sl.localTime)} your time)</span></button>`
        ).join("");
        return `<div style="margin-top:8px;"><div style="font-size:0.74rem;font-weight:800;color:#e6be49;margin-bottom:4px;">${idx === 0 ? "⭐ SOONEST: " : "📅 "}${escapeHtml(d.niceDate)} (${d.dateStr})</div><div class="kek-c-triage-opts" style="margin-top:3px;">${btns}</div></div>`;
      }).join("");

      loadingMsg.innerHTML =
        `<strong>Step 2 of 5 &bull; Choose an Open Slot</strong><br>` +
        `<span style="font-size:0.78rem;color:#cbd5e1;">Soonest opening is <strong>${escapeHtml(soonest.niceDate)}</strong> (${escapeHtml(localZone)} shown). Tap a slot to reserve it for autofill:</span>` +
        slotButtonsHtml;

      loadingMsg.querySelectorAll("[data-ag-slot]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!bookingAgent) return;
          bookingAgent.dateStr = btn.getAttribute("data-ag-date");
          bookingAgent.niceDate = btn.getAttribute("data-ag-nice");
          bookingAgent.slotId = btn.getAttribute("data-ag-slot");
          bookingAgent.eatLabel = btn.getAttribute("data-ag-eat");
          bookingAgent.localTime = btn.getAttribute("data-ag-local");
          bookingAgent.step = "fullname";
          appendMessage("user", `${escapeHtml(bookingAgent.niceDate)} • ${escapeHtml(bookingAgent.eatLabel)}`);
          appendMessage("bot", `<strong>Step 3 of 5 &bull; Your Full Name</strong><br>Wonderful! What is your <strong>full name</strong> for the Courts of Heaven docket? <em>(Type below)</em>`);
          input.placeholder = "Type your full name (e.g. Jane Wanjiku)...";
          input.focus();
        });
      });
      feed.scrollTop = feed.scrollHeight;
    }

    function startBookingAgent(preselectedSlug = "") {
      triageState = null;
      const slugMap = {
        personal: TRIAGE_DOCKETS.personal,
        generational: TRIAGE_DOCKETS.family,
        family: TRIAGE_DOCKETS.family,
        financial: TRIAGE_DOCKETS.financial,
        ministry: TRIAGE_DOCKETS.ministry,
        territorial: TRIAGE_DOCKETS.territorial
      };
      bookingAgent = {
        step: "docket",
        docketSlug: "",
        docket: "",
        dateStr: "",
        niceDate: "",
        slotId: "",
        eatLabel: "",
        localTime: "",
        fullName: "",
        email: "",
        whatsapp: "",
        notes: ""
      };

      if (preselectedSlug && slugMap[preselectedSlug]) {
        bookingAgent.docketSlug = preselectedSlug === "family" ? "generational" : preselectedSlug;
        bookingAgent.docket = slugMap[preselectedSlug];
        bookingAgent.step = "slot";
        appendMessage("bot", `<strong>📅 Guided Booking Assistant</strong><br>Docket selected: <strong style="color:#e6be49;">${escapeHtml(bookingAgent.docket)}</strong>.`);
        promptAgentDateAndSlot();
        return;
      }

      const m1 = appendMessage(
        "bot",
        `<strong>📅 Guided Booking Assistant (Step 1 of 5)</strong><br>I'll check our <strong>live soonest available dates</strong> and auto-fill the booking form for you! First, which <strong>Courts of Heaven Docket</strong> fits your need?
        <div class="kek-c-triage-opts">
          <button type="button" class="kek-c-triage-btn" data-ag-docket="personal">1. Personal Battles &amp; Destiny Constraints</button>
          <button type="button" class="kek-c-triage-btn" data-ag-docket="generational">2. Generational &amp; Family Altars</button>
          <button type="button" class="kek-c-triage-btn" data-ag-docket="financial">3. Financial, Business, &amp; Career Shifting</button>
          <button type="button" class="kek-c-triage-btn" data-ag-docket="ministry">4. Ministry Alignment &amp; Spiritual Authority</button>
          <button type="button" class="kek-c-triage-btn" data-ag-docket="territorial">5. Territorial &amp; Jurisdictional Clearance</button>
        </div>`
      );
      m1.querySelectorAll("[data-ag-docket]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sl = btn.getAttribute("data-ag-docket");
          bookingAgent.docketSlug = sl;
          bookingAgent.docket = slugMap[sl] || TRIAGE_DOCKETS.personal;
          bookingAgent.step = "slot";
          appendMessage("user", escapeHtml(bookingAgent.docket));
          promptAgentDateAndSlot();
        });
      });
    }

    function finishBookingAgentSummary() {
      const d = { ...bookingAgent };
      bookingAgent = null;
      input.placeholder = "Ask in English, Swahili, French, Spanish, Portuguese...";

      const summaryMsg = appendMessage(
        "bot",
        `<div style="border:1px solid rgba(230,190,73,0.65);border-radius:10px;padding:10px;background:rgba(197,155,39,0.1);">` +
        `<div style="font-weight:800;color:#e6be49;margin-bottom:6px;">✅ Ready to Auto-Fill Your Booking!</div>` +
        `<div style="font-size:0.79rem;line-height:1.55;">` +
        `<strong>Docket:</strong> ${escapeHtml(d.docket)}<br>` +
        `<strong>Date &amp; Slot:</strong> ${escapeHtml(d.niceDate)} (${d.dateStr}) &bull; ${escapeHtml(d.eatLabel)} (${escapeHtml(d.localTime)} your time)<br>` +
        `<strong>Name:</strong> ${escapeHtml(d.fullName)}<br>` +
        `<strong>Email:</strong> ${escapeHtml(d.email)}<br>` +
        `<strong>WhatsApp:</strong> ${escapeHtml(d.whatsapp)}` +
        (d.notes ? `<br><strong>Prayer Focus:</strong> ${escapeHtml(d.notes)}` : "") +
        `</div>` +
        `<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;">` +
        `<button type="button" class="kek-c-cite-link" id="kek-ag-autofill-go" style="background:#c59b27;color:#081326;padding:8px 14px;font-size:0.78rem;cursor:pointer;">✨ Auto-Fill &amp; Open Booking Form &rarr;</button>` +
        `<button type="button" class="kek-c-cite-link" id="kek-ag-restart" style="cursor:pointer;">↺ Start Over</button>` +
        `</div></div>`
      );
      summaryMsg.querySelector("#kek-ag-autofill-go")?.addEventListener("click", () => launchAutofillToBookingPage(d));
      summaryMsg.querySelector("#kek-ag-restart")?.addEventListener("click", () => startBookingAgent(""));
    }

    function handleBookingAgentTextReply(text) {
      if (!bookingAgent) return false;
      if (/^(cancel|stop|exit|nevermind|quit)$/i.test(text.trim())) {
        bookingAgent = null;
        input.placeholder = "Ask in English, Swahili, French, Spanish, Portuguese...";
        appendMessage("user", escapeHtml(text));
        appendMessage("bot", "No problem! I've cancelled the guided booking assistant. Ask me anything else anytime.");
        return true;
      }

      if (bookingAgent.step === "fullname") {
        appendMessage("user", escapeHtml(text));
        bookingAgent.fullName = text.trim();
        bookingAgent.step = "email";
        appendMessage("bot", `Nice to meet you, <strong>${escapeHtml(bookingAgent.fullName)}</strong>!<br><br><strong>Step 4 of 5 &bull; Email Address</strong><br>Which <strong>email address</strong> should receive your docket confirmation &amp; calendar invite?`);
        input.placeholder = "Type your email (e.g. name@example.com)...";
        return true;
      }

      if (bookingAgent.step === "email") {
        appendMessage("user", escapeHtml(text));
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim())) {
          appendMessage("bot", `That doesn't look like a valid email address. Please enter your email (e.g. <strong>name@example.com</strong>) or type <em>cancel</em>.`);
          return true;
        }
        bookingAgent.email = text.trim();
        bookingAgent.step = "whatsapp";
        appendMessage("bot", `<strong>Step 5 of 5 &bull; WhatsApp / Phone Number</strong><br>What is your <strong>WhatsApp or phone number</strong> (with country code, e.g. <code>+254 7XX XXX XXX</code>)?`);
        input.placeholder = "Type your WhatsApp number (+254...)...";
        return true;
      }

      if (bookingAgent.step === "whatsapp") {
        appendMessage("user", escapeHtml(text));
        bookingAgent.whatsapp = text.trim();
        bookingAgent.step = "notes";
        const notesMsg = appendMessage(
          "bot",
          `<strong>Final Optional Step &bull; Brief Prayer Focus</strong><br>In 1–2 sentences, what would you like us to stand with you in prayer for? <em>(Or tap Skip below)</em>` +
          `<div style="margin-top:8px;"><button type="button" class="kek-c-followup-pill" id="kek-ag-skip-notes">Skip &amp; Review Booking &rarr;</button></div>`
        );
        notesMsg.querySelector("#kek-ag-skip-notes")?.addEventListener("click", () => {
          if (!bookingAgent || bookingAgent.step !== "notes") return;
          bookingAgent.notes = "";
          finishBookingAgentSummary();
        });
        input.placeholder = "Brief prayer focus (optional)...";
        return true;
      }

      if (bookingAgent.step === "notes") {
        appendMessage("user", escapeHtml(text));
        bookingAgent.notes = /^skip$/i.test(text.trim()) ? "" : text.trim();
        finishBookingAgentSummary();
        return true;
      }

      return false;
    }

    panel.querySelector("#kek-c-book-agent-btn")?.addEventListener("click", () => startBookingAgent(""));

    // =========================================================================
    // UNIVERSAL FORM Q&A ENGINE (ALL EXISTING FORMS + ANY FUTURE <FORM>)
    // =========================================================================
    let universalFormAgent = null;

    const SANCTUARY_FORMS_CATALOG = [
      {
        key: "booking",
        icon: "⚖️",
        title: "Book 1-on-1 Courtrooms of Heaven Session",
        isBookingSpecial: true
      },
      {
        key: "academy-application",
        icon: "🎓",
        title: "Journey of Sonship Academy Class Application",
        pagePath: "portal.html",
        formId: "kek-academy-application-form",
        activateSelector: ".apply-course-btn",
        fields: [
          {
            key: "acad-app-course",
            label: "Selected Journey of Sonship Academy Course",
            type: "select",
            required: true,
            options: [
              { value: "KEK-Q1", label: "KEK-Q1 — Quarter 1 (Weeks 1–13): Personal Judicial Clearance & Foundations" },
              { value: "KEK-Q2", label: "KEK-Q2 — Quarter 2 (Weeks 14–26): Counter-Espionage, Altars & Family Legacy" },
              { value: "KEK-Q3", label: "KEK-Q3 — Quarter 3 (Weeks 27–39): Archangelic Benches, 4 Winds & Cosmic Clocks" },
              { value: "KEK-Q4", label: "KEK-Q4 — Quarter 4 (Weeks 40–52): Ekklesia National Governance, Goshen & Youth Mandates" }
            ]
          },
          { key: "acad-app-name", label: "Full Name (as it should appear on your KEK Certificate)", type: "text", required: true, placeholder: "e.g. Jane Wanjiku Kamau" },
          { key: "acad-app-whatsapp", label: "WhatsApp Number (with country code)", type: "tel", required: false, placeholder: "+254 7XX XXX XXX" },
          { key: "acad-app-location", label: "City & Country", type: "text", required: false, placeholder: "e.g. Nairobi, Kenya" },
          { key: "acad-app-goal", label: "Your Learning & Kingdom Stewardship Goal", type: "textarea", required: true, placeholder: "What you hope to master and apply in this track..." }
        ]
      },
      {
        key: "aaron-hur",
        icon: "🛡️",
        title: "Aaron & Hur Partner Intake Dossier",
        pagePath: "aaron-and-hur/#enroll-dossier",
        formId: "kek-aaron-hur-form",
        formSelector: 'form[action*="mppapvnl"]',
        fields: [
          { key: "fullName", label: "Full Legal Name", type: "text", required: true, placeholder: "e.g. John Kamau" },
          { key: "email", label: "Primary Email Address", type: "email", required: true, placeholder: "you@example.com" },
          { key: "phone", label: "Direct WhatsApp / Phone (with country code)", type: "tel", required: true, placeholder: "+254 7XX XXX XXX" },
          { key: "location", label: "Current City & Country", type: "text", required: true, placeholder: "e.g. Nairobi, Kenya / London, UK" },
          {
            key: "tierSelect",
            label: "Selected Covenant Partnership Tier",
            type: "select",
            required: true,
            options: [
              { value: "Covenant Partner ($200 - $299 / month)", label: "1. Covenant Partner ($200 – $299 / month)" },
              { value: "Kingdom Vanguard ($300 - $449 / month)", label: "2. Kingdom Vanguard ($300 – $449 / month)" },
              { value: "Shield Partner ($450 - $1,000 / month)", label: "3. Shield Partner ($450 – $1,000 / month)" },
              { value: "Voluntary Seed / Custom Covenant Offering", label: "Love Offering / Custom Co-partnership" }
            ]
          },
          {
            key: "subscriptionTerm",
            label: "Subscription Commitment Term",
            type: "select",
            required: true,
            options: [
              { value: "3 Months", label: "3 Months (Quarterly)" },
              { value: "6 Months", label: "6 Months (Semi-Annual)" },
              { value: "12 Months", label: "12 Months (1-Year Covenant)" },
              { value: "18 Months", label: "18 Months" },
              { value: "24 Months", label: "24 Months (2-Year)" },
              { value: "36 Months", label: "36 Months (3-Year)" }
            ]
          },
          {
            key: "attendanceMode",
            label: "Gathering Access Preference",
            type: "select",
            required: true,
            options: [
              { value: "Physical Attendee (Nairobi / Regional Venues)", label: "Physical Attendee (Nairobi / Regional)" },
              { value: "Virtual / Remote Partner (Zoom / Google Meet Live Stream)", label: "Virtual / Remote Partner (Zoom / Google Meet)" }
            ]
          },
          { key: "personalDossier", label: "Personal & Family Bloodline Prayer Focus", type: "textarea", required: true, placeholder: "Household goals, bloodline patterns, health, or marital alignment..." },
          { key: "businessDossier", label: "Enterprise, Financial & Career Focus", type: "textarea", required: false, placeholder: "Business doors, investments, or career breakthroughs..." },
          { key: "urgentPlea", label: "Most Urgent 90-Day Breakthrough Request", type: "textarea", required: false, placeholder: "Specific breakthrough you are trusting God for..." },
          { key: "covenantCommitment", label: "Confirm Altar Covenant Accord Agreement?", type: "checkbox", required: true },
          { key: "confidentialityAck", label: "Confirm Pastoral Confidentiality Policy Agreement?", type: "checkbox", required: true }
        ]
      },
      {
        key: "testimony",
        icon: "🙌",
        title: "Share Your Breakthrough Testimony",
        pagePath: "testimonies/#share-testimony",
        formId: "kek-testimony-form",
        fields: [
          { key: "t-name", label: "Your Name (as you prefer it shown)", type: "text", required: true, placeholder: "e.g. Grace M. / J.K. / Anonymous" },
          {
            key: "t-privacy",
            label: "Public Display Preference",
            type: "select",
            required: true,
            options: [
              { value: "initials", label: "Initials Only (Recommended)" },
              { value: "full_name", label: "Full Name" },
              { value: "anonymous", label: "Anonymous ('A KEK Member')" }
            ]
          },
          { key: "t-location", label: "City / Country", type: "text", required: false, placeholder: "e.g. Nairobi, Kenya" },
          {
            key: "t-category",
            label: "Breakthrough Category",
            type: "select",
            required: true,
            options: [
              { value: "Courts of Heaven Breakthrough", label: "Courts of Heaven Breakthrough" },
              { value: "Bloodline & Family Restoration", label: "Bloodline & Family Restoration" },
              { value: "Healing & Wellness", label: "Healing & Wellness" },
              { value: "Goshen & Financial Provision", label: "Goshen & Financial Provision" },
              { value: "Aaron & Hur Covering", label: "Aaron & Hur Covering" }
            ]
          },
          { key: "t-title", label: "Short Testimony Headline", type: "text", required: true, placeholder: "e.g. Business Delay Broken After Courtroom Docket" },
          { key: "t-ref", label: "Session Docket Reference", type: "text", required: false, placeholder: "e.g. KEK-BK-..." },
          { key: "t-body", label: "Your Breakthrough Testimony Story", type: "textarea", required: true, placeholder: "Share what you faced and how the Lord moved..." },
          { key: "t-email", label: "Private Email (never shown publicly)", type: "email", required: false, placeholder: "Optional for pastoral follow-up" }
        ]
      },
      {
        key: "feedback",
        icon: "📝",
        title: "Post-Session Verification, Feedback & Seed",
        pagePath: "book-session/#feedback",
        formId: "kek-feedback-form",
        activateSelector: '[data-page-tab="pane-feedback"]',
        fields: [
          { key: "fb-ref", label: "Docket Reference (if available)", type: "text", required: false, placeholder: "e.g. KEK-BK-..." },
          { key: "fb-name", label: "Your Full Name", type: "text", required: true, placeholder: "Your Full Name" },
          { key: "fb-email", label: "Your Email Address", type: "email", required: true, placeholder: "you@example.com" },
          {
            key: "fb-carried-out",
            label: "Was Your Scheduled Session Carried Out?",
            type: "select",
            required: true,
            options: [
              { value: "Yes — Session Completed", label: "Yes — Session Completed" },
              { value: "Partially — Follow-Up Session Needed", label: "Partially — Follow-Up Needed" },
              { value: "No — Needs Rescheduling", label: "No — Needs Rescheduling" }
            ]
          },
          {
            key: "fb-rating",
            label: "Spiritual Impact & Clarity Rating",
            type: "select",
            required: true,
            options: [
              { value: "5", label: "5 / 5 — Transformational & Clear" },
              { value: "4", label: "4 / 5 — Very Helpful" },
              { value: "3", label: "3 / 5 — Good" },
              { value: "2", label: "2 / 5 — Needs Follow-Up" },
              { value: "1", label: "1 / 5 — Missed / Reschedule" }
            ]
          },
          { key: "fb-notes", label: "Session Feedback, Testimony, or Reschedule Note", type: "textarea", required: true, placeholder: "Share your feedback or reschedule note..." },
          { key: "fb-giving-note", label: "Love Offering / Seed Note", type: "text", required: false, placeholder: "e.g. Sent Love Gift via NCBA Paybill 880100" }
        ]
      },
      {
        key: "dossier",
        icon: "🪪",
        title: "Update Member Portal Dossier",
        pagePath: "portal.html",
        formId: "dossier-form",
        activateSelector: '[data-tab="dossier"]',
        fields: [
          { key: "prof-name", label: "Full Legal / Ministry Name", type: "text", required: true, placeholder: "Your Full Name" },
          { key: "prof-whatsapp", label: "WhatsApp Number (with country code)", type: "tel", required: false, placeholder: "+254 7XX XXX XXX" },
          { key: "prof-location", label: "City / County / Nation", type: "text", required: false, placeholder: "e.g. Nairobi, Kenya" },
          {
            key: "prof-docket",
            label: "Primary Kingdom Mandate / Docket",
            type: "select",
            required: true,
            options: [
              { value: "Ekklesias Citizen & Watchman", label: "Ekklesias Citizen & Watchman" },
              { value: "Courts of Heaven Intercessor", label: "Courts of Heaven Intercessor" },
              { value: "Goshen Marketplace & Wealth Builder", label: "Goshen Marketplace & Wealth Builder" },
              { value: "Territorial Gatekeeper & Governance", label: "Territorial Gatekeeper & Governance" },
              { value: "Apostolic Teaching & Media", label: "Apostolic Teaching & Media" }
            ]
          }
        ]
      },
      {
        key: "decree",
        icon: "🕯️",
        title: "Publish Watchman Altar Decree",
        pagePath: "watches/",
        formId: "decree-form",
        fields: [
          { key: "decree-input", label: "Prophetic / Legislative Decree Text", type: "textarea", required: true, placeholder: "Write the scripture-anchored decree for the active watch..." }
        ]
      }
    ];

    // Universal dynamic inspector: turns ANY existing or future HTML <form> into an AI autofill schema!
    function buildSchemaFromDomForm(formEl) {
      if (!formEl) return null;
      const known = SANCTUARY_FORMS_CATALOG.find(
        (c) => (c.formId && formEl.id === c.formId) || (c.formSelector && formEl.matches(c.formSelector))
      );
      if (known && !known.isBookingSpecial) {
        return { ...known, liveDomForm: formEl };
      }

      const headingEl =
        formEl.closest("section, .intake-card, .submit-shell, .panel-card, .booking-shell")?.querySelector("h1, h2, h3") ||
        formEl.previousElementSibling;
      const title =
        formEl.getAttribute("data-form-title") ||
        formEl.getAttribute("aria-label") ||
        (headingEl && headingEl.textContent.trim().slice(0, 80)) ||
        formEl.id ||
        "Website Form";

      const seenRadioGroups = new Set();
      const fields = [];

      Array.from(formEl.querySelectorAll("input, select, textarea")).forEach((el, idx) => {
        const tag = el.tagName.toLowerCase();
        const type = (el.type || (tag === "textarea" ? "textarea" : tag === "select" ? "select" : "text")).toLowerCase();
        if (["hidden", "submit", "button", "reset", "image", "file", "password"].includes(type)) return;
        if (el.name === "_gotcha" || el.disabled) return;
        if (el.style && el.style.display === "none") return;

        const key = el.id || el.name || `kek_dyn_field_${idx}`;
        if (!el.id && !el.name) el.id = key;

        if (type === "radio") {
          if (!el.name || seenRadioGroups.has(el.name)) return;
          seenRadioGroups.add(el.name);
          const radios = Array.from(formEl.querySelectorAll(`input[type="radio"][name="${CSS.escape(el.name)}"]`));
          const options = radios.map((r) => {
            const lbl = (r.id && formEl.querySelector(`label[for="${CSS.escape(r.id)}"]`)) || r.closest("label");
            return { value: r.value, label: (lbl ? lbl.textContent.trim() : r.value) || r.value };
          });
          fields.push({ key: el.name, label: el.getAttribute("aria-label") || el.name, type: "select", required: el.required, options });
          return;
        }

        let labelEl = (el.id && formEl.querySelector(`label[for="${CSS.escape(el.id)}"]`)) || el.closest("label");
        let labelText = labelEl ? labelEl.textContent.replace(/\s+/g, " ").replace(/\*$/, "").trim() : "";
        if (!labelText) labelText = el.getAttribute("aria-label") || el.placeholder || el.name || key;
        if (labelText.length > 110) labelText = labelText.slice(0, 107) + "...";

        if (tag === "select") {
          const options = Array.from(el.options)
            .filter((o) => !o.disabled && o.value !== "")
            .map((o) => ({ value: o.value, label: o.textContent.trim() || o.value }));
          fields.push({ key, label: labelText, type: "select", required: el.required, options });
        } else {
          fields.push({
            key,
            label: labelText,
            type,
            required: el.required,
            placeholder: el.placeholder || ""
          });
        }
      });

      if (fields.length === 0) return null;
      return {
        key: formEl.id || "custom-dom-form",
        icon: "✍️",
        title,
        formId: formEl.id || "",
        liveDomForm: formEl,
        fields
      };
    }

    function applyUniversalAutofillAndNavigate(schema, values) {
      const liveForm =
        schema.liveDomForm ||
        (schema.formId && document.getElementById(schema.formId)) ||
        (schema.formSelector && document.querySelector(schema.formSelector));

      if (liveForm && window.KEKFormAutofill && typeof window.KEKFormAutofill.applyToForm === "function") {
        if (schema.activateSelector) {
          document.querySelector(schema.activateSelector)?.click();
        }
        window.KEKFormAutofill.applyToForm(liveForm, values);
        panel.style.display = "none";
        return;
      }

      try {
        sessionStorage.setItem(
          "kek_ai_universal_autofill",
          JSON.stringify({
            formId: schema.formId || "",
            formSelector: schema.formSelector || "",
            activateSelector: schema.activateSelector || "",
            values,
            savedAt: Date.now()
          })
        );
      } catch (_) {}

      const prefix = resolveRootPrefix();
      const target = schema.pagePath || "";
      const [basePath, hashPart] = target.split("#");
      const sep = basePath.includes("?") ? "&" : "?";
      window.location.href = `${prefix}${basePath}${sep}ai_form=1${hashPart ? "#" + hashPart : ""}`;
    }

    function promptCurrentUniversalField() {
      if (!universalFormAgent) return;
      const { schema, index, values } = universalFormAgent;
      if (index >= schema.fields.length) {
        finishUniversalFormSummary();
        return;
      }
      const f = schema.fields[index];
      const stepLabel = `Step ${index + 1} of ${schema.fields.length}`;

      if (f.type === "select" && Array.isArray(f.options) && f.options.length > 0) {
        const optsHtml = f.options
          .map((o) => `<button type="button" class="kek-c-triage-btn" data-uf-opt="${escapeHtml(o.value)}">${escapeHtml(o.label)}</button>`)
          .join("");
        const skipHtml = !f.required
          ? `<div style="margin-top:6px;"><button type="button" class="kek-c-followup-pill" data-uf-skip="1">Skip (Optional) &rarr;</button></div>`
          : "";
        const msg = appendMessage(
          "bot",
          `<strong>${stepLabel} &bull; ${escapeHtml(f.label)}</strong><div class="kek-c-triage-opts">${optsHtml}</div>${skipHtml}`
        );
        msg.querySelectorAll("[data-uf-opt]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (!universalFormAgent) return;
            const val = btn.getAttribute("data-uf-opt");
            values[f.key] = val;
            appendMessage("user", escapeHtml(btn.textContent));
            universalFormAgent.index++;
            promptCurrentUniversalField();
          });
        });
        msg.querySelector("[data-uf-skip]")?.addEventListener("click", () => {
          if (!universalFormAgent) return;
          universalFormAgent.index++;
          promptCurrentUniversalField();
        });
        return;
      }

      if (f.type === "checkbox") {
        const msg = appendMessage(
          "bot",
          `<strong>${stepLabel} &bull; Agreement</strong><br>${escapeHtml(f.label)}` +
          `<div class="kek-c-triage-opts">` +
          `<button type="button" class="kek-c-triage-btn" data-uf-chk="true">✓ Yes — Check This Box for Me</button>` +
          (!f.required ? `<button type="button" class="kek-c-triage-btn" data-uf-chk="false">Leave Unchecked</button>` : "") +
          `</div>`
        );
        msg.querySelectorAll("[data-uf-chk]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (!universalFormAgent) return;
            const checked = btn.getAttribute("data-uf-chk") === "true";
            values[f.key] = checked;
            appendMessage("user", checked ? "✓ Agreed" : "Unchecked");
            universalFormAgent.index++;
            promptCurrentUniversalField();
          });
        });
        return;
      }

      const skipPill = !f.required
        ? `<div style="margin-top:8px;"><button type="button" class="kek-c-followup-pill" data-uf-skip="1">Skip (Optional) &rarr;</button></div>`
        : "";
      const msg = appendMessage(
        "bot",
        `<strong>${stepLabel} &bull; ${escapeHtml(f.label)}${f.required ? " *" : " (Optional)"}</strong><br>` +
        `<span style="font-size:0.78rem;color:#cbd5e1;">Type your answer below${!f.required ? " or tap Skip" : ""}:</span>` +
        skipPill
      );
      msg.querySelector("[data-uf-skip]")?.addEventListener("click", () => {
        if (!universalFormAgent) return;
        universalFormAgent.index++;
        promptCurrentUniversalField();
      });
      input.placeholder = f.placeholder || `Enter ${f.label}...`;
      input.focus();
    }

    function finishUniversalFormSummary() {
      if (!universalFormAgent) return;
      const { schema, values } = universalFormAgent;
      universalFormAgent = null;
      input.placeholder = "Ask in English, Swahili, French, Spanish, Portuguese...";

      const lines = schema.fields
        .filter((f) => values[f.key] !== undefined && values[f.key] !== "")
        .map((f) => {
          const disp = f.type === "checkbox" ? (values[f.key] ? "✓ Agreed" : "No") : String(values[f.key]);
          const shortDisp = disp.length > 90 ? disp.slice(0, 87) + "..." : disp;
          return `<strong>${escapeHtml(f.label)}:</strong> ${escapeHtml(shortDisp)}`;
        })
        .join("<br>");

      const sumMsg = appendMessage(
        "bot",
        `<div style="border:1px solid rgba(134,239,172,0.6);border-radius:10px;padding:10px;background:rgba(11,107,69,0.18);">` +
        `<div style="font-weight:800;color:#86efac;margin-bottom:6px;">✅ Ready to Auto-Fill: ${escapeHtml(schema.title)}</div>` +
        `<div style="font-size:0.78rem;line-height:1.55;">${lines}</div>` +
        `<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;">` +
        `<button type="button" class="kek-c-cite-link" id="kek-uf-apply-btn" style="background:#c59b27;color:#081326;padding:8px 14px;font-size:0.78rem;cursor:pointer;">✨ Auto-Fill Form Now &rarr;</button>` +
        `<button type="button" class="kek-c-cite-link" id="kek-uf-restart-btn" style="cursor:pointer;">↺ Edit / Restart</button>` +
        `</div></div>`
      );
      sumMsg.querySelector("#kek-uf-apply-btn")?.addEventListener("click", () => applyUniversalAutofillAndNavigate(schema, values));
      sumMsg.querySelector("#kek-uf-restart-btn")?.addEventListener("click", () => startUniversalFormAgent(schema));
    }

    function startUniversalFormAgent(schema) {
      if (!schema) return;
      if (schema.isBookingSpecial || schema.formId === "kek-session-booking-form") {
        startBookingAgent("");
        return;
      }
      bookingAgent = null;
      triageState = null;
      universalFormAgent = {
        schema,
        index: 0,
        values: {}
      };
      appendMessage(
        "bot",
        `<strong>${schema.icon || "✍️"} Guided Form Assistant: ${escapeHtml(schema.title)}</strong><br>` +
        `<span style="font-size:0.78rem;color:#cbd5e1;">I'll walk you through ${schema.fields.length} quick field(s) and auto-fill the form for you! (Type <em>cancel</em> anytime to stop.)</span>`
      );
      promptCurrentUniversalField();
    }

    function handleUniversalFormTextReply(text) {
      if (!universalFormAgent) return false;
      const trimmed = text.trim();
      if (/^(cancel|stop|exit|quit)$/i.test(trimmed)) {
        universalFormAgent = null;
        input.placeholder = "Ask in English, Swahili, French, Spanish, Portuguese...";
        appendMessage("user", escapeHtml(trimmed));
        appendMessage("bot", "Cancelled form assistant. Let me know how else I can help!");
        return true;
      }
      const f = universalFormAgent.schema.fields[universalFormAgent.index];
      if (!f) return false;

      appendMessage("user", escapeHtml(trimmed));
      if (!f.required && /^skip$/i.test(trimmed)) {
        universalFormAgent.index++;
        promptCurrentUniversalField();
        return true;
      }
      if (f.type === "email" && trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        appendMessage("bot", `Please enter a valid email address (e.g. <strong>name@example.com</strong>)${!f.required ? " or tap Skip" : ""}.`);
        return true;
      }
      if (f.type === "checkbox") {
        universalFormAgent.values[f.key] = /^(y|yes|true|agree|ok|1)$/i.test(trimmed);
      } else {
        universalFormAgent.values[f.key] = trimmed;
      }
      universalFormAgent.index++;
      promptCurrentUniversalField();
      return true;
    }

    function openFormsHub() {
      bookingAgent = null;
      universalFormAgent = null;

      // Also discover any brand-new / custom <form> on the current page not yet in SANCTUARY_FORMS_CATALOG!
      const extraDomSchemas = [];
      document.querySelectorAll("form").forEach((fEl) => {
        if (fEl.hasAttribute("data-no-ai-assist")) return;
        const id = (fEl.id || "").toLowerCase();
        if (id === "kek-c-form" || id === "auth-form" || id.startsWith("admin-")) return;
        if (fEl.querySelector('input[type="password"]')) return;
        const alreadyKnown = SANCTUARY_FORMS_CATALOG.some(
          (c) => (c.formId && fEl.id === c.formId) || (c.formSelector && fEl.matches(c.formSelector)) || fEl.id === "kek-session-booking-form"
        );
        if (!alreadyKnown) {
          const dyn = buildSchemaFromDomForm(fEl);
          if (dyn) extraDomSchemas.push(dyn);
        }
      });

      const allButtons = [
        ...extraDomSchemas.map(
          (s, i) => `<button type="button" class="kek-c-triage-btn" data-dyn-form-idx="${i}">✨ On This Page: ${escapeHtml(s.title)}</button>`
        ),
        ...SANCTUARY_FORMS_CATALOG.map(
          (c) => `<button type="button" class="kek-c-triage-btn" data-cat-form="${escapeHtml(c.key)}">${c.icon} ${escapeHtml(c.title)}</button>`
        )
      ].join("");

      const hubMsg = appendMessage(
        "bot",
        `<strong>✍️ KEK Guided Form Auto-Fill Hub</strong><br>Choose any form below — I'll ask you simple step-by-step questions and auto-fill the form for you:<div class="kek-c-triage-opts">${allButtons}</div>`
      );
      hubMsg.querySelectorAll("[data-cat-form]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const found = SANCTUARY_FORMS_CATALOG.find((c) => c.key === btn.getAttribute("data-cat-form"));
          if (found) startUniversalFormAgent(found);
        });
      });
      hubMsg.querySelectorAll("[data-dyn-form-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const dyn = extraDomSchemas[Number(btn.getAttribute("data-dyn-form-idx"))];
          if (dyn) startUniversalFormAgent(dyn);
        });
      });
    }

    panel.querySelector("#kek-c-forms-btn")?.addEventListener("click", openFormsHub);

    panel._api = {
      startBookingAgent,
      openFormsHub,
      assistDomForm: (formEl) => {
        const schema = buildSchemaFromDomForm(formEl);
        if (schema) startUniversalFormAgent(schema);
      }
    };

    // =========================================================================
    // INSTANT SITE NAVIGATOR + VERIFIED CONTACTS & GIVING DETAILS AGENT
    // =========================================================================
    const NAV_TARGETS = [
      {
        name: "Courtrooms of Heaven Booking Page",
        path: "book-session/",
        desc: "Schedule a private 1-on-1 prayer session (Mon–Fri, 48h notice) across all 5 legislative dockets.",
        rx: /\b(book(?:ing)?\s*page|session\s*page|book-session|feedback\s*form)\b/i
      },
      {
        name: "Giving — Love Offering, Love Gift & Co-partnership",
        path: "giving/",
        desc: "NCBA M-Pesa Paybill 880100 (Acc 879346), NCBA Bank 9535560015, M-Pesa Global, International Giving & USDT (TRC-20) QR Code.",
        rx: /\b(giving\s*page|offering\s*page|paybill|mpesa|m-pesa|bank\s*account|usdt|crypto|donate|sow\s*a\s*seed|how\s*to\s*give|where\s*to\s*give)\b/i
      },
      {
        name: "Aaron & Hur Intercession",
        path: "aaron-and-hur/",
        desc: "Dedicated Mon–Fri intercessory covering tiers (USD with GBP/EUR converter, 3m–36m terms) & Partner Intake Dossier.",
        rx: /\b(aaron\s*(?:&|and)\s*hur|intercess(?:or|ory)\s*cover|partner\s*intake|covenant\s*partner|shield\s*partner|kingdom\s*vanguard)\b/i
      },
      {
        name: "24/7 Watch Hub, Hebrew Calendar & Altar Radio",
        path: "watches/",
        desc: "Live 24/7 synchronized Altar Radio, 8 Biblical Watches, Google Meet (efz-ntwv-ipt), Hebrew Calendar & Altar Decree Ledger.",
        rx: /\b(watch\s*hub|watches\s*page|24\/7\s*watch|radio\s*hub|altar\s*radio|hebrew\s*calendar|google\s*meet|prayer\s*watch(?:es)?)\b/i
      },
      {
        name: "Resources, Handbooks & Decrees Library",
        path: "resources/",
        desc: "Searchable library of official KEK courtroom handbooks, Goshen blueprints, and legislative decrees.",
        rx: /\b(resources?\s*(?:page|library)?|handbooks?|decrees?\s*library|blueprints?|pdfs?|downloads?)\b/i
      },
      {
        name: "KEK Daily Newsletters",
        path: "newsletters.html",
        desc: "Read the latest Kingdom Ekklesias Koinonia newsletters, prophetic summons, and Goshen Ecosystems updates.",
        rx: /\b(newsletters?|daily\s*updates?|articles?)\b/i
      },
      {
        name: "Verified Breakthrough Testimonies",
        path: "testimonies/",
        desc: "Read verified Courts of Heaven breakthrough reports or share what the Lord has done.",
        rx: /\b(testimon(?:y|ies)|praise\s*reports?|share\s*(?:my|a)\s*testimony)\b/i
      },
      {
        name: "Member & Journey of Sonship Academy Portal",
        path: "portal.html",
        desc: "Sign in to access your KEK Digital Citizen ID, Member Dossier, Journey of Sonship Academy classes, progress reports & certificates.",
        rx: /\b(member\s*portal|academy\s*portal|journey\s*of\s*sonship|sonship\s*academy|citizen\s*id|portal\s*page|sign\s*in|login\s*page|classes|enroll\s*in\s*class)\b/i
      },
      {
        name: "Verify Official KEK Certificate",
        path: "verify/",
        desc: "Search and cryptographically verify any official Journey of Sonship Academy Certificate by Certificate ID (KEK-CERT-...) or KEK Citizen ID.",
        rx: /\b(verify\s*(?:a\s*)?certificate|certificate\s*verification|check\s*certificate|kek-cert|search\s*certificate)\b/i
      },
      {
        name: "About KEK, Mandates & Goshen Pillars",
        path: "about/",
        desc: "Who We Are, Core Governance Mandates, Goshen Pillars, Functional Pillars, Ministry Work Log & Regional Photo Gallery.",
        rx: /\b(about\s*(?:kek|page|us)|goshen\s*pillars?|mandates?|functional\s*pillars?|photo\s*gallery|work\s*log)\b/i
      },
      {
        name: "Privacy & Pastoral Confidentiality",
        path: "privacy.html",
        desc: "KEK's pastoral confidentiality and data protection commitments.",
        rx: /\b(privacy\s*policy|confidentiality)\b/i
      },
      {
        name: "Official KEK Android App (.apk Download)",
        path: "downloads/KEK-Portal.apk",
        desc: "Download the lightweight fullscreen KEK Portal Android app (.apk) directly onto your Android phone.",
        rx: /\b(android\s*app|mobile\s*app|apk|download\s*(?:the\s*)?app|install\s*(?:the\s*)?app|phone\s*app)\b/i
      },
      {
        name: "KEK Home Page",
        path: "",
        desc: "Main sanctuary homepage, live EAT/IST watch status, 3-path funnel, and featured video teachings.",
        rx: /\b(home\s*page|main\s*page|back\s*home|go\s*home)\b/i
      }
    ];

    function tryHandleInstantInfoOrNavigation(text, langCode) {
      const prefix = resolveRootPrefix();
      const s = String(text || "").trim();

      // 1. Instant Verified Contacts Card
      if (/\b(contact|contacts|phone\s*number|whatsapp\s*number|email\s*address|how\s*(?:do\s*i|can\s*i|to)\s*(?:reach|contact)|where\s*are\s*you\s*located|location|address|social\s*media|namba\s*ya\s*simu|mawasiliano)\b/i.test(s)) {
        appendMessage("user", escapeHtml(s));
        appendMessage(
          "bot",
          `<div style="font-weight:800;color:#e6be49;margin-bottom:6px;">📞 Official KEK Contacts &amp; Sanctuary Channels</div>` +
          `<div style="font-size:0.81rem;line-height:1.65;">` +
          `• <strong>WhatsApp / Phone Desk:</strong> <a href="https://wa.me/254727953458" target="_blank" rel="noopener noreferrer" style="color:#f0cf65;font-weight:700;">+254 727 953 458</a><br>` +
          `• <strong>Apostolic &amp; Pastoral Office:</strong> <a href="mailto:ekmwangi@kingdomekklesiaskoinonia.org" style="color:#f0cf65;font-weight:700;">ekmwangi@kingdomekklesiaskoinonia.org</a><br>` +
          `• <strong>Booking &amp; Admin Desk:</strong> <a href="mailto:kingdom.ekklesias.inv@gmail.com" style="color:#f0cf65;font-weight:700;">kingdom.ekklesias.inv@gmail.com</a><br>` +
          `• <strong>Google Meet (All Watches):</strong> <a href="https://meet.google.com/efz-ntwv-ipt" target="_blank" rel="noopener noreferrer" style="color:#86efac;font-weight:700;">meet.google.com/efz-ntwv-ipt ↗</a><br>` +
          `• <strong>Headquarters:</strong> Nairobi, Kenya (East Africa Time, EAT)` +
          `</div>` +
          `<div class="kek-c-cites">` +
          `<a class="kek-c-cite-link" style="background:#16a34a;color:#ffffff;padding:6px 10px;" href="https://wa.me/254727953458" target="_blank" rel="noopener noreferrer">💬 Chat on WhatsApp</a>` +
          `<a class="kek-c-cite-link" href="${prefix}book-session/">⚖️ Book 1-on-1 Session</a>` +
          `<a class="kek-c-cite-link" href="https://youtube.com/@KingdomEkklesiasKoinonia" target="_blank" rel="noopener noreferrer">▶ YouTube</a>` +
          `<a class="kek-c-cite-link" href="https://www.facebook.com/kamaumwangi012" target="_blank" rel="noopener noreferrer">👍 Facebook</a>` +
          `</div>` +
          buildFollowUpPrompts(s, langCode)
        );
        return true;
      }

      // 2. Instant Verified Giving Details Card (Paybill, Bank, M-Pesa Global & USDT TRC-20)
      if (/\b(paybill|account\s*number|mpesa\s*number|m-pesa|bank\s*details|giving\s*details|usdt|crypto\s*address|how\s*(?:do\s*i|can\s*i|to)\s*give|love\s*offering|love\s*gift|kutoa\s*sadaka)\b/i.test(s) && !/\b(open|go\s*to|take\s*me)\b/i.test(s)) {
        appendMessage("user", escapeHtml(s));
        const gMsg = appendMessage(
          "bot",
          `<div style="font-weight:800;color:#e6be49;margin-bottom:6px;">💛 Official KEK Giving &amp; Stewardship Details</div>` +
          `<div style="font-size:0.8rem;line-height:1.65;">` +
          `• <strong>Kenya M-Pesa Paybill (NCBA):</strong> <code>880100</code> &bull; <strong>Acc:</strong> <code>879346</code> (<em>Kingdom Ekklesias Investments</em>)<br>` +
          `• <strong>NCBA Bank Direct Deposit:</strong> <code>9535560015</code><br>` +
          `• <strong>M-Pesa Global (Diaspora):</strong> SendWave / WorldRemit / Remitly / Wise &rarr; <strong>+254 727 953 458</strong><br>` +
          `• <strong>Crypto USDT (TRC-20 / TRON only):</strong> <code style="word-break:break-all;">TC5M8Aaq2bevXFnciLiVG9V1Ve8kQi2CQq</code>` +
          `</div>` +
          `<div class="kek-c-cites">` +
          `<button type="button" class="kek-c-cite-link" data-ai-copy="880100" style="cursor:pointer;">📋 Copy Paybill (880100)</button>` +
          `<button type="button" class="kek-c-cite-link" data-ai-copy="879346" style="cursor:pointer;">📋 Copy Acc (879346)</button>` +
          `<button type="button" class="kek-c-cite-link" data-ai-copy="TC5M8Aaq2bevXFnciLiVG9V1Ve8kQi2CQq" style="cursor:pointer;">💎 Copy USDT (TRC-20)</button>` +
          `<a class="kek-c-cite-link" style="background:#c59b27;color:#081326;padding:6px 11px;" href="${prefix}giving/">💛 Open Giving Page &amp; QR Code &rarr;</a>` +
          `</div>` +
          buildFollowUpPrompts(s, langCode)
        );
        gMsg.querySelectorAll("[data-ai-copy]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const val = btn.getAttribute("data-ai-copy");
            const orig = btn.textContent;
            try { await navigator.clipboard.writeText(val); btn.textContent = "✓ Copied!"; setTimeout(() => { btn.textContent = orig; }, 2000); } catch (_) {}
          });
        });
        return true;
      }

      // 3. Direct Page Navigator ("open ...", "take me to ...", "go to ...", "where is ...", "find ...")
      const isNavIntent = /\b(open|take\s*me\s*to|go\s*to|navigate\s*to|show\s*me|where\s*(?:is|are|can\s*i\s*find)|find\s*(?:the)?|direct\s*me\s*to|link\s*to|fungua|nipeleke)\b/i.test(s);
      if (isNavIntent) {
        const matched = NAV_TARGETS.find((t) => t.rx.test(s));
        if (matched) {
          const targetHref = `${prefix}${matched.path}`;
          const shouldAutoOpen = /^\s*(open|take\s*me\s*to|go\s*to|navigate\s*to|fungua|nipeleke)\b/i.test(s);
          appendMessage("user", escapeHtml(s));
          const navMsg = appendMessage(
            "bot",
            `<div style="font-weight:800;color:#e6be49;margin-bottom:4px;">🧭 ${escapeHtml(matched.name)}</div>` +
            `<div style="font-size:0.81rem;line-height:1.55;margin-bottom:8px;">${escapeHtml(matched.desc)}</div>` +
            (shouldAutoOpen ? `<div style="font-size:0.75rem;color:#86efac;margin-bottom:6px;" id="kek-nav-countdown">Opening page for you now...</div>` : "") +
            `<div class="kek-c-cites">` +
            `<a class="kek-c-cite-link" style="background:#c59b27;color:#081326;padding:7px 12px;" href="${targetHref}">🚀 Open ${escapeHtml(matched.name)} &rarr;</a>` +
            (shouldAutoOpen ? `<button type="button" class="kek-c-cite-link" id="kek-nav-cancel" style="cursor:pointer;">✕ Stay Here</button>` : "") +
            `</div>`
          );
          if (shouldAutoOpen) {
            const navTimer = setTimeout(() => { window.location.href = targetHref; }, 1100);
            navMsg.querySelector("#kek-nav-cancel")?.addEventListener("click", () => {
              clearTimeout(navTimer);
              const cd = navMsg.querySelector("#kek-nav-countdown");
              if (cd) cd.textContent = "Stayed on this page — tap the button above whenever you're ready.";
            });
          }
          return true;
        }
      }

      return false;
    }

    async function handleUserQuestion(text) {
      if (handleBookingAgentTextReply(text)) return;
      if (handleUniversalFormTextReply(text)) return;

      // Auto-launch Universal Form Auto-Fill Assistant when visitor asks to fill a specific form or any form
      if (/\b(fill|auto[- ]?fill|complete|help\s*me\s*fill|assist\s*with)\b.*\b(form|dossier|testimony|feedback|aaron|partner|decree)\b|\b(enroll\s*in\s*aaron|submit\s*(?:a\s*)?testimony|submit\s*feedback)\b/i.test(text)) {
        appendMessage("user", escapeHtml(text));
        const low = text.toLowerCase();
        if (/\b(aaron|hur|partner|intake)\b/.test(low)) {
          startUniversalFormAgent(SANCTUARY_FORMS_CATALOG.find((c) => c.key === "aaron-hur"));
        } else if (/\b(testimon|praise)\b/.test(low)) {
          startUniversalFormAgent(SANCTUARY_FORMS_CATALOG.find((c) => c.key === "testimony"));
        } else if (/\b(feedback|seed\s*note|post[- ]?session)\b/.test(low)) {
          startUniversalFormAgent(SANCTUARY_FORMS_CATALOG.find((c) => c.key === "feedback"));
        } else if (/\b(member|profile|portal\s*dossier)\b/.test(low)) {
          startUniversalFormAgent(SANCTUARY_FORMS_CATALOG.find((c) => c.key === "dossier"));
        } else if (/\b(decree)\b/.test(low)) {
          startUniversalFormAgent(SANCTUARY_FORMS_CATALOG.find((c) => c.key === "decree"));
        } else if (/\b(book|session|appointment)\b/.test(low)) {
          startBookingAgent("");
        } else {
          openFormsHub();
        }
        return;
      }

      // Auto-launch 3-Question Docket Triage when visitor asks for help choosing a prayer docket
      if (/\b(choose|pick|select|which|find)\b.*\b(docket|prayer docket)\b|\bdocket triage\b|\b(kuchagua docket|choisir un dossier|elegir un caso|escolher uma pauta)\b/i.test(text)) {
        appendMessage("user", escapeHtml(text));
        startDocketTriage();
        return;
      }

      // Auto-launch Guided Booking Agent if visitor asks for soonest available dates or guided booking/autofill
      if (/\b(soonest|earliest|next available|available dates?|available slots?|open slots?|book for me|help me book|auto[- ]?fill|schedule a session|book a session)\b/i.test(text)) {
        appendMessage("user", escapeHtml(text));
        const inferred = inferDocketSlugFromText(text);
        startBookingAgent(inferred ? inferred.slug : "");
        return;
      }

      // Instant Verified Contacts, Giving Details, or Direct Site Page Opener
      if (tryHandleInstantInfoOrNavigation(text, detectVisitorLanguage(text))) return;

      appendMessage("user", escapeHtml(text));
      const langCode = detectVisitorLanguage(text);
      const lang = LANG_META[langCode] || LANG_META.en;
      const prefix = resolveRootPrefix();

      // 1. Instant Client-Side Life-Safety Crisis Guardrail (EN/SW/FR/ES/PT)
      if (CRISIS_PATTERNS.some((rx) => rx.test(text))) {
        appendMessage(
          "crisis",
          `<strong>${lang.crisisTitle}</strong><br>${lang.crisisBody}<br><br>` +
          `• <strong>Kenya Emergency:</strong> Call <strong>999 / 112</strong> &bull; Kenya Red Cross: <strong>1199</strong> &bull; Befrienders Kenya: <strong>+254 722 178 177</strong><br>` +
          `• <strong>International:</strong> Call your local emergency line (<strong>988</strong> US/Canada, <strong>999 / 111</strong> UK)<br>` +
          `• <strong>KEK Pastoral Care:</strong> <a href="mailto:ekmwangi@kingdomekklesiaskoinonia.org?subject=Urgent%20Pastoral%20Care%20Request" style="color:#fde047;font-weight:700;">ekmwangi@kingdomekklesiaskoinonia.org</a> &bull; <a href="https://wa.me/254727953458" target="_blank" rel="noopener noreferrer" style="color:#fde047;font-weight:700;">WhatsApp +254 727 953 458</a>`
        );
        return;
      }

      // 1b. Urgent Pastoral / Bereavement / Spiritual Crisis Escalation -> ekmwangi@kingdomekklesiaskoinonia.org
      if (URGENT_PASTORAL_PATTERNS.some((rx) => rx.test(text))) {
        appendMessage(
          "crisis",
          `<strong>${lang.pastoralTitle}</strong><br>${lang.pastoralBody}<br><br>` +
          `• <strong>Direct Email:</strong> <a href="mailto:ekmwangi@kingdomekklesiaskoinonia.org?subject=Urgent%20Pastoral%20Support%20Request" style="color:#fde047;font-weight:700;">ekmwangi@kingdomekklesiaskoinonia.org</a><br>` +
          `• <strong>WhatsApp / SMS Desk:</strong> <a href="https://wa.me/254727953458" target="_blank" rel="noopener noreferrer" style="color:#fde047;font-weight:700;">+254 727 953 458</a><br>` +
          `• <a href="${prefix}book-session/" style="color:#fde047;font-weight:700;">Book a 1-on-1 Courtrooms of Heaven Session &rarr;</a>`
        );
        return;
      }

      // 1c. Instant EAT Booking Slot Conversion into Visitor's Local Timezone
      if (TIMEZONE_QUERY_PATTERN.test(text)) {
        appendMessage("bot", buildTimezoneSummaryText(langCode).html);
        return;
      }

      const thinkingEl = appendMessage(
        "bot",
        `<span class="kek-c-typing" aria-label="Thinking"><span></span><span></span><span></span></span> <em style="margin-left:6px;font-size:0.78rem;color:#cbd5e1;">Reflecting on KEK's ministry wisdom...</em>`
      );
      sendBtn.disabled = true;
      recordHistory("user", text);

      try {
        let kb = { chunks: [], documents: [] };
        try { kb = await loadKnowledgeIndex(); } catch (_) {}
        const topPassages = retrieveTopPassages(text, kb, 4);
        const endpoint = await loadPublicEndpointFromFirestore();
        const tzInfo = buildTimezoneSummaryText(langCode);
        const fallbackResource = topPassages[0]
          ? { title: topPassages[0].docTitle, sourceType: "repo_pdf", url: topPassages[0].pdfUrl }
          : null;

        // 2. If $0 Serverless Endpoint (Path A Apps Script or Path B Worker) is configured, run full multilingual conversational Gemini RAG
        if (endpoint && endpoint.startsWith("https://")) {
          try {
            const res = await fetch(endpoint, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                action: "concierge",
                message: text,
                detectedLanguage: lang.name,
                history: conversationHistory.slice(0, -1).slice(-6),
                repoPassages: topPassages,
                timezoneContext: tzInfo.contextLine
              })
            });
            if (res.ok) {
              const data = await res.json();
              if (data.ok && data.reply) {
                recordHistory("model", data.reply);
                const recRes = data.recommendedResource || fallbackResource;
                const inviteHtml = data.crisisFlag
                  ? ""
                  : buildContextualInvitations(text, data.reply, recRes, prefix) + buildFollowUpPrompts(text, langCode);

                thinkingEl.className = `kek-c-msg ${data.crisisFlag ? "crisis" : "bot"}`;
                thinkingEl.innerHTML = formatReplyHtml(data.reply) + inviteHtml;
                return;
              }
            }
          } catch (_) {}
        }

        // 3. Offline / Fallback Warm Guided Response (never dumps raw PDF citation lists!)
        if (topPassages.length > 0) {
          const cleanSnippet = topPassages[0].text
            .replace(/Google Calendar Booking Engine/gi, "KEK Courtrooms of Heaven Booking Desk")
            .replace(/https?:\/\/kindomekklesias2052\.github\.io\/kek-ministry\/intake\.html/gi, "kingdomekklesiaskoinonia.org/aaron-and-hur/");
          const excerpt = cleanSnippet.length > 280 ? cleanSnippet.slice(0, 280) + "…" : cleanSnippet;
          const offlineReply =
            `Shalom! Here is an insight from our ministry resources on this:\n\n` +
            `"${excerpt}"\n\n` +
            `Would you like to explore this deeper in a private 1-on-1 Courtrooms of Heaven session or browse our Resources library?`;
          recordHistory("model", offlineReply);
          thinkingEl.innerHTML =
            formatReplyHtml(offlineReply) +
            buildContextualInvitations(text, offlineReply, fallbackResource, prefix) +
            buildFollowUpPrompts(text, langCode);
        } else {
          const openReply =
            `Shalom! I'd love to help you navigate Kingdom Ekklesias Koinonia. You can book a private 1-on-1 Courtrooms of Heaven prayer session, join our 24/7 Watch Hub, explore Aaron & Hur Intercession, or browse our Resources library.\n\nWhat area of your life, family, or calling can we stand with you on today?`;
          recordHistory("model", openReply);
          thinkingEl.innerHTML =
            formatReplyHtml(openReply) +
            buildContextualInvitations(text, openReply, null, prefix) +
            buildFollowUpPrompts(text, langCode);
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
    loadKnowledgeIndex,
    startBookingAgent: (slug = "") => {
      const p = mountPanel();
      p._api?.startBookingAgent(slug);
    },
    openFormsHub: () => {
      const p = mountPanel();
      p._api?.openFormsHub();
    },
    assistDomForm: (formEl) => {
      const p = mountPanel();
      p._api?.assistDomForm(formEl);
    }
  };

  mountPanel();
})();
