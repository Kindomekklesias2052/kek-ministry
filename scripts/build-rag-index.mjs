#!/usr/bin/env node
/**
 * Build script: Extracts exact page counts, file sizes, and clean cited text chunks
 * from all 10 KEK Ministry PDFs into assets/kek-knowledge.json (<120 KB).
 * Zero npm dependencies — uses Python's pypdf (pre-installed) cleanly.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const PDF_CATALOG = [
  {
    file: "Threshold_of_5787_KEK_Royal_Summons.pdf",
    title: "Kingdom Legislation Newsletter: The Threshold of 5787",
    category: "goshen",
    summary: "Prophetic summons and governance alignment brief for Hebrew Year 5787 and territorial Ekklesias."
  },
  {
    file: "kek_organizational_profile.pdf",
    title: "KEK Official Organizational & Governance Profile",
    category: "goshen",
    summary: "Foundational apostolic identity, leadership mandate, and transition from fellowship to Koinonia."
  },
  {
    file: "heavenly_governance_legislation.pdf",
    title: "Heavenly Governance & Legislation Blueprint",
    category: "courtroom",
    summary: "Administrative and judicial framework for enacting binding decrees, petitions, and legal standings in the Councils of Heaven."
  },
  {
    file: "courtroom-petition-handbook.pdf",
    title: "The Heavenly Courtroom Petition Handbook",
    category: "courtroom",
    summary: "Judicial manual containing step-by-step courtroom petitions for Melchizedek entry, legal cleansing, and destiny realization."
  },
  {
    file: "Legislation_in_the_Courts_of_Heaven.pdf",
    title: "Legislation in the Courts of Heaven Teaching",
    category: "courtroom",
    summary: "Teaching manual on Ekklesia governance, binding and loosing protocols, and activating divine decrees on Earth."
  },
  {
    file: "Aaron_and_Hur_Partner_Coverage.pdf",
    title: "Aaron & Hur Partner Coverage & Enrollment",
    category: "goshen",
    summary: "Comprehensive overview of intercessory coverage tiers, daily watches, and partner intake guidelines."
  },
  {
    file: "national_legislative_protocols_brief.pdf",
    title: "Goshen Cities National Legislative Protocols Brief",
    category: "goshen",
    summary: "Strategic brief detailing national realignment protocols, the Goshen ecosystem model, and Gen Z governance restoration."
  },
  {
    file: "Courts_of_Heaven_Financial_Decree.pdf",
    title: "Courts of Heaven Financial Decree",
    category: "financial",
    summary: "The Corporate Identification Repentance, Financial Legal Cleansing, Co-Heirship Inheritance, and Abundance Authorization Decree."
  },
  {
    file: "Legislative_Blueprint_Debt_Discharge.pdf",
    title: "Legislative Blueprint: Economy of the Courts of Heaven & Debt Discharge",
    category: "financial",
    summary: "Judicial framework for confronting spiritual servitude, blood settlement for debt cancellation, and transferring assets under Melchizedek jurisdiction."
  },
  {
    file: "Legislative_Decree_Alignment_Four_Winds_&_Elements.pdf",
    title: "Legislative Decree: Alignment of the Four Winds, Elementals, and Destiny",
    category: "courtroom",
    summary: "Magistrate decree cleansing physical vessels, commanding the Four Winds, and aligning creation with your pre-written destiny scroll."
  }
];

const pyExtractor = `
import json, sys, os
from pypdf import PdfReader

root = sys.argv[1]
files = json.loads(sys.argv[2])
out = []
for f in files:
    p = os.path.join(root, f)
    if not os.path.exists(p):
        out.append({"file": f, "missing": True, "pages": [], "sizeBytes": 0})
        continue
    reader = PdfReader(p)
    pages = []
    for idx, page in enumerate(reader.pages):
        txt = (page.extract_text() or "").strip()
        pages.append({"page": idx + 1, "text": txt})
    out.append({
        "file": f,
        "missing": False,
        "pageCount": len(reader.pages),
        "sizeBytes": os.path.getsize(p),
        "pages": pages
    })
print(json.dumps(out, ensure_ascii=False))
`;

function cleanText(raw) {
  return String(raw || "")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\r?\n\s*\r?\n+/g, "\n")
    .replace(/\s+/g, " ")
    .trim();
}

function chunkText(text, maxChars = 700, overlap = 80) {
  if (!text) return [];
  if (text.length <= maxChars) return [text];
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(text.length, start + maxChars);
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf(". ", end);
      if (lastPeriod > start + maxChars * 0.55) {
        end = lastPeriod + 1;
      } else {
        const lastSpace = text.lastIndexOf(" ", end);
        if (lastSpace > start + maxChars * 0.6) end = lastSpace;
      }
    }
    const piece = text.slice(start, end).trim();
    if (piece.length > 35) chunks.push(piece);
    if (end >= text.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}

const rawJson = execFileSync(
  "python",
  ["-c", pyExtractor, ROOT, JSON.stringify(PDF_CATALOG.map((d) => d.file))],
  { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 }
);

const extracted = JSON.parse(rawJson);
const documents = [];
const chunks = [];

for (const meta of PDF_CATALOG) {
  const item = extracted.find((x) => x.file === meta.file);
  if (!item || item.missing) {
    console.warn(`WARNING: Missing PDF ${meta.file}`);
    continue;
  }

  const pdfUrl = encodeURI(meta.file);
  const sizeKb = Number((item.sizeBytes / 1024).toFixed(1));
  let docChunkCount = 0;

  for (const pg of item.pages) {
    const cleaned = cleanText(pg.text);
    const pieces = chunkText(cleaned, 720, 70);
    pieces.forEach((piece, idx) => {
      chunks.push({
        id: `${meta.file.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-p${pg.page}-${idx + 1}`,
        sourceType: "repo_pdf",
        scope: "public",
        docTitle: meta.title,
        category: meta.category,
        pdfFile: meta.file,
        pdfUrl,
        page: pg.page,
        text: piece
      });
      docChunkCount++;
    });
  }

  // Fallback summary chunk if a PDF was image-only / sparse text
  if (docChunkCount === 0) {
    chunks.push({
      id: `${meta.file.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-summary`,
      sourceType: "repo_pdf",
      scope: "public",
      docTitle: meta.title,
      category: meta.category,
      pdfFile: meta.file,
      pdfUrl,
      page: 1,
      text: `${meta.title}. ${meta.summary}`
    });
    docChunkCount = 1;
  }

  documents.push({
    file: meta.file,
    url: pdfUrl,
    title: meta.title,
    category: meta.category,
    summary: meta.summary,
    pageCount: item.pageCount,
    sizeKb,
    chunkCount: docChunkCount
  });
}

const payload = {
  version: "1.0.0",
  generated_at_iso: new Date().toISOString(),
  source: "Kingdom Ekklesias Koinonia (KEK) 10 Foundational PDFs",
  totalDocuments: documents.length,
  totalChunks: chunks.length,
  documents,
  chunks
};

const outDir = path.join(ROOT, "assets");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "kek-knowledge.json");
const serialized = JSON.stringify(payload);
fs.writeFileSync(outPath, serialized, "utf8");

const outKb = (Buffer.byteLength(serialized, "utf8") / 1024).toFixed(1);
console.log(`Built ${outPath}`);
console.log(`Documents: ${documents.length} | Chunks: ${chunks.length} | Size: ${outKb} KB`);
documents.forEach((d) => {
  console.log(` - ${d.file}: ${d.pageCount} pages, ${d.sizeKb} KB, ${d.chunkCount} chunks`);
});
