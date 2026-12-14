# KEK Hosting & Crawlability Notes

## Current Production Host: GitHub Pages ($0/month)
- **Domain**: `https://kingdomekklesiaskoinonia.org/` (`CNAME` in repository root)
- **Architecture**: Pure static multi-page HTML (no SPA fallback rewrite). Every public route maps directly to a static HTML file on disk:
  - `/` -> `index.html`
  - `/about/` -> `about/index.html`
  - `/book-session/` -> `book-session/index.html`
  - `/watches/` -> `watches/index.html`
  - `/resources/` -> `resources/index.html`
  - `/aaron-and-hur/` -> `aaron-and-hur/index.html` (canonical)
  - `/giving/` -> `giving/index.html`
  - `/testimonies/` -> `testimonies/index.html`
  - `/portal.html` -> `portal.html` (with `/portal/` alias stub)
  - `/privacy.html` -> `privacy.html`
- **Legacy Redirect Stubs (`noindex, follow`)**:
  - `/partners/` -> redirects to `/aaron-and-hur/`
  - `/intake.html` -> redirects to `/aaron-and-hur/`
  - `/portal/` -> redirects to `/portal.html`
- **Static Root Files**: `robots.txt` (`text/plain`), `sitemap.xml` (`application/xml`), and `llms.txt` (`text/plain`) live in the repository root and are served directly by GitHub Pages + Fastly CDN without any SPA interception.
- **`.nojekyll`**: Disables Jekyll processing on GitHub Pages so files/directories are served verbatim and builds stay fast.
- **Custom `404.html`**: Branded fallback page with `noindex, follow` and links to all primary sanctuary routes.

## Shell Pre-Rendering Workflow
Whenever you update the navigation or footer in `assets/kek-shell.js` and `scripts/shell-template.mjs`, run:

```bash
npm run prerender:shell
```

This idempotently injects the semantic `<header>` and `<footer>` markup inside `#kek-header-mount` and `#kek-footer-mount` across all public HTML pages so non-JS search and AI crawlers see every internal link in raw HTML.

To verify all routes, headers, canonicals, JSON-LD, and raw HTML links locally:

```bash
npm run verify:crawl
```

## Optional Future Migration (Cloudflare Pages / Netlify)
GitHub Pages ignores `_headers`, `_redirects`, `vercel.json`, and `netlify.toml`. If you ever move the site to **Cloudflare Pages** (also $0/month), you can add a root `_headers` file to enforce explicit MIME types and security headers:

```text
/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Cache-Control: public, max-age=3600

/robots.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600
```
