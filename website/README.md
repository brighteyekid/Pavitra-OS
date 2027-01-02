# Pavitra OS — website

Marketing site for [Pavitra OS](https://github.com/brighteyekid/Pavitra-OS).
Live at **https://pavitra-os.vercel.app/**.

A single static page. No framework, no build step, **zero runtime
dependencies**, no external fonts or CDNs. The design is a **dark technical
schematic** pulled from the OS wallpaper: white linework on void black, teal
only where something is "alive", one monospace voice. The hero is a one-time
**boot-sequence reveal** — the machine mounts its compatibility layers, prints
`SYSTEM READY`, then wipes to reveal the wallpaper — after which sections fade
in on scroll. The compatibility section is an **interactive App Runner**: pick
a file format and the output pane types out the detect → route → run sequence
for that layer (Wine / Waydroid / native / gdebi). All motion respects
`prefers-reduced-motion`; the runner pre-fills its first result with no motion.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The page (semantic, SEO + OpenGraph + JSON-LD incl. FAQ) |
| `style.css` | All styles — dark schematic, mobile-first, fluid type |
| `main.js` | Boot reveal, interactive App Runner, scroll reveals, copy, mobile nav |
| `404.html` | Styled not-found page |
| `vercel.json` | Security headers + caching |
| `robots.txt`, `sitemap.xml` | Crawl hints |
| `hero.webp` | Optimised hero background (from the wallpaper) |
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

- Respects `prefers-reduced-motion`: the boot sequence, drift, scan and all
  scroll reveals are skipped and content shows immediately.
- The boot sequence plays once per tab session (`sessionStorage`); repeat
  navigations go straight to the page.
- Content is fully visible without JavaScript and to crawlers; JS only
  enhances (the reveal-hiding is gated on a `.js` class set at runtime).
- Skip link, visible focus rings, keyboard-reachable mobile nav.
