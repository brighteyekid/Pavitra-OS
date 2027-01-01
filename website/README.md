# Pavitra OS — website

Marketing site for [Pavitra OS](https://github.com/brighteyekid/Pavitra-OS).
Live at **https://pavitra-os.vercel.app/**.

A single static page. No framework, no build step, **zero runtime
dependencies**. The hero is the brand's sacred-geometry **all-seeing eye**
(animated inline SVG — vesica, heptagram, orbit) with a real-time **3D ASCII
torus** rendered to a `<canvas>` inside its iris ("the eye that runs every
platform"). Two self-hosted type voices: Orbitron for the brand wordmark,
monospace for everything technical.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The page (semantic, SEO + OpenGraph + JSON-LD) |
| `style.css` | All styles — terminal aesthetic, mobile-first, fluid type |
| `main.js` | ASCII torus renderer, copy-to-clipboard, mobile nav |
| `fonts/` | Self-hosted Orbitron woff2 (brand wordmark) |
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

- Respects `prefers-reduced-motion` (the ASCII animation freezes on a
  single static frame).
- The animation pauses when off-screen or the tab is hidden, and caps at
  ~30 fps; column count drops on small screens.
- Content is fully visible without JavaScript; JS only enhances.
- Skip link, visible focus rings, keyboard-reachable mobile nav.
