#!/usr/bin/env node
/**
 * Automated crawlability & SEO verifier for Kingdom Ekklesias Koinonia (KEK).
 * Spins up an ephemeral local static server mimicking GitHub Pages behavior
 * (directory -> 301 trailing slash, exact MIME types, custom 404.html) and
 * checks all public routes, root SEO files, redirect stubs, JSON-LD, and
 * raw no-JS crawlable links.
 *
 * Usage: node scripts/verify-crawl.mjs
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf"
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
      let fullPath = path.join(REPO_ROOT, safePath);

      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
        if (!reqPath.endsWith("/")) {
          res.writeHead(301, { Location: reqPath + "/" });
          res.end();
          return;
        }
        fullPath = path.join(fullPath, "index.html");
      }

      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        fs.createReadStream(fullPath).pipe(res);
        return;
      }

      const notFoundPath = path.join(REPO_ROOT, "404.html");
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      if (fs.existsSync(notFoundPath)) {
        fs.createReadStream(notFoundPath).pipe(res);
      } else {
        res.end("404 Not Found");
      }
    });

    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function fetchRaw(url) {
  const res = await fetch(url, { redirect: "manual" });
  const body = await res.text();
  return {
    status: res.status,
    contentType: res.headers.get("content-type") || "",
    location: res.headers.get("location") || "",
    body
  };
}

let failures = 0;
function check(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
  } else {
    failures++;
    console.error(`  [FAIL] ${message}`);
  }
}

const PUBLIC_ROUTES = [
  { path: "/", canonical: "https://kingdomekklesiaskoinonia.org/", minLinks: 6, requireJsonLd: true },
  { path: "/about/", canonical: "https://kingdomekklesiaskoinonia.org/about/", minLinks: 6, requireJsonLd: true },
  { path: "/book-session/", canonical: "https://kingdomekklesiaskoinonia.org/book-session/", minLinks: 6, requireJsonLd: true },
  { path: "/watches/", canonical: "https://kingdomekklesiaskoinonia.org/watches/", minLinks: 6, requireJsonLd: true },
  { path: "/resources/", canonical: "https://kingdomekklesiaskoinonia.org/resources/", minLinks: 6, requireJsonLd: true },
  { path: "/newsletters.html", canonical: "https://kingdomekklesiaskoinonia.org/newsletters.html", minLinks: 6, requireJsonLd: true },
  { path: "/aaron-and-hur/", canonical: "https://kingdomekklesiaskoinonia.org/aaron-and-hur/", minLinks: 6, requireJsonLd: true },
  { path: "/giving/", canonical: "https://kingdomekklesiaskoinonia.org/giving/", minLinks: 6, requireJsonLd: true },
  { path: "/testimonies/", canonical: "https://kingdomekklesiaskoinonia.org/testimonies/", minLinks: 6, requireJsonLd: true },
  { path: "/portal.html", canonical: "https://kingdomekklesiaskoinonia.org/portal.html", minLinks: 2, requireJsonLd: true },
  { path: "/verify/", canonical: "https://kingdomekklesiaskoinonia.org/verify/", minLinks: 6, requireJsonLd: true },
  { path: "/privacy.html", canonical: "https://kingdomekklesiaskoinonia.org/privacy.html", minLinks: 6, requireJsonLd: false }
];

const SLASHLESS_ROUTES = ["/about", "/book-session", "/watches", "/resources", "/aaron-and-hur", "/giving", "/testimonies", "/newsletter", "/newsletters", "/verify"];

const REDIRECT_STUBS = [
  { path: "/partners/", expectTarget: "aaron-and-hur/" },
  { path: "/intake.html", expectTarget: "aaron-and-hur/" },
  { path: "/portal/", expectTarget: "portal.html" },
  { path: "/newsletter/", expectTarget: "newsletters.html" },
  { path: "/newsletters/", expectTarget: "newsletters.html" }
];

const { server, baseUrl } = await startStaticServer();

try {
  console.log("=== 1. Static Root SEO Files ===");
  const robots = await fetchRaw(`${baseUrl}/robots.txt`);
  check(robots.status === 200 && robots.contentType.includes("text/plain"), `robots.txt -> ${robots.status} (${robots.contentType})`);
  check(robots.body.includes("Sitemap: https://kingdomekklesiaskoinonia.org/sitemap.xml"), "robots.txt declares Sitemap");
  check(robots.body.includes("Disallow: /404.html"), "robots.txt disallows /404.html");

  const sitemap = await fetchRaw(`${baseUrl}/sitemap.xml`);
  check(sitemap.status === 200 && sitemap.contentType.includes("application/xml"), `sitemap.xml -> ${sitemap.status} (${sitemap.contentType})`);
  check(sitemap.body.includes("https://kingdomekklesiaskoinonia.org/aaron-and-hur/"), "sitemap.xml includes /aaron-and-hur/");
  check(!sitemap.body.includes("/partners/"), "sitemap.xml excludes legacy /partners/");

  const llms = await fetchRaw(`${baseUrl}/llms.txt`);
  check(llms.status === 200 && llms.contentType.includes("text/plain"), `llms.txt -> ${llms.status} (${llms.contentType})`);
  check(llms.body.includes("https://kingdomekklesiaskoinonia.org/aaron-and-hur/"), "llms.txt links to /aaron-and-hur/");
  check(!llms.body.includes("/partners/"), "llms.txt excludes legacy /partners/");

  console.log("\n=== 2. Public HTML Routes (No-JS Crawlability, Meta, Canonical, OG, JSON-LD) ===");
  const seenTitles = new Set();
  for (const r of PUBLIC_ROUTES) {
    const res = await fetchRaw(`${baseUrl}${r.path}`);
    check(res.status === 200 && res.contentType.includes("text/html"), `${r.path} -> ${res.status} (${res.contentType})`);

    const titleMatch = res.body.match(/<title>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : "";
    check(title.length > 5 && !seenTitles.has(title), `${r.path} has unique <title>: "${title}"`);
    seenTitles.add(title);

    const descMatch = res.body.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    check(Boolean(descMatch && descMatch[1].length > 30), `${r.path} has <meta name="description">`);

    const canonMatch = res.body.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
    check(canonMatch && canonMatch[1] === r.canonical, `${r.path} canonical == ${r.canonical}`);

    const ogTitle = /<meta\s+property="og:title"\s+content="[^"]+"/i.test(res.body);
    const ogUrl = new RegExp(`<meta\\s+property="og:url"\\s+content="${r.canonical.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`, "i").test(res.body);
    check(ogTitle && ogUrl, `${r.path} has valid Open Graph tags`);

    const anchorCount = (res.body.match(/<a\s+[^>]*href=/gi) || []).length;
    check(anchorCount >= r.minLinks, `${r.path} has ${anchorCount} raw HTML <a> links (>=${r.minLinks}, no JS)`);

    const ldMatches = [...res.body.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    if (r.requireJsonLd) {
      check(ldMatches.length >= 1, `${r.path} has JSON-LD structured data`);
    }
    for (const m of ldMatches) {
      try {
        const parsed = JSON.parse(m[1]);
        if (r.path === "/") {
          const raw = JSON.stringify(parsed);
          check(raw.includes("ReligiousOrganization"), "/ JSON-LD includes ReligiousOrganization");
          check(raw.includes("Apostle Elizaphan Kamau Mwangi"), "/ JSON-LD includes founder Apostle Elizaphan Kamau Mwangi");
          check(raw.includes("ekmwangi@kingdomekklesiaskoinonia.org"), "/ JSON-LD includes executive email");
          check(raw.includes("kingdom.ekklesias.inv@gmail.com"), "/ JSON-LD includes booking/admin email");
          check(raw.includes("+254727953458"), "/ JSON-LD includes WhatsApp phone");
          check(raw.includes("https://youtube.com/@KingdomEkklesiasKoinonia"), "/ JSON-LD includes real YouTube channel");
          check(raw.includes("https://www.facebook.com/kamaumwangi012"), "/ JSON-LD includes real Facebook profile");
          check(!raw.includes("Juja"), "/ JSON-LD has no Juja reference (Nairobi only)");
        }
      } catch (err) {
        check(false, `${r.path} JSON-LD parse error: ${err.message}`);
      }
    }
  }

  console.log("\n=== 3. Slash-less Directory Redirects ===");
  for (const p of SLASHLESS_ROUTES) {
    const res = await fetchRaw(`${baseUrl}${p}`);
    check(res.status === 301 && res.location === `${p}/`, `${p} -> 301 ${res.location}`);
  }

  console.log("\n=== 4. Legacy Redirect Stubs (noindex, follow) ===");
  for (const s of REDIRECT_STUBS) {
    const res = await fetchRaw(`${baseUrl}${s.path}`);
    check(res.status === 200, `${s.path} -> 200 stub`);
    check(/noindex,\s*follow/i.test(res.body), `${s.path} has robots noindex, follow`);
    check(res.body.includes(s.expectTarget), `${s.path} redirects to ${s.expectTarget}`);
  }

  console.log("\n=== 5. Branded 404.html Fallback ===");
  const nf = await fetchRaw(`${baseUrl}/nonexistent-route-test`);
  check(nf.status === 404 && nf.contentType.includes("text/html"), `/nonexistent-route-test -> 404 HTML`);
  check(/noindex,\s*follow/i.test(nf.body) && nf.body.includes("aaron-and-hur/"), "404.html has noindex, follow and sanctuary links");

  console.log("\n=== 6. .nojekyll Marker ===");
  check(fs.existsSync(path.join(REPO_ROOT, ".nojekyll")), ".nojekyll exists in repository root");
} finally {
  server.close();
}

if (failures > 0) {
  console.error(`\nFAILED with ${failures} error(s).`);
  process.exit(1);
} else {
  console.log("\nALL CRAWLABILITY & SEO CHECKS PASSED!");
}
