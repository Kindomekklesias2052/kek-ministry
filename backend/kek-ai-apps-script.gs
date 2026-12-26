/**
 * ============================================================================
 * Kingdom Ekklesias Koinonia (KEK) — Phase 4 Zero-Cost AI & Pastoral Backend
 * PATH A (PRIMARY — $0/Month, Zero New Platforms): Google Apps Script + GmailApp + Google Drive
 * ============================================================================
 *
 * ONE-TIME SETUP (5 MINUTES, $0):
 * 1. Go to https://script.google.com and open your project named "KEK AI Backend"
 *    (or paste into a new script file inside your existing KEK Apps Script project).
 * 2. Get a FREE Gemini API key at https://aistudio.google.com/apikey (no credit card required).
 * 3. In Apps Script -> Project Settings -> Script Properties, add:
 *      GEMINI_API_KEY        = <your free Google AI Studio key>
 *      ADMIN_EMAILS          = k.mwangi012@gmail.com,kingdom.ekklesias.inv@gmail.com,ekmwangi@kingdomekklesiaskoinonia.org,elikamau14@gmail.com
 *      ADMIN_NOTIFY_EMAILS   = kingdom.ekklesias.inv@gmail.com
 *      FIREBASE_WEB_API_KEY  = AIzaSyDuNJ180UReiuc0dVnKZZLbX-1toT-ndxc
 *      (Optional for Path B email via Resend instead of free GmailApp):
 *      RESEND_API_KEY        = <optional re_... key>
 *      RESEND_FROM_EMAIL     = courtroom@kingdomekklesiaskoinonia.org
 * 4. Enable "Drive API" (v2 or v3): Services (+) -> Drive API -> Add (enables PDF, PPTX, DOCX reading).
 * 5. Click Deploy -> New deployment -> Web app:
 *      Execute as: Me
 *      Who has access: Anyone
 * 6. Copy the deployed Web App URL (https://script.google.com/macros/s/.../exec)
 *    and paste it into /admin/ -> Knowledge Well & Drive -> Save Live!
 *
 * OPTIONAL DAILY AUTO-SYNC TRIGGER:
 * - In Apps Script -> Triggers -> Add Trigger -> runScheduledDriveSync -> Time-driven -> Day timer.
 */

const KEK_DEFAULT_ADMIN_EMAILS = [
  "k.mwangi012@gmail.com",
  "kingdom.ekklesias.inv@gmail.com",
  "ekmwangi@kingdomekklesiaskoinonia.org",
  "elikamau14@gmail.com"
];
const KEK_FIREBASE_API_KEY_FALLBACK = "AIzaSyDuNJ180UReiuc0dVnKZZLbX-1toT-ndxc";
const KEK_SITE_BASE = "https://kingdomekklesiaskoinonia.org";
const KEK_INDEX_FOLDER_NAME = "_KEK_AI_KNOWLEDGE_CACHE";
const KEK_PUBLIC_CACHE_FILE = "kek_drive_public_chunks.json";
const KEK_ADMIN_CACHE_FILE = "kek_drive_admin_chunks.json";

const KEK_CRISIS_PATTERNS = [
  /\b(kill myself|suicide|suicidal|end my life|want to die|hurt myself|self[- ]?harm|overdose)\b/i,
  /\b(domestic violence|being abused|beating me|sexual assault|rape|child abuse)\b/i,
  /\b(chest pain|can't breathe|having a stroke|emergency bleeding|unconscious)\b/i
];

function doGet() {
  return jsonResponse({
    ok: true,
    service: "KEK AI Backend (Path A: Google Apps Script + Drive + GmailApp)",
    costTier: "$0/month",
    actions: [
      "concierge",
      "syncDriveFolders",
      "listDriveSources",
      "getDriveDocText",
      "sermonToArticle",
      "sendVerdictEmail",
      "sendTestimonyRequest",
      "sendAppointmentUpdate",
      "cancelAppointment",
      "academyNotification"
    ]
  });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const body = JSON.parse(raw);
    const action = String(body.action || "").trim();

    if (action === "concierge") {
      return jsonResponse(handleConcierge(body));
    }

    if (action === "academyNotification") {
      const userCheck = verifyFirebaseAnyUserToken(body.idToken);
      if (!userCheck.ok) {
        return jsonResponse({ ok: false, status: 403, error: userCheck.error });
      }
      return jsonResponse(handleAcademyNotification(body, userCheck));
    }

    // All other actions are strictly Admin-only and require a verified Firebase Admin ID token
    const adminCheck = verifyFirebaseAdminToken(body.idToken);
    if (!adminCheck.ok) {
      return jsonResponse({ ok: false, status: 403, error: adminCheck.error });
    }

    if (action === "syncDriveFolders") {
      return jsonResponse(handleSyncDriveFolders(body, adminCheck.email));
    }
    if (action === "listDriveSources") {
      return jsonResponse(handleListDriveSources());
    }
    if (action === "getDriveDocText") {
      return jsonResponse(handleGetDriveDocText(body.fileId));
    }
    if (action === "sermonToArticle") {
      return jsonResponse(handleSermonToArticle(body));
    }
    if (action === "sendVerdictEmail") {
      return jsonResponse(handleSendVerdictEmail(body, adminCheck.email));
    }
    if (action === "sendTestimonyRequest") {
      return jsonResponse(handleSendTestimonyRequest(body, adminCheck.email));
    }
    if (action === "sendAppointmentUpdate") {
      return jsonResponse(handleSendAppointmentUpdate(body, adminCheck.email));
    }
    if (action === "cancelAppointment") {
      return jsonResponse(handleCancelAppointment(body, adminCheck.email));
    }

    return jsonResponse({ ok: false, status: 400, error: "Unknown action: " + action });
  } catch (err) {
    return jsonResponse({ ok: false, status: 500, error: String(err && err.message ? err.message : err) });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================================
// 1. FIREBASE ADMIN TOKEN VERIFICATION (ZERO-DEPENDENCY REST LOOKUP)
// ============================================================================
function getAdminEmailList() {
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty("ADMIN_EMAILS") || "";
  const extra = raw
    .split(",")
    .map(function (s) { return s.trim().toLowerCase(); })
    .filter(Boolean);
  const merged = KEK_DEFAULT_ADMIN_EMAILS.map(function (s) { return s.trim().toLowerCase(); });
  extra.forEach(function (e) {
    if (merged.indexOf(e) === -1) merged.push(e);
  });
  return merged;
}

function verifyFirebaseAdminToken(idToken) {
  if (!idToken || typeof idToken !== "string" || idToken.length < 40) {
    return { ok: false, error: "Missing Firebase Admin authentication token." };
  }
  const props = PropertiesService.getScriptProperties();
  const webApiKey = props.getProperty("FIREBASE_WEB_API_KEY") || KEK_FIREBASE_API_KEY_FALLBACK;
  const url = "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(webApiKey);

  const res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: { Referer: KEK_SITE_BASE + "/" },
    payload: JSON.stringify({ idToken: idToken }),
    muteHttpExceptions: true
  });

  if (res.getResponseCode() !== 200) {
    let detail = "";
    try {
      const errObj = JSON.parse(res.getContentText() || "{}");
      detail = (errObj && errObj.error && errObj.error.message) ? " (" + errObj.error.message + ")" : "";
    } catch (_) {}
    return { ok: false, error: "Invalid or expired Firebase session. Please sign in again." + detail };
  }

  const data = JSON.parse(res.getContentText() || "{}");
  const user = data && Array.isArray(data.users) && data.users[0];
  if (!user || !user.email) {
    return { ok: false, error: "Unable to resolve Firebase user identity." };
  }

  const email = String(user.email).toLowerCase();
  const admins = getAdminEmailList();
  if (admins.indexOf(email) === -1) {
    return { ok: false, error: "Access denied: " + email + " is not an authorized KEK Admin." };
  }

  return { ok: true, email: email, uid: user.localId || "" };
}

function verifyFirebaseAnyUserToken(idToken) {
  if (!idToken || typeof idToken !== "string" || idToken.length < 40) {
    return { ok: false, error: "Missing Firebase authentication token." };
  }
  const props = PropertiesService.getScriptProperties();
  const webApiKey = props.getProperty("FIREBASE_WEB_API_KEY") || KEK_FIREBASE_API_KEY_FALLBACK;
  const url = "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(webApiKey);
  const res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: { Referer: KEK_SITE_BASE + "/" },
    payload: JSON.stringify({ idToken: idToken }),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) {
    return { ok: false, error: "Invalid or expired Firebase session." };
  }
  const data = JSON.parse(res.getContentText() || "{}");
  const user = data && Array.isArray(data.users) && data.users[0];
  if (!user || !user.localId) {
    return { ok: false, error: "Unable to resolve Firebase user identity." };
  }
  const email = String(user.email || "").toLowerCase();
  const isAdmin = getAdminEmailList().indexOf(email) !== -1;
  return { ok: true, email: email, uid: user.localId, isAdmin: isAdmin };
}

// ============================================================================
// 2. GOOGLE DRIVE MULTI-FOLDER KNOWLEDGE WELL (PUBLIC vs. ADMIN-ONLY SCOPES)
// ============================================================================
function getOrCreateCacheFolder() {
  const iter = DriveApp.getFoldersByName(KEK_INDEX_FOLDER_NAME);
  if (iter.hasNext()) return iter.next();
  return DriveApp.createFolder(KEK_INDEX_FOLDER_NAME);
}

function writeCacheJson(fileName, payloadObj) {
  const folder = getOrCreateCacheFolder();
  const content = JSON.stringify(payloadObj);
  const existing = folder.getFilesByName(fileName);
  if (existing.hasNext()) {
    const f = existing.next();
    f.setContent(content);
    return f.getId();
  }
  const created = folder.createFile(fileName, content, MimeType.PLAIN_TEXT);
  return created.getId();
}

function readCacheJson(fileName) {
  const iter = DriveApp.getFoldersByName(KEK_INDEX_FOLDER_NAME);
  if (!iter.hasNext()) return { updatedAt: null, sources: [], chunks: [] };
  const folder = iter.next();
  const files = folder.getFilesByName(fileName);
  if (!files.hasNext()) return { updatedAt: null, sources: [], chunks: [] };
  try {
    return JSON.parse(files.next().getBlob().getDataAsString() || "{}");
  } catch (_) {
    return { updatedAt: null, sources: [], chunks: [] };
  }
}

function stripHtmlToText(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|li|tr|br|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractGoogleSlidesText(presentationId) {
  const pres = SlidesApp.openById(presentationId);
  const slides = pres.getSlides();
  const parts = [];
  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    const slideBits = [];
    const elements = slide.getPageElements();
    for (let j = 0; j < elements.length; j++) {
      const el = elements[j];
      const type = el.getPageElementType();
      if (type === SlidesApp.PageElementType.SHAPE) {
        try {
          const txt = el.asShape().getText().asString().trim();
          if (txt) slideBits.push(txt);
        } catch (_) {}
      } else if (type === SlidesApp.PageElementType.TABLE) {
        try {
          const tbl = el.asTable();
          for (let r = 0; r < tbl.getNumRows(); r++) {
            for (let c = 0; c < tbl.getNumColumns(); c++) {
              const cellTxt = tbl.getCell(r, c).getText().asString().trim();
              if (cellTxt) slideBits.push(cellTxt);
            }
          }
        } catch (_) {}
      }
    }
    // Also capture presenter speaker notes if present
    try {
      const notes = slide.getNotesPage().getSpeakerNotesShape().getText().asString().trim();
      if (notes) slideBits.push("Notes: " + notes);
    } catch (_) {}
    if (slideBits.length > 0) {
      parts.push("Slide " + (i + 1) + ": " + slideBits.join(" | "));
    }
  }
  return parts.join("\n");
}

function copyConvertDriveFile(fileId, tmpName, targetMime) {
  if (typeof Drive === "undefined" || !Drive.Files) return null;
  // Drive API v2 uses { title, mimeType } + { convert: true } (and ocr: true for PDFs)
  try {
    const isPdf = targetMime === MimeType.GOOGLE_DOCS;
    return Drive.Files.copy(
      { title: tmpName, mimeType: targetMime },
      fileId,
      isPdf ? { convert: true, ocr: true } : { convert: true }
    );
  } catch (_) {}
  // Fallback for Drive API v3 ({ name, mimeType })
  try {
    return Drive.Files.copy({ name: tmpName, mimeType: targetMime }, fileId);
  } catch (_) {}
  return null;
}

function extractDriveFileText(file) {
  const mime = file.getMimeType();
  const id = file.getId();
  const name = file.getName() || "";

  // 1. Google Docs
  if (mime === MimeType.GOOGLE_DOCS) {
    return DocumentApp.openById(id).getBody().getText() || "";
  }

  // 2. Google Slides (Presentations)
  if (mime === MimeType.GOOGLE_SLIDES) {
    try {
      return extractGoogleSlidesText(id);
    } catch (_) {
      return "";
    }
  }

  // 3. HTML files (.html / .htm)
  if (mime === MimeType.HTML || mime === "text/html" || /\.html?$/i.test(name)) {
    try {
      return stripHtmlToText(file.getBlob().getDataAsString() || "");
    } catch (_) {
      return "";
    }
  }

  // 4. Plain text / Markdown / CSV / JSON
  if (
    mime === MimeType.PLAIN_TEXT ||
    mime === "text/markdown" ||
    mime === "text/csv" ||
    mime === "application/json" ||
    /\.(txt|md|markdown)$/i.test(name)
  ) {
    return file.getBlob().getDataAsString() || "";
  }

  // 5. PDFs & Word (.docx/.doc): convert via Drive API (v2 or v3) -> Google Doc -> read -> trash temp copy
  if (
    (mime === MimeType.PDF ||
      mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      mime === "application/msword" ||
      /\.(pdf|docx?)$/i.test(name)) &&
    typeof Drive !== "undefined" &&
    Drive.Files
  ) {
    try {
      const copied = copyConvertDriveFile(id, "_kek_tmp_" + name, MimeType.GOOGLE_DOCS);
      if (!copied || !copied.id) return "";
      const txt = DocumentApp.openById(copied.id).getBody().getText() || "";
      DriveApp.getFileById(copied.id).setTrashed(true);
      return txt;
    } catch (_) {
      return "";
    }
  }

  // 6. PowerPoint Presentations (.pptx/.ppt): convert via Drive API (v2 or v3) -> Google Slides -> read -> trash temp copy
  if (
    (mime === "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
      mime === "application/vnd.ms-powerpoint" ||
      /\.pptx?$/i.test(name)) &&
    typeof Drive !== "undefined" &&
    Drive.Files
  ) {
    try {
      const copied = copyConvertDriveFile(id, "_kek_tmp_" + name, MimeType.GOOGLE_SLIDES);
      if (!copied || !copied.id) return "";
      const txt = extractGoogleSlidesText(copied.id);
      DriveApp.getFileById(copied.id).setTrashed(true);
      return txt;
    } catch (_) {
      return "";
    }
  }

  return "";
}

function collectFolderFilesRecursive(folder, maxFiles, depth, outArr) {
  if (outArr.length >= maxFiles || depth > 3) return;
  const files = folder.getFiles();
  while (files.hasNext() && outArr.length < maxFiles) {
    const f = files.next();
    if (!f.isTrashed()) outArr.push(f);
  }
  const subs = folder.getFolders();
  while (subs.hasNext() && outArr.length < maxFiles) {
    const sub = subs.next();
    if (!sub.isTrashed() && sub.getName() !== KEK_INDEX_FOLDER_NAME) {
      collectFolderFilesRecursive(sub, maxFiles, depth + 1, outArr);
    }
  }
}

function chunkString(text, maxChars, overlap) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];
  const out = [];
  let start = 0;
  while (start < clean.length && out.length < 40) {
    let end = Math.min(clean.length, start + maxChars);
    if (end < clean.length) {
      const dot = clean.lastIndexOf(". ", end);
      if (dot > start + maxChars * 0.55) end = dot + 1;
    }
    const piece = clean.slice(start, end).trim();
    if (piece.length > 40) out.push(piece);
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return out;
}

function handleSyncDriveFolders(body, adminEmail) {
  const props = PropertiesService.getScriptProperties();
  let folders = Array.isArray(body.folders) ? body.folders : null;
  if (folders) {
    props.setProperty("DRIVE_FOLDERS_JSON", JSON.stringify(folders));
  } else {
    try {
      folders = JSON.parse(props.getProperty("DRIVE_FOLDERS_JSON") || "[]");
    } catch (_) {
      folders = [];
    }
  }

  const publicChunks = [];
  const publicSources = [];
  const adminChunks = [];
  const adminSources = [];
  const warnings = [];

  for (let i = 0; i < folders.length; i++) {
    const cfg = folders[i] || {};
    const folderId = String(cfg.folderId || "").trim();
    if (!folderId) continue;
    const scope = cfg.scope === "admin_only" ? "admin_only" : "public";
    const folderLabel = String(cfg.name || folderId).trim();

    let folder;
    try {
      folder = DriveApp.getFolderById(folderId);
    } catch (err) {
      warnings.push("Could not open folder '" + folderLabel + "' (" + folderId + "): " + err.message);
      continue;
    }

    const folderFiles = [];
    collectFolderFilesRecursive(folder, 100, 0, folderFiles);
    for (let fIdx = 0; fIdx < folderFiles.length; fIdx++) {
      const file = folderFiles[fIdx];
      const text = extractDriveFileText(file);
      if (!text) {
        if (/(pdf|pptx?|docx?)$/i.test(file.getName()) && (typeof Drive === "undefined" || !Drive.Files)) {
          warnings.push("Skipped '" + file.getName() + "' — enable Services (+) -> Drive API in Apps Script to index PDFs/PPTX/DOCX.");
        }
      }
      const pieces = chunkString(text, 720, 70);

      const sourceMeta = {
        fileId: file.getId(),
        docTitle: file.getName(),
        folderName: folderLabel,
        folderId: folderId,
        scope: scope,
        mimeType: file.getMimeType(),
        fileUrl: file.getUrl(),
        charCount: text.length,
        chunkCount: pieces.length,
        updatedAt: file.getLastUpdated().toISOString()
      };

      if (scope === "public") {
        publicSources.push(sourceMeta);
      } else {
        adminSources.push(sourceMeta);
      }

      pieces.forEach(function (piece, idx) {
        const chunkObj = {
          id: "drv-" + file.getId().slice(0, 10) + "-" + (idx + 1),
          sourceType: "google_drive",
          scope: scope,
          folderName: folderLabel,
          docTitle: file.getName(),
          fileId: file.getId(),
          fileUrl: file.getUrl(),
          text: piece
        };
        if (scope === "public") publicChunks.push(chunkObj);
        else adminChunks.push(chunkObj);
      });
    }
  }

  const nowIso = new Date().toISOString();
  writeCacheJson(KEK_PUBLIC_CACHE_FILE, {
    updatedAt: nowIso,
    syncedBy: adminEmail,
    sources: publicSources,
    chunks: publicChunks
  });
  writeCacheJson(KEK_ADMIN_CACHE_FILE, {
    updatedAt: nowIso,
    syncedBy: adminEmail,
    sources: adminSources,
    chunks: adminChunks
  });

  return {
    ok: true,
    updatedAt: nowIso,
    publicSourceCount: publicSources.length,
    adminOnlySourceCount: adminSources.length,
    publicChunkCount: publicChunks.length,
    adminOnlyChunkCount: adminChunks.length,
    sources: publicSources.concat(adminSources),
    warnings: warnings
  };
}

function runScheduledDriveSync() {
  handleSyncDriveFolders({}, "scheduled-trigger");
}

function handleListDriveSources() {
  const pub = readCacheJson(KEK_PUBLIC_CACHE_FILE);
  const adm = readCacheJson(KEK_ADMIN_CACHE_FILE);
  return {
    ok: true,
    updatedAt: pub.updatedAt || adm.updatedAt || null,
    publicSourceCount: (pub.sources || []).length,
    adminOnlySourceCount: (adm.sources || []).length,
    sources: (pub.sources || []).concat(adm.sources || [])
  };
}

function handleGetDriveDocText(fileId) {
  if (!fileId) return { ok: false, error: "fileId is required." };
  const file = DriveApp.getFileById(String(fileId).trim());
  const text = extractDriveFileText(file);
  return {
    ok: true,
    fileId: file.getId(),
    title: file.getName(),
    url: file.getUrl(),
    text: text.slice(0, 28000)
  };
}

// ============================================================================
// 3. BM25 / KEYWORD SCORING + GEMINI API CALLER (FREE TIER)
// ============================================================================
function scoreChunks(queryText, chunks, topK) {
  const terms = String(queryText || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(function (w) { return w.length > 2; });
  if (terms.length === 0 || !Array.isArray(chunks) || chunks.length === 0) return [];

  const scored = chunks.map(function (ch) {
    const hay = (String(ch.docTitle || "") + " " + String(ch.text || "")).toLowerCase();
    let score = 0;
    for (let i = 0; i < terms.length; i++) {
      if (hay.indexOf(terms[i]) !== -1) {
        score += (String(ch.docTitle || "").toLowerCase().indexOf(terms[i]) !== -1) ? 3 : 1;
      }
    }
    return { chunk: ch, score: score };
  });

  return scored
    .filter(function (s) { return s.score > 0; })
    .sort(function (a, b) { return b.score - a.score; })
    .slice(0, topK)
    .map(function (s) { return s.chunk; });
}

function callGemini(systemPrompt, userPrompt, opts) {
  const props = PropertiesService.getScriptProperties();
  const apiKey = props.getProperty("GEMINI_API_KEY");
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in Apps Script Properties yet.");
  }

  const primaryModel = (opts && opts.model) || "gemini-3.5-flash-lite";
  const fallbackModels = (opts && Array.isArray(opts.fallbackModels))
    ? opts.fallbackModels
    : ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
  const candidates = [primaryModel].concat(fallbackModels.filter(function (m) { return m !== primaryModel; }));

  const generationConfig = {
    temperature: (opts && typeof opts.temperature === "number") ? opts.temperature : 0.35,
    maxOutputTokens: (opts && opts.maxOutputTokens) || 900
  };
  if (opts && opts.jsonSchema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = opts.jsonSchema;
  }

  const contents = [];
  if (opts && Array.isArray(opts.history)) {
    opts.history.slice(-6).forEach(function (turn) {
      if (turn && turn.text) {
        contents.push({
          role: turn.role === "model" ? "model" : "user",
          parts: [{ text: String(turn.text).slice(0, 1200) }]
        });
      }
    });
  }
  contents.push({ role: "user", parts: [{ text: userPrompt }] });

  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: contents,
    generationConfig: generationConfig
  };

  let lastErr = "Gemini request failed.";
  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);

    const res = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    const code = res.getResponseCode();
    const data = JSON.parse(res.getContentText() || "{}");
    if (code === 200) {
      const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
      const text = (parts || []).map(function (p) { return p.text || ""; }).join("").trim();
      return { text: text, model: model };
    }
    lastErr = (data && data.error && data.error.message) || ("Gemini HTTP " + code);
  }

  throw new Error(lastErr);
}

// ============================================================================
// 4. PUBLIC RAG SPIRITUAL CONCIERGE (STRICTLY PUBLIC SOURCES + CRISIS GUARDRAILS)
// ============================================================================
function handleConcierge(body) {
  const message = String(body.message || "").trim().slice(0, 1500);
  if (!message) return { ok: false, error: "Please enter a question." };

  // Hard Crisis & Pastoral Guardrail (never rely solely on LLM for crisis deflection)
  for (let i = 0; i < KEK_CRISIS_PATTERNS.length; i++) {
    if (KEK_CRISIS_PATTERNS[i].test(message)) {
      return {
        ok: true,
        crisisFlag: true,
        reply:
          "You are deeply valued, and you do not have to walk through this moment alone. Because this sounds urgent, please reach out immediately for live emergency or professional care:\n\n" +
          "• Kenya Emergency / Crisis Support: Call 999 / 112 or Kenya Red Cross Toll-Free 1199 (Befrienders Kenya: +254 722 178 177)\n" +
          "• International: Contact your local emergency number (e.g. 988 in US/Canada, 999/111 in UK)\n" +
          "• KEK Pastoral Care Line: +254 727 953 458 (WhatsApp/Call) or ekmwangi@kingdomekklesiaskoinonia.org\n\n" +
          "Please reach out to a trusted person or emergency responder right now.",
        citations: []
      };
    }
  }

  // Merge client-supplied top repo-PDF passages + server-side synced PUBLIC Drive chunks ONLY
  const repoPassages = Array.isArray(body.repoPassages) ? body.repoPassages.slice(0, 4) : [];
  const pubDriveCache = readCacheJson(KEK_PUBLIC_CACHE_FILE);
  const drivePassages = scoreChunks(message, pubDriveCache.chunks || [], 4);
  const combined = repoPassages.concat(drivePassages).slice(0, 8);

  const tzContext = String(body.timezoneContext || "").slice(0, 900);
  const detectedLang = String(body.detectedLanguage || "").slice(0, 40);
  const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

  const contextBlock = combined.length > 0
    ? combined.map(function (p, idx) {
        const ref = p.sourceType === "google_drive"
          ? (p.docTitle + " (" + (p.folderName || "KEK Ministry Folder") + ")")
          : p.docTitle;
        return "[KNOWLEDGE " + (idx + 1) + " — " + ref + "]\n" + p.text;
      }).join("\n\n")
    : "No specific document excerpt matched this query directly; use the authoritative KEK Website Directory below.";

  const systemPrompt =
    "You are the warm, gracious, humanly interactive Spiritual Concierge for Kingdom Ekklesias Koinonia (KEK) at https://kingdomekklesiaskoinonia.org/ " +
    "(led by Apostle Elizaphan Kamau Mwangi, headquartered in Nairobi, Kenya).\n\n" +
    "AUTHORITATIVE LIVE KEK WEBSITE DIRECTORY (ALWAYS USE THESE EXACT URLs):\n" +
    "- Home & Featured Teachings: https://kingdomekklesiaskoinonia.org/\n" +
    "- Courtrooms of Heaven Sessions (1-on-1 Prayer Booking, Mon-Fri, 48h advance notice, live EAT/IST/Local slot locking at 10:00, 11:00, 14:00, 22:30 EAT): https://kingdomekklesiaskoinonia.org/book-session/\n" +
    "  * 5 Legislative Dockets: Personal Battles (?docket=personal), Generational & Family Altars (?docket=generational), Financial/Business/Career (?docket=financial), Ministry Alignment (?docket=ministry), Territorial Clearance (?docket=territorial).\n" +
    "- Aaron & Hur Intercession (Dedicated Mon-Fri intercessory covering tiers anchored in USD with GBP/EUR converter, 3m/6m/12m/18m/24m/36m terms): https://kingdomekklesiaskoinonia.org/aaron-and-hur/\n" +
    "- Giving (Love Offering, Love Gift & Co-partnership — Kenya NCBA M-Pesa Paybill 880100 Acc 879346 Kingdom Ekklesias Investments, NCBA Bank 9535560015, M-Pesa Global +254 727 953 458, International USD/GBP/EUR): https://kingdomekklesiaskoinonia.org/giving/\n" +
    "- 24/7 Tabernacle of David Watch, Hebrew Calendar & Synchronized Altar Radio: https://kingdomekklesiaskoinonia.org/watches/\n" +
    "- Resources, Handbooks & Legislative Decrees Library: https://kingdomekklesiaskoinonia.org/resources/\n" +
    "- Verified Breakthrough Testimonies & Testimony Submission: https://kingdomekklesiaskoinonia.org/testimonies/\n" +
    "- About KEK, Mandates, Goshen Pillars & Functional Pillars: https://kingdomekklesiaskoinonia.org/about/\n" +
    "- Member & Journey of Sonship Academy Portal: https://kingdomekklesiaskoinonia.org/portal.html\n" +
    "- Direct Apostolic & Pastoral Care: ekmwangi@kingdomekklesiaskoinonia.org | WhatsApp +254 727 953 458\n\n" +
    "CONVERSATION & GROUNDING RULES:\n" +
    "1. NEVER refer visitors to 'Google Calendar Booking Engine', Calendly, 'intake.html', '/partners/', or Juja — even if an older retrieved document mentions them. ALWAYS override outdated references with the live KEK Website Directory above.\n" +
    "2. Speak warmly, naturally, and engagingly—like a caring, knowledgeable sanctuary host having a real conversation. Avoid robotic phrasing, bullet-heavy walls of text, or raw internal references like '[KNOWLEDGE 1]' or 'Page 3'.\n" +
    "3. DO NOT list document filenames or page citations unless the visitor explicitly asks for a source or publication name. Instead, weave the ministry's wisdom naturally into your reply and warmly invite the visitor to explore the right page on the site, check out a helpful resource from /resources/, or book a 1-on-1 Courtrooms of Heaven session.\n" +
    "4. Keep replies clear, uplifting, and concise (usually 80-170 words), and end with one natural, inviting follow-up question so the visitor feels welcomed to continue the conversation.\n" +
    "5. Reply in the EXACT language the visitor wrote in (English, Swahili, French, Spanish, Portuguese, etc.)." + (detectedLang ? " Detected visitor language: " + detectedLang + "." : "") + "\n" +
    "6. Never give medical, psychiatric, or legal advice. For urgent pastoral/crisis care, direct warmly to ekmwangi@kingdomekklesiaskoinonia.org and WhatsApp +254 727 953 458.";

  const userPrompt =
    (tzContext ? "LIVE TIMEZONE & SLOT CONTEXT:\n" + tzContext + "\n\n" : "") +
    "MINISTRY KNOWLEDGE WELL EXCERPTS (for your internal grounding—do not dump raw citations unless asked):\n" + contextBlock + "\n\n" +
    "VISITOR MESSAGE:\n" + message;

  const result = callGemini(systemPrompt, userPrompt, {
    model: "gemini-3.5-flash-lite",
    temperature: 0.55,
    maxOutputTokens: 900,
    history: history
  });

  // SECURITY: Never return private Google Drive file URLs or IDs to public visitors.
  // Only public website PDFs (repo_pdf) may be surfaced as optional recommended resources.
  const firstPublicRepoDoc = combined.find(function (p) { return p && p.sourceType !== "google_drive" && p.pdfUrl; });
  const topResource = firstPublicRepoDoc ? {
    title: firstPublicRepoDoc.docTitle || "KEK Resource",
    sourceType: "repo_pdf",
    url: firstPublicRepoDoc.pdfUrl
  } : null;

  return {
    ok: true,
    crisisFlag: false,
    reply: result.text,
    recommendedResource: topResource,
    citations: [],
    model: result.model
  };
}

// ============================================================================
// 5. ADMIN SERMON-TO-SEO-ARTICLE GENERATOR (GEMINI FREE TIER)
// ============================================================================
function handleSermonToArticle(body) {
  let transcript = String(body.transcript || "").trim();
  const titleHint = String(body.titleHint || "").trim();
  const youtubeUrl = String(body.youtubeUrl || "").trim();

  if (!transcript && body.driveFileId) {
    const docRes = handleGetDriveDocText(body.driveFileId);
    transcript = docRes.text || "";
  }
  if (!transcript || transcript.length < 40) {
    return { ok: false, error: "Please paste sermon notes/transcript (at least 40 characters) or select a Google Drive doc." };
  }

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
          properties: {
            question: { type: "STRING" },
            answer: { type: "STRING" }
          },
          required: ["question", "answer"]
        }
      },
      socialExcerpt: { type: "STRING" }
    },
    required: ["seoTitle", "metaDescription", "slug", "summary", "scriptures", "articleHtml", "faqItems", "socialExcerpt"]
  };

  const systemPrompt =
    "You are an apostolic editorial writer for Kingdom Ekklesias Koinonia (KEK, kingdomekklesiaskoinonia.org, Apostle Elizaphan Kamau Mwangi). " +
    "Transform sermon notes or transcripts into high-ranking, faithful SEO & AI-discoverable teaching articles. " +
    "Preserve exact biblical accuracy and KEK apostolic vocabulary (Ekklesia, Koinonia, Courts of Heaven, Melchizedek Order, Goshen Cities Ecosystem). " +
    "In articleHtml, use semantic <h2>, <h3>, <p>, <ul>, <blockquote> tags only (no <html> or <body> wrapper).";

  const userPrompt =
    (titleHint ? "SUGGESTED TITLE: " + titleHint + "\n" : "") +
    (youtubeUrl ? "VIDEO URL: " + youtubeUrl + "\n" : "") +
    "SERMON NOTES / TRANSCRIPT:\n" + transcript.slice(0, 22000);

  const res = callGemini(systemPrompt, userPrompt, {
    model: "gemini-3.8-flash",
    fallbackModels: ["gemini-3.6-flash", "gemini-3.5-flash-lite"],
    temperature: 0.4,
    maxOutputTokens: 2800,
    jsonSchema: schema
  });

  const parsed = JSON.parse(res.text);
  return { ok: true, article: parsed, model: res.model };
}

// ============================================================================
// 6. ADMIN POST-SESSION VERDICT & DECREE + TESTIMONY REQUEST EMAILER ($0 GmailApp / Optional Resend)
// ============================================================================
function dispatchMinistryEmail(toEmail, subject, htmlBody, plainBody, ccList) {
  const props = PropertiesService.getScriptProperties();
  const resendKey = props.getProperty("RESEND_API_KEY");
  const resendFrom = props.getProperty("RESEND_FROM_EMAIL") || "KEK Courtroom Desk <courtroom@kingdomekklesiaskoinonia.org>";
  const cleanCc = (Array.isArray(ccList) ? ccList : [])
    .map(function (e) { return String(e || "").trim(); })
    .filter(function (e) { return e && e.indexOf("@") !== -1 && e.toLowerCase() !== String(toEmail || "").trim().toLowerCase(); });
  const uniqueCc = [];
  cleanCc.forEach(function (e) {
    if (uniqueCc.map(function (x) { return x.toLowerCase(); }).indexOf(e.toLowerCase()) === -1) uniqueCc.push(e);
  });

  if (resendKey) {
    const payload = {
      from: resendFrom,
      to: [toEmail],
      reply_to: "ekmwangi@kingdomekklesiaskoinonia.org",
      subject: subject,
      html: htmlBody,
      text: plainBody
    };
    if (uniqueCc.length > 0) payload.cc = uniqueCc;
    const res = UrlFetchApp.fetch("https://api.resend.com/emails", {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + resendKey },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    if (code >= 200 && code < 300) {
      return { ok: true, provider: "resend", cc: uniqueCc, response: JSON.parse(res.getContentText() || "{}") };
    }
    throw new Error("Resend HTTP " + code + ": " + res.getContentText());
  }

  // Primary $0 Path A: Native GmailApp (zero extra accounts, zero cost)
  const opts = {
    htmlBody: htmlBody,
    name: "Kingdom Ekklesias Koinonia (KEK) — Courts of Heaven Desk",
    replyTo: "ekmwangi@kingdomekklesiaskoinonia.org"
  };
  if (uniqueCc.length > 0) opts.cc = uniqueCc.join(",");
  GmailApp.sendEmail(toEmail, subject, plainBody, opts);
  return { ok: true, provider: "gmailapp", cc: uniqueCc };
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildTestimonyRequestUrl(ref, name, docket) {
  const qs =
    "request=1" +
    (ref ? "&ref=" + encodeURIComponent(ref) : "") +
    (name ? "&name=" + encodeURIComponent(name) : "") +
    (docket ? "&docket=" + encodeURIComponent(docket) : "");
  return KEK_SITE_BASE + "/testimonies/?" + qs;
}

function handleSendVerdictEmail(body, adminEmail) {
  const toEmail = String(body.toEmail || "").trim();
  const fullName = String(body.fullName || "Beloved Partner").trim();
  const bookingRef = String(body.bookingRef || "").trim();
  const docket = String(body.docket || "Courts of Heaven Legislative Session").trim();
  const sessionDate = String(body.sessionDate || "").trim();
  const verdicts = String(body.verdicts || "").trim();
  const scriptures = String(body.scriptures || "Job 22:28 • Hebrews 12:23 • Isaiah 43:26").trim();
  const nextSteps = String(body.nextSteps || "").trim();

  if (!toEmail || toEmail.indexOf("@") === -1) {
    return { ok: false, error: "Valid recipient email address is required." };
  }
  if (!verdicts) {
    return { ok: false, error: "Please enter the Courtroom Verdicts & Decrees summary." };
  }

  const partnersUrl = KEK_SITE_BASE + "/aaron-and-hur/";
  const feedbackUrl = KEK_SITE_BASE + "/book-session/?" +
    (bookingRef ? "ref=" + encodeURIComponent(bookingRef) + "&" : "") +
    "name=" + encodeURIComponent(fullName) +
    "&email=" + encodeURIComponent(toEmail) + "#feedback";
  const testimonyUrl = buildTestimonyRequestUrl(bookingRef, fullName, docket);

  const subject = "Official KEK Courtroom Verdict & Decree Scroll" + (bookingRef ? " [" + bookingRef + "]" : "");

  const htmlBody =
    '<div style="font-family:Montserrat,Arial,sans-serif;max-width:640px;margin:0 auto;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;">' +
      '<div style="background:#0a1628;color:#ffffff;padding:24px 28px;border-bottom:4px solid #c59b27;">' +
        '<div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#e6be49;font-weight:700;">Kingdom Ekklesias Koinonia (KEK)</div>' +
        '<h1 style="font-family:Georgia,serif;margin:6px 0 4px;font-size:22px;color:#ffffff;">Post-Session Courtroom Verdict &amp; Decree Scroll</h1>' +
        '<div style="font-size:13px;color:#cbd5e1;">' + escapeHtml(docket) + (sessionDate ? " &bull; " + escapeHtml(sessionDate) : "") + (bookingRef ? " &bull; Ref: " + escapeHtml(bookingRef) : "") + '</div>' +
      '</div>' +
      '<div style="padding:24px 28px;color:#1e293b;line-height:1.68;font-size:14px;">' +
        '<p>Shalom <strong>' + escapeHtml(fullName) + '</strong>,</p>' +
        '<p>Thank you for standing in the Courts of Heaven with Kingdom Ekklesias Koinonia. Below is your written summary of the legislative verdicts, decrees, and scripture anchors established during your session:</p>' +
        '<div style="background:#ffffff;border:1px solid #e2e8f0;border-left:4px solid #c59b27;border-radius:8px;padding:16px 18px;margin:16px 0;white-space:pre-wrap;">' + escapeHtml(verdicts) + '</div>' +
        '<p><strong>Scripture Anchors:</strong> ' + escapeHtml(scriptures) + '</p>' +
        (nextSteps ? '<p><strong>Recommended Enforcement &amp; Follow-Up:</strong><br>' + escapeHtml(nextSteps).replace(/\n/g, "<br>") + '</p>' : '') +
        '<div style="background:#0a1628;color:#f8fafc;border-radius:10px;padding:18px 20px;margin:22px 0;border:1px solid #c59b27;">' +
          '<div style="color:#e6be49;font-weight:700;font-size:15px;margin-bottom:6px;">🛡️ Guard Your Verdict — Join the Aaron &amp; Hur Altar Covering</div>' +
          '<p style="margin:0 0 12px;font-size:13px;color:#cbd5e1;">Just as Aaron and Hur held up Moses\' hands until victory was secured (Exodus 17:12), partner with dedicated KEK watchmen who stand daily over your household, decrees, and destiny.</p>' +
          '<a href="' + partnersUrl + '" style="display:inline-block;background:#c59b27;color:#0a1628;font-weight:700;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:13px;">Explore Aaron &amp; Hur Covering &rarr;</a>' +
        '</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;">' +
          '<a href="' + testimonyUrl + '" style="display:inline-block;background:#16a34a;color:#ffffff;font-weight:700;text-decoration:none;padding:10px 16px;border-radius:6px;font-size:13px;margin-right:8px;">🙌 Share Your Testimony</a>' +
          '<a href="' + feedbackUrl + '" style="display:inline-block;background:#0a1628;color:#e6be49;font-weight:700;text-decoration:none;padding:10px 16px;border-radius:6px;font-size:13px;">📝 Session Feedback &amp; Seed</a>' +
        '</div>' +
        '<p style="margin-top:24px;font-size:12px;color:#64748b;">Grace &amp; Dominion,<br><strong>Kingdom Ekklesias Koinonia (KEK)</strong> &bull; Led by Apostle Elizaphan Kamau Mwangi<br>WhatsApp Desk: +254 727 953 458 &bull; ekmwangi@kingdomekklesiaskoinonia.org</p>' +
      '</div>' +
    '</div>';

  const plainBody =
    "Shalom " + fullName + ",\n\n" +
    "POST-SESSION COURTROOM VERDICT & DECREE SCROLL (" + docket + ")\n" +
    (bookingRef ? "Reference: " + bookingRef + "\n" : "") +
    (sessionDate ? "Date: " + sessionDate + "\n" : "") +
    "\nVERDICTS & DECREES:\n" + verdicts + "\n\n" +
    "SCRIPTURES: " + scriptures + "\n" +
    (nextSteps ? "\nNEXT STEPS:\n" + nextSteps + "\n" : "") +
    "\nGuard Your Verdict via Aaron & Hur Covering: " + partnersUrl + "\n" +
    "Share Your Testimony: " + testimonyUrl + "\n" +
    "Post-Session Feedback: " + feedbackUrl + "\n\n" +
    "Kingdom Ekklesias Koinonia (KEK) | +254 727 953 458";

  const sent = dispatchMinistryEmail(toEmail, subject, htmlBody, plainBody);
  return { ok: true, provider: sent.provider, sentBy: adminEmail, testimonyUrl: testimonyUrl };
}

function handleSendTestimonyRequest(body, adminEmail) {
  const toEmail = String(body.toEmail || "").trim();
  const fullName = String(body.fullName || "Beloved Partner").trim();
  const bookingRef = String(body.bookingRef || "").trim();
  const docket = String(body.docket || "Courts of Heaven Session").trim();
  const personalNote = String(body.personalNote || "").trim();

  if (!toEmail || toEmail.indexOf("@") === -1) {
    return { ok: false, error: "Valid recipient email address is required." };
  }

  const testimonyUrl = buildTestimonyRequestUrl(bookingRef, fullName, docket);
  const subject = "Shalom " + fullName + " — Share What the Lord Has Done (KEK Testimony)";

  const htmlBody =
    '<div style="font-family:Montserrat,Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;">' +
      '<div style="background:#0a1628;color:#ffffff;padding:22px 26px;border-bottom:4px solid #c59b27;">' +
        '<div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#e6be49;font-weight:700;">Kingdom Ekklesias Koinonia (KEK)</div>' +
        '<h1 style="font-family:Georgia,serif;margin:6px 0 0;font-size:21px;color:#ffffff;">We Would Love to Hear Your Testimony</h1>' +
      '</div>' +
      '<div style="padding:24px 26px;color:#1e293b;line-height:1.68;font-size:14px;">' +
        '<p>Shalom <strong>' + escapeHtml(fullName) + '</strong>,</p>' +
        '<p>"And they overcame him by the blood of the Lamb and by the word of their testimony" (Revelation 12:11). We are checking in following your <strong>' + escapeHtml(docket) + '</strong> session to celebrate what the Father has shifted in your life, family, or enterprise.</p>' +
        (personalNote ? '<div style="background:#ffffff;border-left:4px solid #c59b27;padding:12px 14px;margin:14px 0;font-style:italic;">' + escapeHtml(personalNote) + '</div>' : '') +
        '<p>You may choose whether to display your full name, initials only, or remain anonymous—every testimony is reviewed pastorally before publishing.</p>' +
        '<p style="margin:20px 0;"><a href="' + testimonyUrl + '" style="display:inline-block;background:#c59b27;color:#0a1628;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:7px;font-size:14px;">🙌 Share Your Testimony Now &rarr;</a></p>' +
        '<p style="font-size:12px;color:#64748b;">Kingdom Ekklesias Koinonia (KEK) &bull; +254 727 953 458 &bull; ekmwangi@kingdomekklesiaskoinonia.org</p>' +
      '</div>' +
    '</div>';

  const plainBody =
    "Shalom " + fullName + ",\n\n" +
    "We are checking in following your " + docket + " session and would be honored to hear what the Lord has done.\n" +
    (personalNote ? "\n" + personalNote + "\n" : "") +
    "\nShare your testimony here (Full Name, Initials, or Anonymous): " + testimonyUrl + "\n\n" +
    "Kingdom Ekklesias Koinonia (KEK) | +254 727 953 458";

  const sent = dispatchMinistryEmail(toEmail, subject, htmlBody, plainBody);
  return { ok: true, provider: sent.provider, sentBy: adminEmail, testimonyUrl: testimonyUrl };
}

// ============================================================================
// 7. ADMIN DIRECT OVERRIDE, RESCHEDULE & CANCEL (GOOGLE CALENDAR + CLIENT & ADMIN EMAIL)
// ============================================================================
/**
 * RUN THIS FUNCTION ONCE in Apps Script Editor (Select 'authorizeCalendarAndMail' -> Run)
 * to grant Google Calendar & Gmail permissions to this Web App!
 */
function authorizeCalendarAndMail() {
  const cal = CalendarApp.getDefaultCalendar();
  const me = Session.getActiveUser().getEmail() || "Authorized Admin";
  const quota = MailApp.getRemainingDailyQuota();
  Logger.log("Authorized Calendar: " + cal.getName() + " | Account: " + me + " | Daily email quota left: " + quota);
  return { ok: true, calendar: cal.getName(), account: me, remainingEmailQuota: quota };
}

function getAdminNotifyEmails() {
  const props = PropertiesService.getScriptProperties();
  const customRaw = props.getProperty("ADMIN_NOTIFY_EMAILS") || "";
  const list = customRaw
    ? customRaw.split(",").map(function (s) { return s.trim(); }).filter(Boolean)
    : ["kingdom.ekklesias.inv@gmail.com"];
  return list;
}

function getCalendarMap() {
  try {
    return JSON.parse(PropertiesService.getScriptProperties().getProperty("KEK_CAL_MAP_JSON") || "{}");
  } catch (_) {
    return {};
  }
}

function saveCalendarMapEntry(bookingRef, eventId) {
  if (!bookingRef || !eventId) return;
  try {
    const map = getCalendarMap();
    map[bookingRef] = eventId;
    // Keep map compact (latest 200 bookings)
    const keys = Object.keys(map);
    if (keys.length > 200) {
      keys.slice(0, keys.length - 200).forEach(function (k) { delete map[k]; });
    }
    PropertiesService.getScriptProperties().setProperty("KEK_CAL_MAP_JSON", JSON.stringify(map));
  } catch (_) {}
}

function getPrimaryBookingCalendar() {
  const calId = PropertiesService.getScriptProperties().getProperty("CALENDAR_ID");
  if (calId) {
    const target = CalendarApp.getCalendarById(calId.trim());
    if (target) return target;
  }
  return CalendarApp.getDefaultCalendar();
}

function findCalendarEventForBooking(bookingRef, oldDateStr, fullName, toEmail) {
  const primaryCal = getPrimaryBookingCalendar();
  const calendars = [primaryCal];
  try {
    CalendarApp.getAllOwnedCalendars().forEach(function (c) {
      if (c.getId() !== primaryCal.getId()) calendars.push(c);
    });
  } catch (_) {}

  // 1. Check saved Event ID map first
  const savedId = bookingRef ? getCalendarMap()[bookingRef] : null;
  if (savedId) {
    for (let i = 0; i < calendars.length; i++) {
      try {
        const byId = calendars[i].getEventById(savedId);
        if (byId) return { cal: calendars[i], event: byId };
      } catch (_) {}
    }
  }

  // 2. Search ±2 days around oldDateStr (or ±14 days from today if oldDateStr missing)
  let searchStart;
  let searchEnd;
  if (oldDateStr && /^\d{4}-\d{2}-\d{2}$/.test(oldDateStr)) {
    const base = new Date(oldDateStr + "T12:00:00+03:00");
    searchStart = new Date(base.getTime() - 2 * 86400 * 1000);
    searchEnd = new Date(base.getTime() + 2 * 86400 * 1000);
  } else {
    const now = new Date();
    searchStart = new Date(now.getTime() - 7 * 86400 * 1000);
    searchEnd = new Date(now.getTime() + 45 * 86400 * 1000);
  }

  const refLower = String(bookingRef || "").toLowerCase();
  const nameLower = String(fullName || "").toLowerCase();
  const emailLower = String(toEmail || "").toLowerCase();

  function scanWindow(winStart, winEnd, refOnly) {
    for (let cIdx = 0; cIdx < calendars.length; cIdx++) {
      const cal = calendars[cIdx];
      let events = [];
      try {
        events = cal.getEvents(winStart, winEnd);
      } catch (_) {
        continue;
      }
      // Pass A: Exact bookingRef match in title or description
      if (refLower) {
        for (let e = 0; e < events.length; e++) {
          const hay = (events[e].getTitle() + " " + events[e].getDescription()).toLowerCase();
          if (hay.indexOf(refLower) !== -1) return { cal: cal, event: events[e] };
        }
      }
      if (refOnly) continue;
      // Pass B: Client email or full name match on a KEK / Courtroom event
      for (let e = 0; e < events.length; e++) {
        const ev = events[e];
        const title = String(ev.getTitle() || "").toLowerCase();
        const desc = String(ev.getDescription() || "").toLowerCase();
        const hay = title + " " + desc;
        let guestHit = false;
        if (emailLower) {
          try {
            guestHit = ev.getGuestList(true).some(function (g) {
              return String(g.getEmail() || "").toLowerCase() === emailLower;
            });
          } catch (_) {}
        }
        const looksLikeKek = hay.indexOf("kek") !== -1 || hay.indexOf("court") !== -1 || hay.indexOf("docket") !== -1;
        if ((guestHit && looksLikeKek) || (emailLower && hay.indexOf(emailLower) !== -1)) {
          return { cal: cal, event: ev };
        }
        if (nameLower && nameLower.length > 3 && looksLikeKek && hay.indexOf(nameLower) !== -1) {
          return { cal: cal, event: ev };
        }
      }
    }
    return null;
  }

  const nearHit = scanWindow(searchStart, searchEnd, false);
  if (nearHit) return nearHit;

  // 3. Fallback wide 90-day search by exact bookingRef (catches bookings already shifted once)
  if (refLower) {
    const now = new Date();
    const wideStart = new Date(now.getTime() - 14 * 86400 * 1000);
    const wideEnd = new Date(now.getTime() + 75 * 86400 * 1000);
    return scanWindow(wideStart, wideEnd, true);
  }
  return null;
}

function syncAppointmentCalendarEvent(opts) {
  if (!opts.startIso || !opts.endIso) {
    return { status: "skipped", reason: "Missing startIso/endIso timestamps." };
  }
  const newStart = new Date(opts.startIso);
  const newEnd = new Date(opts.endIso);
  if (isNaN(newStart.getTime()) || isNaN(newEnd.getTime())) {
    return { status: "skipped", reason: "Invalid start/end timestamp." };
  }

  const calTitle = "[KEK Courts] " + opts.docket + " — " + opts.fullName + (opts.bookingRef ? " (" + opts.bookingRef + ")" : "");
  const calLocation = opts.meetLink || "Kingdom Ekklesias Koinonia (KEK) — Online Courtroom";
  const calDesc = [
    "Kingdom Ekklesias Koinonia (KEK) — 1-on-1 Courtrooms of Heaven Session",
    opts.bookingRef ? "Docket Reference: " + opts.bookingRef : "",
    "Petitioner: " + opts.fullName,
    opts.toEmail ? "Email: " + opts.toEmail : "",
    opts.whatsapp ? "WhatsApp: " + opts.whatsapp : "",
    "Docket: " + opts.docket,
    "Nairobi Time (EAT): " + opts.eatSummary,
    opts.istSummary ? "Jerusalem Time (IST): " + opts.istSummary : "",
    opts.meetLink ? "Join Link: " + opts.meetLink : "",
    opts.reason ? "Admin Note: " + opts.reason : "",
    "KEK Desk WhatsApp: +254 727 953 458"
  ].filter(Boolean).join("\n");

  const existing = opts.isReschedule
    ? findCalendarEventForBooking(opts.bookingRef, opts.oldDate, opts.fullName, opts.toEmail)
    : null;

  if (existing && existing.event) {
    const ev = existing.event;
    ev.setTime(newStart, newEnd);
    ev.setTitle(calTitle);
    ev.setDescription(calDesc);
    ev.setLocation(calLocation);
    if (opts.toEmail && opts.toEmail.indexOf("@") !== -1) {
      try {
        const hasGuest = ev.getGuestList(true).some(function (g) {
          return String(g.getEmail() || "").toLowerCase() === opts.toEmail.toLowerCase();
        });
        if (!hasGuest) ev.addGuest(opts.toEmail);
      } catch (_) {}
    }
    saveCalendarMapEntry(opts.bookingRef, ev.getId());
    return { status: "updated", calendarName: existing.cal.getName(), eventId: ev.getId() };
  }

  const primaryCal = getPrimaryBookingCalendar();
  const createOpts = { description: calDesc, location: calLocation };
  if (opts.toEmail && opts.toEmail.indexOf("@") !== -1) {
    createOpts.guests = opts.toEmail;
    createOpts.sendInvites = true;
  }
  const created = primaryCal.createEvent(calTitle, newStart, newEnd, createOpts);
  saveCalendarMapEntry(opts.bookingRef, created.getId());
  return { status: "created", calendarName: primaryCal.getName(), eventId: created.getId() };
}

function handleSendAppointmentUpdate(body, adminEmail) {
  const mode = String(body.mode || "rescheduled").trim().toLowerCase();
  const isReschedule = mode === "rescheduled";
  const toEmail = String(body.toEmail || "").trim();
  const fullName = String(body.fullName || "Beloved Petitioner").trim();
  const whatsapp = String(body.whatsapp || "").trim();
  const bookingRef = String(body.bookingRef || "").trim();
  const docket = String(body.docket || "Courts of Heaven Legislative Session").trim();
  const oldDate = String(body.oldDate || "").trim();
  const oldTimeEat = String(body.oldTimeEat || "").trim();
  const newDate = String(body.newDate || "").trim();
  const newTimeEat = String(body.newTimeEat || "").trim();
  const startIso = String(body.startIso || "").trim();
  const endIso = String(body.endIso || "").trim();
  const eatSummary = String(body.eatSummary || (newDate + " • " + newTimeEat)).trim();
  const istSummary = String(body.istSummary || "").trim();
  const meetLink = String(body.meetLink || "").trim();
  const reason = String(body.reason || "").trim();
  const gcalUrl = String(body.gcalUrl || "").trim();
  const shouldSendEmail = body.sendEmail !== false;

  // 1. Sync actual Google Calendar event (move existing or create new)
  let calResult = { status: "skipped" };
  try {
    calResult = syncAppointmentCalendarEvent({
      isReschedule: isReschedule,
      bookingRef: bookingRef,
      oldDate: oldDate,
      startIso: startIso,
      endIso: endIso,
      fullName: fullName,
      toEmail: toEmail,
      whatsapp: whatsapp,
      docket: docket,
      eatSummary: eatSummary,
      istSummary: istSummary,
      meetLink: meetLink,
      reason: reason
    });
  } catch (calErr) {
    calResult = {
      status: "error",
      error: String(calErr && calErr.message ? calErr.message : calErr)
    };
  }

  // 2. Send branded email to Client + CC all Admin Desk emails
  let emailSent = false;
  let emailProvider = "";
  let ccAdmins = [];
  let emailError = "";

  if (shouldSendEmail) {
    const adminList = getAdminNotifyEmails();
    const primaryRecipient = (toEmail && toEmail.indexOf("@") !== -1) ? toEmail : adminList[0];

    const subject = (isReschedule
      ? "Updated KEK Courtrooms of Heaven Appointment Schedule"
      : "Confirmed: Direct KEK Courtrooms of Heaven Appointment") + (bookingRef ? " [" + bookingRef + "]" : "");

    const heading = isReschedule
      ? "Your Appointment Time Slot Has Been Updated"
      : "Direct Courtrooms of Heaven Appointment Confirmed";

    const intro = isReschedule
      ? "Your 1-on-1 Courtrooms of Heaven prayer session with Kingdom Ekklesias Koinonia (KEK) has been shifted to a new time slot:"
      : "Your private 1-on-1 Courtrooms of Heaven prayer session has been directly scheduled by the KEK Executive Desk:";

    const htmlBody =
      '<div style="font-family:Montserrat,Arial,sans-serif;max-width:620px;margin:0 auto;background:#f3f6f8;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;">' +
        '<div style="background:linear-gradient(135deg,#0a1a33 0%,#0b6b45 100%);color:#ffffff;padding:24px 28px;border-bottom:4px solid #c99a24;">' +
          '<div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#f0cf65;font-weight:700;">Kingdom Ekklesias Koinonia (KEK)</div>' +
          '<h1 style="font-family:Georgia,serif;margin:6px 0 4px;font-size:21px;color:#ffffff;">' + heading + '</h1>' +
          '<div style="font-size:13px;color:#e6ecf2;">' + escapeHtml(docket) + (bookingRef ? " &bull; Ref: " + escapeHtml(bookingRef) : "") + '</div>' +
        '</div>' +
        '<div style="padding:24px 28px;color:#132235;line-height:1.68;font-size:14px;">' +
          '<p>Shalom <strong>' + escapeHtml(fullName) + '</strong>,</p>' +
          '<p>' + intro + '</p>' +
          (isReschedule && oldDate ? '<div style="background:#fee2e2;border-left:4px solid #dc2626;padding:10px 14px;border-radius:6px;margin-bottom:12px;font-size:13px;color:#7f1d1d;"><strong>Previous Schedule:</strong> ' + escapeHtml(oldDate) + (oldTimeEat ? " &bull; " + escapeHtml(oldTimeEat) : "") + '</div>' : '') +
          '<div style="background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid #0b6b45;border-radius:8px;padding:16px 18px;margin:14px 0;">' +
            '<div><strong>' + (isReschedule ? "NEW " : "") + 'Nairobi Time (EAT):</strong> ' + escapeHtml(eatSummary) + '</div>' +
            (istSummary ? '<div><strong>' + (isReschedule ? "NEW " : "") + 'Jerusalem Time (IST):</strong> ' + escapeHtml(istSummary) + '</div>' : '') +
            '<div><strong>Docket:</strong> ' + escapeHtml(docket) + '</div>' +
            (bookingRef ? '<div><strong>Docket Reference:</strong> ' + escapeHtml(bookingRef) + '</div>' : '') +
            (whatsapp ? '<div><strong>Petitioner WhatsApp:</strong> ' + escapeHtml(whatsapp) + '</div>' : '') +
            (meetLink ? '<div style="margin-top:8px;"><strong>Session Join Link:</strong> <a href="' + escapeHtml(meetLink) + '" style="color:#0b6b45;font-weight:700;">' + escapeHtml(meetLink) + '</a></div>' : '') +
          '</div>' +
          (reason ? '<p><strong>Note from KEK Desk:</strong> ' + escapeHtml(reason) + '</p>' : '') +
          '<div style="margin:18px 0;">' +
            (gcalUrl ? '<a href="' + escapeHtml(gcalUrl) + '" style="display:inline-block;background:#c99a24;color:#0a1a33;font-weight:700;text-decoration:none;padding:11px 18px;border-radius:7px;font-size:13px;margin-right:8px;">📅 Add to Google Calendar</a>' : '') +
            (meetLink ? '<a href="' + escapeHtml(meetLink) + '" style="display:inline-block;background:#0b6b45;color:#ffffff;font-weight:700;text-decoration:none;padding:11px 18px;border-radius:7px;font-size:13px;">🎥 Open Session Link</a>' : '') +
          '</div>' +
          '<p style="font-size:12px;color:#475569;margin-top:20px;">Need to coordinate anything before the session? Reply to this email or WhatsApp our desk at <strong>+254 727 953 458</strong>.<br><strong>Kingdom Ekklesias Koinonia (KEK)</strong> &bull; Nairobi, Kenya</p>' +
        '</div>' +
      '</div>';

    const plainBody =
      "Shalom " + fullName + ",\n\n" +
      heading.toUpperCase() + "\n" +
      (bookingRef ? "Reference: " + bookingRef + "\n" : "") +
      "Docket: " + docket + "\n" +
      (isReschedule && oldDate ? "Previous Schedule: " + oldDate + (oldTimeEat ? " | " + oldTimeEat : "") + "\n" : "") +
      (isReschedule ? "NEW " : "") + "Nairobi (EAT): " + eatSummary + "\n" +
      (istSummary ? (isReschedule ? "NEW " : "") + "Jerusalem (IST): " + istSummary + "\n" : "") +
      (meetLink ? "Join Link: " + meetLink + "\n" : "") +
      (reason ? "Note: " + reason + "\n" : "") +
      (gcalUrl ? "Add to Google Calendar: " + gcalUrl + "\n" : "") +
      "\nKingdom Ekklesias Koinonia (KEK) | WhatsApp: +254 727 953 458";

    try {
      const sent = dispatchMinistryEmail(primaryRecipient, subject, htmlBody, plainBody, adminList);
      emailSent = true;
      emailProvider = sent.provider;
      ccAdmins = sent.cc || [];
    } catch (mailErr) {
      emailError = String(mailErr && mailErr.message ? mailErr.message : mailErr);
    }
  }

  return {
    ok: true,
    mode: mode,
    sentBy: adminEmail,
    emailSent: emailSent,
    provider: emailProvider,
    sentTo: toEmail,
    ccAdmins: ccAdmins,
    emailError: emailError,
    calendarStatus: calResult.status,
    calendarName: calResult.calendarName || "",
    calendarEventId: calResult.eventId || "",
    calendarError: calResult.error || ""
  };
}

function handleCancelAppointment(body, adminEmail) {
  const bookingRef = String(body.bookingRef || "").trim();
  const oldDate = String(body.oldDate || "").trim();
  const fullName = String(body.fullName || "").trim();
  const toEmail = String(body.toEmail || "").trim();
  let calendarStatus = "not_found";
  let calendarError = "";

  try {
    const existing = findCalendarEventForBooking(bookingRef, oldDate, fullName, toEmail);
    if (existing && existing.event) {
      existing.event.deleteEvent();
      calendarStatus = "deleted";
    }
  } catch (err) {
    calendarStatus = "error";
    calendarError = String(err && err.message ? err.message : err);
  }

  return {
    ok: true,
    cancelledBy: adminEmail,
    calendarStatus: calendarStatus,
    calendarError: calendarError
  };
}

// ============================================================================
// 7. JOURNEY OF SONSHIP ACADEMY ENROLLMENT, PROGRESS & SERVER-SIGNED CERTIFICATE SEAL
// ============================================================================
function getOrCreateCertHmacSecret() {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty("KEK_CERT_SECRET") || "";
  if (!secret) {
    secret = "KEK_HMAC_" + Utilities.getUuid().replace(/-/g, "") + "_" + Utilities.getUuid().replace(/-/g, "");
    props.setProperty("KEK_CERT_SECRET", secret);
  }
  return secret;
}

function computeServerCertHmac(certId, kekId, classId, sha256Seal) {
  const secret = getOrCreateCertHmacSecret();
  const msg = [
    String(certId || "").toUpperCase(),
    String(kekId || "").toUpperCase(),
    String(classId || "").toUpperCase(),
    String(sha256Seal || "").toLowerCase()
  ].join("|");
  const sigBytes = Utilities.computeHmacSha256Signature(msg, secret);
  return sigBytes.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? "0" + v : v;
  }).join("");
}

function handleAcademyNotification(body, userCheck) {
  const milestone = String(body.milestone || "enrolled").toLowerCase();
  const holderName = String(body.holder_name || "KEK Citizen").trim();
  const kekId = String(body.kek_id || "").trim();
  const classId = String(body.class_id || "").trim().toUpperCase();
  const classTitle = String(body.class_title || classId).trim();
  const track = String(body.track || "Apostolic Governance").trim();
  const scorePct = Math.round(Number(body.score_pct) || 100);
  const progressPct = Math.round(Number(body.progress_pct) || (milestone === "graduated" ? 100 : 0));
  const certId = String(body.cert_id || "").trim().toUpperCase();
  const sha256Seal = String(body.sha256_seal || "").trim().toLowerCase();

  // Non-admins can only trigger notifications for their own authenticated email
  const targetEmail = userCheck.isAdmin
    ? String(body.to_email || userCheck.email || "").trim()
    : String(userCheck.email || "").trim();

  let serverSignature = "";
  if (milestone === "graduated" && certId && sha256Seal) {
    serverSignature = computeServerCertHmac(certId, kekId, classId, sha256Seal);
  }

  let emailSent = false;
  let emailError = "";
  if (targetEmail && targetEmail.indexOf("@") !== -1) {
    const verifyUrl = certId
      ? KEK_SITE_BASE + "/verify/?cert=" + encodeURIComponent(certId)
      : KEK_SITE_BASE + "/portal.html";

    let subject = "Enrolled: " + classId + " — " + classTitle + " | KEK Journey of Sonship Academy";
    let heading = "Welcome to Journey of Sonship Academy";
    let lead = "Your enrollment in <strong>" + escapeHtml(classId + " — " + classTitle) + "</strong> is active. You can begin studying your modules and completing mastery checks inside the KEK Portal.";

    if (milestone === "applied") {
      subject = "Application Received: " + classId + " | KEK Journey of Sonship Academy";
      heading = "Cohort Application Received";
      lead = "Your application for <strong>" + escapeHtml(classId + " — " + classTitle) + "</strong> has been logged under Citizen ID <strong>" + escapeHtml(kekId) + "</strong>.";
    } else if (milestone === "progress") {
      subject = "Progress Report (" + progressPct + "%): " + classId + " | KEK Journey of Sonship Academy";
      heading = "Academic Progress Milestone Reached (" + progressPct + "%)";
      lead = "Well done! You have reached <strong>" + progressPct + "% completion</strong> (Mastery Average: <strong>" + scorePct + "%</strong>) in <strong>" + escapeHtml(classId + " — " + classTitle) + "</strong>. Complete the remaining modules to receive your encrypted KEK Certificate.";
    } else if (milestone === "graduated") {
      subject = "Official KEK Certificate Issued [" + certId + "] — " + classId;
      heading = "Congratulations! Official KEK Certificate Issued";
      lead = "You have completed <strong>100%</strong> of <strong>" + escapeHtml(classId + " — " + classTitle) + "</strong> with a mastery score of <strong>" + scorePct + "%</strong>. Your official encrypted KEK Certificate has been sealed in the registry.";
    }

    const htmlBody =
      '<div style="font-family:Montserrat,Arial,sans-serif;max-width:620px;margin:0 auto;background:#f3f6f8;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;">' +
        '<div style="background:linear-gradient(135deg,#0a1a33 0%,#0b6b45 100%);color:#ffffff;padding:22px 26px;border-bottom:4px solid #c99a24;">' +
          '<div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#f0cf65;font-weight:700;">Kingdom Ekklesias Koinonia &bull; Journey of Sonship Academy</div>' +
          '<h1 style="font-family:Georgia,serif;margin:6px 0 2px;font-size:20px;color:#ffffff;">' + heading + '</h1>' +
        '</div>' +
        '<div style="padding:22px 26px;color:#132235;line-height:1.65;font-size:14px;">' +
          '<p>Shalom <strong>' + escapeHtml(holderName) + '</strong> (' + escapeHtml(kekId) + '),</p>' +
          '<p>' + lead + '</p>' +
          (certId ? '<div style="background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid #0b6b45;border-radius:8px;padding:14px 16px;margin:14px 0;">' +
            '<div><strong>Certificate Number:</strong> ' + escapeHtml(certId) + '</div>' +
            '<div><strong>Track:</strong> ' + escapeHtml(track) + '</div>' +
            '<div><strong>SHA-256 Cryptographic Seal:</strong> <code style="font-size:11px;">' + escapeHtml(sha256Seal) + '</code></div>' +
          '</div>' : '') +
          '<div style="margin:18px 0;">' +
            '<a href="' + escapeHtml(verifyUrl) + '" style="display:inline-block;background:#c99a24;color:#0a1a33;font-weight:700;text-decoration:none;padding:11px 18px;border-radius:7px;font-size:13px;">' +
              (certId ? "🔐 View &amp; Verify Official Certificate" : "📚 Open Journey of Sonship Academy Classroom") +
            '</a>' +
          '</div>' +
          '<p style="font-size:12px;color:#475569;margin-top:18px;">Kingdom Ekklesias Koinonia (KEK) &bull; Nairobi, Kenya &bull; WhatsApp: +254 727 953 458</p>' +
        '</div>' +
      '</div>';

    const plainBody = "Shalom " + holderName + " (" + kekId + "),\n\n" + heading + "\nCourse: " + classId + " - " + classTitle + (certId ? "\nCertificate ID: " + certId + "\nVerify Online: " + verifyUrl : "\nClassroom: " + KEK_SITE_BASE + "/portal.html");

    try {
      dispatchMinistryEmail(targetEmail, subject, htmlBody, plainBody, milestone === "graduated" ? getAdminNotifyRecipients() : []);
      emailSent = true;
    } catch (err) {
      emailError = String(err && err.message ? err.message : err);
    }
  }

  return {
    ok: true,
    milestone: milestone,
    emailSent: emailSent,
    emailError: emailError,
    server_signature: serverSignature
  };
}
