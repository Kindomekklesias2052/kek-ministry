#!/usr/bin/env node
/**
 * Idempotent static pre-renderer for KEK public HTML shell mounts.
 * Injects full semantic <header> and <footer> markup inside #kek-header-mount
 * and #kek-footer-mount so crawlers see every internal route without JS.
 *
 * Usage: node scripts/prerender-shell.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderHeaderHtml, renderFooterHtml } from "./shell-template.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const PUBLIC_PAGES = [
  { file: "index.html", root: "./", route: "home" },
  { file: "about/index.html", root: "../", route: "about" },
  { file: "book-session/index.html", root: "../", route: "book-session" },
  { file: "aaron-and-hur/index.html", root: "../", route: "aaron-and-hur" },
  { file: "giving/index.html", root: "../", route: "giving" },
  { file: "resources/index.html", root: "../", route: "resources" },
  { file: "watches/index.html", root: "../", route: "watches" },
  { file: "testimonies/index.html", root: "../", route: "testimonies" },
  { file: "newsletters.html", root: "./", route: "newsletters" },
  { file: "portal.html", root: "./", route: "portal" },
  { file: "verify/index.html", root: "../", route: "verify" },
  { file: "privacy.html", root: "./", route: "privacy" }
];

function injectMount(html, mountId, markerName, renderedMarkup) {
  const startMarker = `<!-- KEK:PRERENDER:${markerName}:START -->`;
  const endMarker = `<!-- KEK:PRERENDER:${markerName}:END -->`;
  const block = `\n${startMarker}\n${renderedMarkup}\n${endMarker}\n`;

  const markedRegex = new RegExp(
    `(<div\\s+id="${mountId}"[^>]*>)[\\s\\S]*?${startMarker}[\\s\\S]*?${endMarker}[\\s\\S]*?(</div>)`,
    "i"
  );
  if (markedRegex.test(html)) {
    return html.replace(markedRegex, `$1${block}$2`);
  }

  const emptyRegex = new RegExp(`(<div\\s+id="${mountId}"[^>]*>)\\s*(</div>)`, "i");
  if (emptyRegex.test(html)) {
    return html.replace(emptyRegex, `$1${block}$2`);
  }

  return null;
}

let updatedCount = 0;
for (const page of PUBLIC_PAGES) {
  const fullPath = path.join(REPO_ROOT, page.file);
  if (!fs.existsSync(fullPath)) {
    console.error(`[MISSING] ${page.file}`);
    process.exitCode = 1;
    continue;
  }

  const original = fs.readFileSync(fullPath, "utf8");
  const eol = original.includes("\r\n") ? "\r\n" : "\n";

  const headerHtml = renderHeaderHtml(page.root, page.route);
  const footerHtml = renderFooterHtml(page.root);

  let next = injectMount(original, "kek-header-mount", "HEADER", headerHtml);
  if (next === null) {
    console.warn(`[WARN] #kek-header-mount not found in ${page.file}`);
    next = original;
  }
  const withFooter = injectMount(next, "kek-footer-mount", "FOOTER", footerHtml);
  if (withFooter === null) {
    console.warn(`[WARN] #kek-footer-mount not found in ${page.file}`);
  } else {
    next = withFooter;
  }

  const normalized = next.replace(/\r?\n/g, eol);
  if (normalized !== original) {
    fs.writeFileSync(fullPath, normalized, "utf8");
    updatedCount++;
    console.log(`[UPDATED] ${page.file}`);
  } else {
    console.log(`[UNCHANGED] ${page.file}`);
  }
}

console.log(`\nPre-render complete: ${updatedCount} file(s) updated across ${PUBLIC_PAGES.length} public routes.`);
