/**
 * Kingdom Ekklesias Koinonia (KEK) — Optional Path B ($0 Cloudflare Workers Free + Resend Free)
 * Implements the exact same JSON action contract as backend/kek-ai-apps-script.gs
 * so switching from Path A -> Path B is a 1-line endpoint URL update in admin.html.
 */

const KEK_SITE_BASE = "https://kingdomekklesiaskoinonia.org";
const CRISIS_PATTERNS = [
  /\b(kill myself|suicide|suicidal|end my life|want to die|hurt myself|self[- ]?harm|overdose)\b/i,
  /\b(domestic violence|being abused|beating me|sexual assault|rape|child abuse)\b/i,
  /\b(chest pain|can't breathe|having a stroke|emergency bleeding|unconscious)\b/i
];

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = String(env.ALLOWED_ORIGINS || KEK_SITE_BASE)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const allowOrigin = allowed.includes(origin) ? origin : allowed[0] || KEK_SITE_BASE;
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Content-Type": "application/json; charset=utf-8"
  };
}

function jsonOut(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers });
}

async function verifyFirebaseAdmin(idToken, env) {
  if (!idToken || idToken.length < 40) {
    return { ok: false, error: "Missing Firebase Admin token." };
  }
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_WEB_API_KEY)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken })
  });
  if (!res.ok) return { ok: false, error: "Invalid or expired Firebase session." };
  const data = await res.json();
  const user = data?.users?.[0];
  const email = String(user?.email || "").toLowerCase();
  const admins = String(env.ADMIN_EMAILS || "k.mwangi012@gmail.com")
    .split(",")
    .map((s) => s.trim().toLowerCase());
  if (!email || !admins.includes(email)) {
    return { ok: false, error: "Unauthorized: Admin privileges required." };
  }
  return { ok: true, email, uid: user.localId || "" };
}

async function callGemini(env, systemPrompt, userPrompt, opts = {}) {
  if (!env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY secret not set on Worker.");
  const model = opts.model || "gemini-3.5-flash-lite";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
  const generationConfig = {
    temperature: typeof opts.temperature === "number" ? opts.temperature : 0.35,
    maxOutputTokens: opts.maxOutputTokens || 900
  };
  if (opts.jsonSchema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = opts.jsonSchema;
  }
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
  const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
  return { text, model };
}

async function sendResendEmail(env, toEmail, subject, html, text) {
  if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY secret not set on Worker.");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL || "KEK Courtroom Desk <courtroom@kingdomekklesiaskoinonia.org>",
      to: [toEmail],
      reply_to: "ekmwangi@kingdomekklesiaskoinonia.org",
      subject,
      html,
      text
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message || `Resend HTTP ${res.status}`);
  return data;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default {
  async fetch(request, env) {
    const headers = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method === "GET") {
      return jsonOut({ ok: true, service: "KEK AI Worker (Path B: Cloudflare + Resend)", costTier: "$0/month" }, 200, headers);
    }

    try {
      const body = await request.json();
      const action = String(body.action || "").trim();

      if (action === "concierge") {
        const message = String(body.message || "").trim().slice(0, 1500);
        if (!message) return jsonOut({ ok: false, error: "Message is required." }, 400, headers);
        if (CRISIS_PATTERNS.some((rx) => rx.test(message))) {
          return jsonOut({
            ok: true,
            crisisFlag: true,
            reply:
              "You are deeply valued, and you do not have to walk through this moment alone. Please reach out immediately for emergency/professional help:\n\n" +
              "• Kenya Emergency: 999 / 112 | Red Cross: 1199 | Befrienders Kenya: +254 722 178 177\n" +
              "• International: Call your local emergency hotline (988 US/CA, 999/111 UK)\n" +
              "• KEK Pastoral Care: +254 727 953 458 or ekmwangi@kingdomekklesiaskoinonia.org",
            citations: []
          }, 200, headers);
        }
        const passages = Array.isArray(body.repoPassages) ? body.repoPassages.slice(0, 6) : [];
        const ctx = passages.map((p, i) => `[KNOWLEDGE ${i + 1} — ${p.docTitle}]\n${p.text}`).join("\n\n");
        const sys =
          "You are the warm, humanly interactive Spiritual Concierge for Kingdom Ekklesias Koinonia (KEK) at https://kingdomekklesiaskoinonia.org/ (Apostle Elizaphan Kamau Mwangi, Nairobi, Kenya). " +
          "LIVE ROUTES: /book-session/ (1-on-1 Courtrooms of Heaven, Mon-Fri, 48h notice, 10:00/11:00/14:00/22:30 EAT), /aaron-and-hur/ (Aaron & Hur Intercession), /giving/ (NCBA M-Pesa Paybill 880100 Acc 879346), /watches/ (24/7 Watch & Radio), /resources/, /testimonies/, /about/, /portal.html. " +
          "NEVER refer to Google Calendar Booking Engine, intake.html, /partners/, or Juja. Do NOT dump raw source filenames or page citations unless asked; instead invite visitors warmly to explore the right pages, recommend a resource when helpful, or book a session, and end with a friendly follow-up question. Match the visitor's language.";
        const out = await callGemini(env, sys, `${body.timezoneContext ? "TIMEZONE:\n" + body.timezoneContext + "\n\n" : ""}KNOWLEDGE:\n${ctx}\n\nVISITOR:\n${message}`, { temperature: 0.55, maxOutputTokens: 900 });
        return jsonOut({
          ok: true,
          crisisFlag: false,
          reply: out.text,
          recommendedResource: passages[0] ? { title: passages[0].docTitle, sourceType: passages[0].sourceType || "repo_pdf", url: passages[0].pdfUrl || passages[0].fileUrl || "" } : null,
          citations: [],
          model: out.model
        }, 200, headers);
      }

      const admin = await verifyFirebaseAdmin(body.idToken, env);
      if (!admin.ok) return jsonOut({ ok: false, error: admin.error }, 403, headers);

      if (action === "sermonToArticle") {
        const transcript = String(body.transcript || "").trim();
        if (transcript.length < 40) return jsonOut({ ok: false, error: "Transcript too short." }, 400, headers);
        const schema = {
          type: "OBJECT",
          properties: {
            seoTitle: { type: "STRING" },
            metaDescription: { type: "STRING" },
            slug: { type: "STRING" },
            summary: { type: "STRING" },
            scriptures: { type: "ARRAY", items: { type: "STRING" } },
            articleHtml: { type: "STRING" },
            faqItems: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: { question: { type: "STRING" }, answer: { type: "STRING" } },
                required: ["question", "answer"]
              }
            },
            socialExcerpt: { type: "STRING" }
          },
          required: ["seoTitle", "metaDescription", "slug", "summary", "scriptures", "articleHtml", "faqItems", "socialExcerpt"]
        };
        const out = await callGemini(
          env,
          "You are an apostolic editorial writer for Kingdom Ekklesias Koinonia (KEK). Produce clean semantic HTML article bodies and SEO metadata faithful to KEK doctrine.",
          `${body.titleHint ? "TITLE: " + body.titleHint + "\n" : ""}TRANSCRIPT:\n${transcript.slice(0, 22000)}`,
          { model: "gemini-3.8-flash", maxOutputTokens: 2800, jsonSchema: schema }
        );
        return jsonOut({ ok: true, article: JSON.parse(out.text), model: out.model }, 200, headers);
      }

      if (action === "sendVerdictEmail" || action === "sendTestimonyRequest") {
        const toEmail = String(body.toEmail || "").trim();
        const fullName = String(body.fullName || "Beloved Partner").trim();
        const bookingRef = String(body.bookingRef || "").trim();
        const docket = String(body.docket || "Courts of Heaven Session").trim();
        const testimonyUrl = `${KEK_SITE_BASE}/testimonies/?request=1&ref=${encodeURIComponent(bookingRef)}&name=${encodeURIComponent(fullName)}&docket=${encodeURIComponent(docket)}`;
        const partnersUrl = `${KEK_SITE_BASE}/aaron-and-hur/`;
        const isVerdict = action === "sendVerdictEmail";
        const subject = isVerdict
          ? `Official KEK Courtroom Verdict & Decree Scroll${bookingRef ? " [" + bookingRef + "]" : ""}`
          : `Shalom ${fullName} — Share What the Lord Has Done (KEK Testimony)`;
        const html = isVerdict
          ? `<div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;"><h2>Post-Session Courtroom Verdict &amp; Decree Scroll</h2><p>Shalom <strong>${escapeHtml(fullName)}</strong>,</p><pre style="white-space:pre-wrap;background:#f8fafc;padding:14px;border-left:4px solid #c59b27;">${escapeHtml(body.verdicts)}</pre><p><strong>Scriptures:</strong> ${escapeHtml(body.scriptures || "")}</p><p><a href="${partnersUrl}">Guard Your Verdict — Aaron &amp; Hur Covering</a> | <a href="${testimonyUrl}">Share Your Testimony</a></p></div>`
          : `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;"><h2>We Would Love to Hear Your Testimony</h2><p>Shalom <strong>${escapeHtml(fullName)}</strong>,</p><p>${escapeHtml(body.personalNote || "We are checking in following your session to celebrate what the Lord has shifted.")}</p><p><a href="${testimonyUrl}">Share Your Testimony Now &rarr;</a></p></div>`;
        const text = isVerdict
          ? `Shalom ${fullName},\n\n${body.verdicts}\n\nAaron & Hur Covering: ${partnersUrl}\nShare Testimony: ${testimonyUrl}`
          : `Shalom ${fullName},\n\nShare your testimony: ${testimonyUrl}`;
        const sent = await sendResendEmail(env, toEmail, subject, html, text);
        return jsonOut({ ok: true, provider: "resend", id: sent.id, testimonyUrl }, 200, headers);
      }

      return jsonOut({ ok: false, error: `Unsupported action on Path B Worker: ${action}` }, 400, headers);
    } catch (err) {
      return jsonOut({ ok: false, error: err.message || String(err) }, 500, headers);
    }
  }
};
