/**
 * Kingdom Ekklesias Koinonia (KEK) — Journey of Sonship Academy & Cryptographic Certificate Engine
 * Provides:
 *  1. Data-driven curriculum loader (data/academy-curriculum.json + Firestore classes_catalog merge)
 *  2. AES-GCM 256-bit Encrypted Certificate Token + Canonical SHA-256 Integrity Seal (Web Crypto API)
 *  3. High-resolution Canvas PNG & Printable Official KEK Certificate with Scannable Verification QR
 *  4. Printable Student Academic Progress Transcript
 */
(function () {
  if (window.KEKAcademy) return;

  const CERT_VERIFY_BASE = "https://kingdomekklesiaskoinonia.org/verify/";
  // Public domain salt for deterministic AES-GCM verification token derivation across /portal.html & /verify/
  // Tamper prevention is enforced by Firestore Security Rules on kek_certificates (non-admins cannot forge
  // or edit records without an authenticated 100%-complete, >=80%-quiz enrollment) + optional Apps Script HMAC.
  const KEK_CIPHER_PASSPHRASE = "KEK-EKKLESIAS-ACADEMY-SEAL-V1-NAIROBI-JERUSALEM";

  function toBase64Url(bytes) {
    let bin = "";
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function fromBase64Url(str) {
    const clean = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
    const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function buildCanonicalCertString(rec) {
    return [
      "KEK-CERT-V1",
      String(rec.cert_id || "").trim().toUpperCase(),
      String(rec.kek_id || "").trim().toUpperCase(),
      String(rec.holder_name || "").trim(),
      String(rec.class_id || "").trim().toUpperCase(),
      String(rec.class_title || "").trim(),
      String(rec.issued_at_iso || "").trim().slice(0, 10),
      String(Math.round(Number(rec.score_pct) || 100))
    ].join("|");
  }

  async function computeSha256Seal(rec) {
    const canonical = buildCanonicalCertString(rec);
    const bytes = new TextEncoder().encode(canonical);
    const hashBuf = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  async function deriveAesKey() {
    const enc = new TextEncoder();
    const keyMat = await crypto.subtle.importKey(
      "raw",
      enc.encode(KEK_CIPHER_PASSPHRASE),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: enc.encode("KINGDOM-EKKLESIAS-KOINONIA-2026"),
        iterations: 25000,
        hash: "SHA-256"
      },
      keyMat,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encryptCertPayload(rec) {
    const key = await deriveAesKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const compact = JSON.stringify({
      c: String(rec.cert_id || "").trim().toUpperCase(),
      k: String(rec.kek_id || "").trim().toUpperCase(),
      n: String(rec.holder_name || "").trim(),
      i: String(rec.class_id || "").trim().toUpperCase(),
      d: String(rec.issued_at_iso || "").trim().slice(0, 10),
      s: Math.round(Number(rec.score_pct) || 100)
    });
    const ct = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(compact)
    );
    const combined = new Uint8Array(iv.length + ct.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(ct), iv.length);
    return toBase64Url(combined);
  }

  async function decryptCertPayload(cipherToken) {
    if (!cipherToken) return null;
    try {
      const raw = fromBase64Url(cipherToken);
      if (raw.length < 28) return null;
      const iv = raw.slice(0, 12);
      const ct = raw.slice(12);
      const key = await deriveAesKey();
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
      return JSON.parse(new TextDecoder().decode(pt));
    } catch (_) {
      return null;
    }
  }

  function generateCertificateId(classId) {
    const year = new Date().getFullYear();
    const cleanCourse = String(classId || "KEK101")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .replace(/^KEK/, "") || "101";
    const rnd = new Uint8Array(3);
    crypto.getRandomValues(rnd);
    const hex = Array.from(rnd).map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    return `KEK-CERT-${year}-${cleanCourse}-${hex}`;
  }

  function buildVerifyUrl(certId, sealPrefix) {
    const id = encodeURIComponent(String(certId || "").trim().toUpperCase());
    const sp = sealPrefix ? `&seal=${encodeURIComponent(String(sealPrefix).slice(0, 16))}` : "";
    return `${CERT_VERIFY_BASE}?cert=${id}${sp}`;
  }

  async function verifyCertificateRecord(docData, querySealPrefix = "") {
    if (!docData || !docData.cert_id) {
      return { valid: false, reason: "Certificate record not found in official KEK Ledger." };
    }
    if (String(docData.status || "").toLowerCase() === "revoked") {
      return {
        valid: false,
        revoked: true,
        reason: docData.revoked_reason || "This certificate was revoked by the KEK Executive Desk."
      };
    }
    const expectedSeal = await computeSha256Seal(docData);
    const storedSeal = String(docData.sha256_seal || "").toLowerCase();
    const sealMatches = Boolean(storedSeal && storedSeal === expectedSeal);
    if (!sealMatches) {
      return { valid: false, reason: "Cryptographic SHA-256 seal mismatch (record integrity check failed)." };
    }
    if (querySealPrefix && !storedSeal.startsWith(String(querySealPrefix).toLowerCase())) {
      return { valid: false, reason: "QR seal prefix does not match official KEK Ledger fingerprint." };
    }
    let decrypted = null;
    if (docData.encrypted_payload) {
      decrypted = await decryptCertPayload(docData.encrypted_payload);
      if (!decrypted || decrypted.c !== String(docData.cert_id).toUpperCase() || decrypted.k !== String(docData.kek_id).toUpperCase()) {
        return { valid: false, reason: "Encrypted AES-GCM certificate seal failed authentication." };
      }
    }
    return {
      valid: true,
      sha256_seal: expectedSeal,
      decrypted,
      serverSigned: Boolean(docData.server_signature)
    };
  }

  let cachedProgramMeta = {
    program_title: "Combined 1-Year Master Curriculum: Quarterly Milestone & Master Decree Edition",
    program_subtitle: "A 52-Week Academic Syllabus & Operational Blueprint for Kingdom Governance • Four 13-Week Academic Quarters",
    session_template: [],
    master_decrees: []
  };

  async function loadMergedCurriculum(rootPrefix = "./", firestoreCourses = []) {
    let baseCourses = [];
    try {
      const res = await fetch(`${rootPrefix}data/academy-curriculum.json`, { cache: "no-cache" });
      if (res.ok) {
        const data = await res.json();
        baseCourses = Array.isArray(data.courses) ? data.courses : [];
        cachedProgramMeta = {
          program_title: data.program_title || cachedProgramMeta.program_title,
          program_subtitle: data.program_subtitle || cachedProgramMeta.program_subtitle,
          session_template: Array.isArray(data.session_template) ? data.session_template : [],
          master_decrees: Array.isArray(data.master_decrees) ? data.master_decrees : []
        };
      }
    } catch (_) {}

    const byId = new Map();
    baseCourses.forEach((c) => {
      if (c && c.class_id) byId.set(String(c.class_id).toUpperCase(), { ...c });
    });

    (firestoreCourses || []).forEach((fc) => {
      if (!fc || !fc.class_id) return;
      if (String(fc.status || "active").toLowerCase() === "archived") {
        byId.delete(String(fc.class_id).toUpperCase());
        return;
      }
      const key = String(fc.class_id).toUpperCase();
      const existing = byId.get(key) || {};
      const mergedModules = Array.isArray(fc.modules) && fc.modules.length > 0
        ? fc.modules
        : (Array.isArray(existing.modules) && existing.modules.length > 0
            ? existing.modules
            : [
                {
                  id: "m1",
                  title: `Module 1: ${fc.title || key} — Core Foundations`,
                  summary: fc.description || "Study the assigned KEK materials and complete the mastery check.",
                  scripture: "Hebrews 12:22–24 • Job 22:28 • Exodus 25:40",
                  video_url: "https://youtu.be/DNvJuzzAXJ0",
                  pdf_url: fc.drive_url || "resources/",
                  lesson_notes: fc.description || "Complete the study resource and affirm your Kingdom governance alignment below.",
                  quiz: [
                    {
                      q: "Have you carefully studied the assigned KEK teaching, scriptures, and course materials for this module?",
                      "options": [
                        "Yes — I have completed the study and am ready to apply these principles",
                        "Not yet"
                      ],
                      answer_index: 0
                    }
                  ]
                }
              ]);
      byId.set(key, {
        ...existing,
        ...fc,
        class_id: key,
        pass_score_pct: Number(fc.pass_score_pct || existing.pass_score_pct || 80),
        auto_approve: fc.requires_approval === true ? false : (fc.auto_approve !== false),
        certificate_enabled: fc.certificate_enabled !== false,
        modules: mergedModules
      });
    });

    return Array.from(byId.values());
  }

  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text || "").split(/\s+/);
    let line = "";
    let curY = y;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + " ";
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, curY);
        line = words[n] + " ";
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line.trim()) ctx.fillText(line.trim(), x, curY);
    return curY;
  }

  async function generateQrDataUrl(urlText, px = 200) {
    if (typeof window.QRCode === "undefined") return "";
    return new Promise((resolve) => {
      const box = document.createElement("div");
      box.style.cssText = "position:fixed;left:-9999px;top:-9999px;";
      document.body.appendChild(box);
      try {
        new window.QRCode(box, {
          text: urlText,
          width: px,
          height: px,
          colorDark: "#0a1a33",
          colorLight: "#ffffff",
          correctLevel: window.QRCode.CorrectLevel.M
        });
        setTimeout(() => {
          const canvas = box.querySelector("canvas");
          const img = box.querySelector("img");
          const dataUrl = canvas ? canvas.toDataURL("image/png") : (img ? img.src : "");
          box.remove();
          resolve(dataUrl || "");
        }, 120);
      } catch (_) {
        box.remove();
        resolve("");
      }
    });
  }

  function loadImg(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  async function downloadCertificatePng(cert, rootPrefix = "./") {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1130;
    const ctx = canvas.getContext("2d");

    // Deep Royal Navy + Emerald background
    const bg = ctx.createLinearGradient(0, 0, 1600, 1130);
    bg.addColorStop(0, "#061124");
    bg.addColorStop(0.5, "#0a1f3c");
    bg.addColorStop(1, "#072e27");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1600, 1130);

    // Parchment inner sheet
    ctx.fillStyle = "#fdfbf5";
    ctx.fillRect(54, 54, 1492, 1022);

    // Ornamental Royal Gold & Emerald borders
    ctx.strokeStyle = "#c99a24";
    ctx.lineWidth = 8;
    ctx.strokeRect(72, 72, 1456, 986);
    ctx.strokeStyle = "#0b6b45";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(88, 88, 1424, 954);

    // Emblem at top center
    const emblem = await loadImg(`${rootPrefix}kek-emblem.png`);
    if (emblem) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(800, 168, 52, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(emblem, 748, 116, 104, 104);
      ctx.restore();
      ctx.strokeStyle = "#c99a24";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(800, 168, 53, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#0b6b45";
    ctx.font = "700 22px 'Cinzel', Georgia, serif";
    ctx.fillText("KINGDOM EKKLESIAS KOINONIA (KEK) • JOURNEY OF SONSHIP ACADEMY", 800, 260);

    ctx.fillStyle = "#0a1a33";
    ctx.font = "800 48px 'Cinzel', Georgia, serif";
    ctx.fillText("CERTIFICATE OF COMPLETION & COMMISSIONING", 800, 322);

    ctx.fillStyle = "#445566";
    ctx.font = "500 21px 'Montserrat', Arial, sans-serif";
    ctx.fillText("This officially certifies and attests before the Assembly that", 800, 384);

    // Holder Name
    ctx.fillStyle = "#0a1a33";
    ctx.font = "800 54px 'Cinzel', Georgia, serif";
    ctx.fillText(String(cert.holder_name || "KEK Citizen"), 800, 462);

    // Gold divider under name
    ctx.strokeStyle = "#c99a24";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(410, 484);
    ctx.lineTo(1190, 484);
    ctx.stroke();

    ctx.fillStyle = "#8a6508";
    ctx.font = "700 20px 'Montserrat', Arial, sans-serif";
    ctx.fillText(`Official KEK Citizen ID: ${cert.kek_id || "—"}`, 800, 520);

    ctx.fillStyle = "#334155";
    ctx.font = "500 22px 'Montserrat', Arial, sans-serif";
    ctx.fillText("has faithfully completed all prescribed modules and mastery assessments in", 800, 574);

    ctx.fillStyle = "#0b6b45";
    ctx.font = "800 34px 'Cinzel', Georgia, serif";
    wrapCanvasText(ctx, `${cert.class_id} — ${cert.class_title}`, 800, 628, 1220, 42);

    ctx.fillStyle = "#445566";
    ctx.font = "600 20px 'Montserrat', Arial, sans-serif";
    const issuedDate = String(cert.issued_at_iso || "").slice(0, 10) || new Date().toISOString().slice(0, 10);
    ctx.fillText(
      `Track: ${cert.track || "Apostolic Governance"}   •   Mastery Score: ${Math.round(Number(cert.score_pct) || 100)}%   •   Issued: ${issuedDate}`,
      800,
      716
    );

    // Signature Left
    ctx.textAlign = "left";
    ctx.strokeStyle = "#0a1a33";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, 895);
    ctx.lineTo(570, 895);
    ctx.stroke();
    ctx.fillStyle = "#0a1a33";
    ctx.font = "italic 700 27px Georgia, serif";
    ctx.fillText("Apostle Elizaphan Kamau Mwangi", 155, 880);
    ctx.font = "700 17px 'Montserrat', Arial, sans-serif";
    ctx.fillText("Founder & Senior Apostle — Kingdom Ekklesias Koinonia", 150, 924);
    ctx.fillStyle = "#64748b";
    ctx.font = "500 15px 'Montserrat', Arial, sans-serif";
    ctx.fillText("Nairobi, Kenya • Seated in Heavenly Places, Building on Earth", 150, 950);

    // Verification Metadata Center/Right + QR Code
    const verifyUrl = buildVerifyUrl(cert.cert_id, cert.sha256_seal);
    const qrUrl = await generateQrDataUrl(verifyUrl, 180);
    if (qrUrl) {
      const qrImg = await loadImg(qrUrl);
      if (qrImg) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(1284, 774, 176, 176);
        ctx.strokeStyle = "#c99a24";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(1284, 774, 176, 176);
        ctx.drawImage(qrImg, 1292, 782, 160, 160);
      }
    }

    ctx.textAlign = "right";
    ctx.fillStyle = "#0a1a33";
    ctx.font = "800 18px 'Montserrat', Arial, sans-serif";
    ctx.fillText(`Certificate No: ${cert.cert_id}`, 1260, 835);
    ctx.fillStyle = "#0b6b45";
    ctx.font = "700 15px 'Montserrat', Arial, sans-serif";
    ctx.fillText(`Verify Online: kingdomekklesiaskoinonia.org/verify/`, 1260, 865);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 13px monospace";
    ctx.fillText(`SHA-256 Seal: ${String(cert.sha256_seal || "").slice(0, 32)}...`, 1260, 895);
    ctx.fillText(`Status: OFFICIALENCRYPTED & VERIFIABLE KEK RECORD`, 1260, 920);

    const link = document.createElement("a");
    link.download = `${cert.cert_id}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function openPrintableCertificate(cert) {
    const verifyUrl = buildVerifyUrl(cert.cert_id, cert.sha256_seal);
    const issuedDate = String(cert.issued_at_iso || "").slice(0, 10);
    const w = window.open("", "_blank", "noopener");
    if (!w) {
      alert("Please allow popups to print/save PDF, or use 'Download PNG Certificate'.");
      return;
    }
    w.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escHtml(cert.cert_id)} — Official KEK Certificate</title>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&family=Montserrat:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  @page { size: A4 landscape; margin: 10mm; }
  body { margin: 0; padding: 20px; background: #0a1a33; font-family: 'Montserrat', sans-serif; color: #0a1a33; }
  .sheet { max-width: 1020px; margin: 0 auto; background: #fdfbf5; border: 8px solid #c99a24; outline: 3px solid #0b6b45; outline-offset: -16px; padding: 44px 52px; text-align: center; box-sizing: border-box; }
  .kicker { color: #0b6b45; font-family: 'Cinzel', serif; font-weight: 700; font-size: 14px; letter-spacing: 1.5px; }
  h1 { font-family: 'Cinzel', serif; font-size: 30px; margin: 10px 0 18px; color: #0a1a33; }
  .name { font-family: 'Cinzel', serif; font-size: 36px; font-weight: 800; border-bottom: 2.5px solid #c99a24; display: inline-block; padding: 0 36px 6px; margin: 10px 0 8px; }
  .course { font-family: 'Cinzel', serif; font-size: 22px; color: #0b6b45; font-weight: 700; margin: 12px 0 8px; }
  .meta { font-size: 13.5px; color: #334155; margin: 8px 0 26px; }
  .foot { display: flex; justify-content: space-between; align-items: flex-end; text-align: left; margin-top: 32px; gap: 24px; border-top: 1px solid #e2e8f0; padding-top: 20px; }
  .sig { font-family: Georgia, serif; font-style: italic; font-size: 20px; font-weight: 700; border-bottom: 1.5px solid #0a1a33; padding-bottom: 4px; margin-bottom: 6px; }
  .hash { font-family: monospace; font-size: 11px; color: #475569; word-break: break-all; max-width: 430px; }
  .noprint { text-align: center; margin-bottom: 14px; }
  .noprint button { background: #e0b742; color: #0a1a33; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 800; cursor: pointer; font-size: 14px; }
  @media print { body { background: #fff; padding: 0; } .noprint { display: none; } }
</style>
</head>
<body>
  <div class="noprint"><button onclick="window.print()">🖨️ Print / Save as Official PDF</button></div>
  <div class="sheet">
    <div class="kicker">KINGDOM EKKLESIAS KOINONIA (KEK) &bull; JOURNEY OF SONSHIP ACADEMY</div>
    <h1>Certificate of Completion &amp; Commissioning</h1>
    <div style="font-size:14px;color:#475569;">This officially certifies before the Assembly that</div>
    <div><span class="name">${escHtml(cert.holder_name)}</span></div>
    <div style="font-size:13px;font-weight:700;color:#8a6508;">KEK Citizen ID: ${escHtml(cert.kek_id)}</div>
    <div style="font-size:14px;color:#334155;margin-top:12px;">has successfully completed all modules and mastery assessments for</div>
    <div class="course">${escHtml(cert.class_id)} &mdash; ${escHtml(cert.class_title)}</div>
    <div class="meta">Track: <strong>${escHtml(cert.track || "Apostolic Governance")}</strong> &bull; Mastery Score: <strong>${Math.round(Number(cert.score_pct) || 100)}%</strong> &bull; Date Issued: <strong>${escHtml(issuedDate)}</strong></div>
    <div class="foot">
      <div>
        <div class="sig">Apostle Elizaphan Kamau Mwangi</div>
        <div style="font-size:12.5px;font-weight:700;">Founder &amp; Senior Apostle — Kingdom Ekklesias Koinonia</div>
        <div style="font-size:11.5px;color:#64748b;">Nairobi, Kenya &bull; kingdomekklesiaskoinonia.org</div>
      </div>
      <div>
        <div style="font-size:13px;font-weight:800;color:#0a1a33;">Certificate ID: ${escHtml(cert.cert_id)}</div>
        <div style="font-size:12px;color:#0b6b45;font-weight:700;margin:3px 0;">Public Verification: <a href="${escHtml(verifyUrl)}" style="color:#0b6b45;">${escHtml(verifyUrl)}</a></div>
        <div class="hash">Cryptographic SHA-256 Seal: ${escHtml(cert.sha256_seal)}</div>
      </div>
    </div>
  </div>
</body>
</html>`);
    w.document.close();
  }

  function openPrintableProgressReport(course, enrollment, profile) {
    const w = window.open("", "_blank", "noopener");
    if (!w) {
      alert("Please allow popups to print/download your Progress Report.");
      return;
    }
    const mods = Array.isArray(course.modules) ? course.modules : [];
    const doneSet = new Set(Array.isArray(enrollment.completed_modules) ? enrollment.completed_modules : []);
    const scores = enrollment.module_scores || {};
    const refl = enrollment.module_reflections || {};
    const pct = Math.round(Number(enrollment.progress_pct) || 0);
    const avg = Math.round(Number(enrollment.quiz_score_pct) || 0);

    w.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>KEK Progress Report — ${escHtml(profile.kek_id || "")} — ${escHtml(course.class_id)}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; max-width: 820px; margin: 24px auto; padding: 0 20px; color: #132235; line-height: 1.55; }
  .head { background: #0a1a33; color: #fff; padding: 22px 26px; border-bottom: 4px solid #c99a24; border-radius: 10px 10px 0 0; }
  .head h1 { margin: 4px 0; font-size: 21px; color: #f0cf65; }
  .box { border: 1px solid #cbd5e1; border-top: none; padding: 22px 26px; border-radius: 0 0 10px 10px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; }
  .btn { background: #c99a24; color: #0a1a33; border: none; padding: 9px 18px; border-radius: 7px; font-weight: 700; cursor: pointer; margin-bottom: 14px; }
  @media print { .noprint { display: none; } }
</style>
</head>
<body>
  <div class="noprint"><button class="btn" onclick="window.print()">🖨️ Print / Save Progress Transcript (PDF)</button></div>
  <div class="head">
    <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;">Kingdom Ekklesias Koinonia (KEK) &bull; Journey of Sonship Academy</div>
    <h1>Official Student Academic Progress Report</h1>
    <div style="font-size:13px;color:#cbd5e1;">Generated: ${escHtml(new Date().toISOString().replace("T", " ").slice(0, 19))} UTC</div>
  </div>
  <div class="box">
    <p><strong>Student Name:</strong> ${escHtml(enrollment.full_name || profile.full_name || "KEK Citizen")}<br>
       <strong>KEK Citizen ID:</strong> ${escHtml(enrollment.kek_id || profile.kek_id || "—")}<br>
       <strong>Course:</strong> ${escHtml(course.class_id)} — ${escHtml(course.title)} (${escHtml(course.track || "")})<br>
       <strong>Enrollment Status:</strong> ${escHtml(enrollment.status || "Enrolled")} &bull;
       <strong>Completion Progress:</strong> ${pct}% (${doneSet.size} of ${mods.length} modules) &bull;
       <strong>Mastery Quiz Average:</strong> ${avg}%
       ${enrollment.cert_id ? `<br><strong>Issued Certificate ID:</strong> ${escHtml(enrollment.cert_id)} (Verify at https://kingdomekklesiaskoinonia.org/verify/?cert=${encodeURIComponent(enrollment.cert_id)})` : ""}
    </p>
        <table>
      <thead><tr><th>Week &amp; Session</th><th>Module Block</th><th>Status</th><th>Mastery Score</th><th>Case File / Session Decree Note</th></tr></thead>
      <tbody>
        ${mods.map((m, i) => `
          <tr>
            <td><strong>${escHtml(m.title)}</strong>${m.session_decree ? `<br><small><em>Decree:</em> ${escHtml(m.session_decree)}</small>` : ""}</td>
            <td><small>${escHtml(m.module_group || course.track || "—")}</small></td>
            <td>${doneSet.has(m.id) ? "✅ Completed" : "⏳ Pending"}</td>
            <td>${scores[m.id] !== undefined ? `${Math.round(Number(scores[m.id]))}%` : "—"}</td>
            <td>${escHtml(refl[m.id] || "—")}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  </div>
</body>
</html>`);
    w.document.close();
  }

  window.KEKAcademy = {
    CERT_VERIFY_BASE,
    getProgramMeta: () => cachedProgramMeta,
    buildCanonicalCertString,
    computeSha256Seal,
    encryptCertPayload,
    decryptCertPayload,
    generateCertificateId,
    buildVerifyUrl,
    verifyCertificateRecord,
    loadMergedCurriculum,
    downloadCertificatePng,
    openPrintableCertificate,
    openPrintableProgressReport
  };
})();
