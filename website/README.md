# Pavitra OS — website

Marketing site for [Pavitra OS](https://github.com/brighteyekid/Pavitra-OS).
Live at **https://pavitra-os.vercel.app/**.

A single static page. No framework, no build step, **zero runtime
dependencies**. The design is **editorial papercut**: a print/magazine
layout rendered as layered cut paper, because the thesis is layers — Pavitra
stacks five worlds into one system. The seal is an inline-SVG **papercut
eye** (stacked kraft → paper → teal lens → iris → heptagram, each lifted by a
warm drop-shadow), and the five compatibility layers are drawn as stacked
paper strata. Two type voices: **Fraunces** (self-hosted, the display serif)
and monospace (the technical voice). No canvas, no external fonts or CDNs.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The page (semantic, SEO + OpenGraph + JSON-LD) |
| `style.css` | All styles — editorial papercut, mobile-first, fluid type |
| `main.js` | Copy-to-clipboard, mobile nav, subtle seal tilt |
| `fonts/` | Self-hosted Fraunces woff2 (display) + its OFL licence |
| `404.html` | Styled not-found page |
| `vercel.json` | Security headers + caching |
| `robots.txt`, `sitemap.xml` | Crawl hints |
| `logo.svg`, `logo.png`, `wallpaper.png` | Icons / OG image |

## Develop

No tooling required — open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000   # → http://127.0.0.1:8000
```

## Deploy

Static deploy on Vercel (root = this folder). `vercel.json` sets:

- A strict, self-only **Content-Security-Policy** (`script-src 'self'`,
  `style-src 'self'`, no inline script or style, no external origins).
- HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`,
  `Referrer-Policy: no-referrer`, a locked-down `Permissions-Policy`.
- Long-lived immutable caching for static assets.

## Accessibility & performance

- Respects `prefers-reduced-motion` (the seal tilt and all hover motion
  switch off).
- The seal tilt runs only on fine pointers and is a throttled transform;
  nothing animates on load.
- Content is fully visible without JavaScript; JS only enhances.
- Skip link, visible focus rings, keyboard-reachable mobile nav.
