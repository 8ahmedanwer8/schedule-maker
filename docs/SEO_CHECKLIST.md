# Classnap SEO & Launch Checklist

Reference doc of what is already done for SEO on `https://classnap.com` and what is still left to do.

---

## Already Done

- `<title>`, `<meta name="description">`, and `<meta name="keywords">` (includes both `university` and `college` terms) in `schedule-maker/public/index.html`
- `<link rel="canonical" href="https://classnap.com/" />` + `www.classnap.com` -> `301` permanent redirect to `classnap.com` in `/etc/caddy/Caddyfile`
- Open Graph (`og:*`), Twitter Card (`twitter:*`), and JSON-LD `WebApplication` structured data
- `robots.txt` (with sitemap pointer) and `sitemap.xml` (both live `200 OK`)
- HTTPS + HTTP/3 via Caddy & Cloudflare, gzipped static assets via Nginx
- `dev.classnap.com` blocked from indexing (`X-Robots-Tag: noindex, nofollow` + basic auth)

---

## Still Left to Do

### 1. Fix Missing Favicon & Default React Link Preview
- [x] Installed custom Classnap icons (`favicon.ico`, `favicon.svg`, `favicon-16x16/32x32/48x48/96x96.png`, `apple-touch-icon.png`, `logo192.png`, `logo512.png`, `maskable-192/512.png`) and updated `index.html` & `manifest.json`.
- [ ] Optional upgrade: create a dedicated `1200x630` `public/og-image.png` showing Classnap branding + a schedule preview, update `og:image` / `twitter:image`, and switch `twitter:card` to `summary_large_image` (right now `logo512.png` already shows your real Classnap moon-calendar icon instead of React).
- [ ] Test link previews with [opengraph.xyz](https://www.opengraph.xyz/).

### 2. Submit to Search Engines (~5 min)
- [ ] **Google Search Console** (`search.google.com/search-console`):
  - Add `classnap.com` as a Domain property (verify via Cloudflare DNS TXT record).
  - Submit `https://classnap.com/sitemap.xml`.
  - Run **URL Inspection** on `https://classnap.com/` and click **Request Indexing**.
- [ ] **Bing Webmaster Tools** (`bing.com/webmasters`):
  - One-click import from Google Search Console (also feeds DuckDuckGo and ChatGPT Search).

### 3. On-Page Semantic HTML & Keywords
- [ ] Add a proper semantic `<h1>` on the homepage (currently all headings use `<Text>` / `<p>`).
- [ ] Optionally add a minimal, clean below-the-fold "How it works" / FAQ block (below comments) naturally including high-intent phrases (`university schedule maker`, `export to Google Calendar`, `Apple Calendar`, `.ics`, `PNG timetable`) so search crawlers have rich visible text to index.

### 4. Backlinks & Distribution (Biggest Ranking Driver)
- [ ] Point your public GitHub showcase repo (`classnap`) README directly to `https://classnap.com`.
- [ ] Share `classnap-demo.mp4` natively on relevant subreddits (`r/SideProject`, `r/InternetIsBeautiful`, `r/IMadeThis`, `r/webdev` Showoff Saturday, `r/UWindsor`, `r/EngineeringStudents`, `r/csMajors`).
- [ ] Optional directories: Product Hunt, Show HN (Hacker News), AlternativeTo.
