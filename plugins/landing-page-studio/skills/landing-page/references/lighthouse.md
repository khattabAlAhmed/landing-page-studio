# Lighthouse 95+ in every category

## Running the gate

```bash
node scripts/lighthouse-gate.mjs --url http://localhost:4321 --paths /,/en/ --themes light,dark --min 95 --runs 3
```

- Runs Lighthouse (pinned version, through `npx`) for every path × theme × mobile/desktop, categories performance,
  accessibility, best-practices and SEO; `--runs 3` takes the median per category (Lighthouse varies run to run).
- Themes are tested with `?theme=dark` / `?theme=light` (the head script honours it). Drop `--themes` for a
  single-theme site.
- Exit code 1 if anything is below `--min`; it lists the failing audits with their savings, and writes
  `.lighthouse/summary.md` (paste it into the PR) and the full JSON reports.
- Needs Chrome, Chromium or Edge. Set `CHROME_PATH` if it is not found.
- Against the noindex demo URL only: add `--skip-audits is-crawlable`.

Mobile runs use Lighthouse's default simulated slow 4G and a mid-range phone; that is the hard one. Desktop usually
follows.

## Budgets that keep you at 95+

| Metric (mobile) | Target |
|---|---|
| LCP | < 2.0 s |
| CLS | < 0.05 |
| TBT | < 150 ms |
| JavaScript on first load | Astro/HTML < 30 KB gz; Next.js as low as practical (< 100 KB gz) |
| Hero image | < 150 KB (AVIF/WebP), correct `sizes` |
| Fonts on first screen | 1 to 2 woff2 files, preloaded, subset |

## Fix playbook

**Performance**
- LCP is the hero image: `fetchpriority="high"`, not lazy, AVIF/WebP, right `sizes`, preload if it is a CSS
  background (better: make it an `<img>`). LCP is the headline: preload its font, `font-display: swap`, a fallback
  font with `size-adjust` to avoid layout shift.
- Render-blocking: one CSS file, no CSS `@import`, no blocking third-party scripts; inline small critical CSS if
  needed.
- TBT: remove or defer JavaScript; no animation library in the first load; no client-side content fetching.
- CLS: `width`/`height` or `aspect-ratio` on every image, video and embed; reserve space for the sticky CTA; no
  late-injected banners; the theme script must run before paint.
- Third parties: Google Maps and YouTube as click-to-load facades with a static image; analytics deferred (Vercel
  Analytics is light); no chat widgets on load.
- Cache headers: immutable for hashed assets (frameworks do it; plain HTML sets it in `vercel.json`).

**Accessibility**
- Contrast AA in both themes (check brand colours on both backgrounds; adjust shades, not the brand).
- Every button and link has an accessible name; icon-only buttons get `aria-label` in the page's language.
- Visible focus styles; skip link to `<main>`; tap targets 44 to 48px with spacing.
- Form fields with `<label>`; `lang`/`dir` correct; headings in order; no `user-scalable=no`.

**Best practices**
- No console errors (check both locales and themes), images at correct aspect ratio, HTTPS only, no deprecated
  APIs, source maps not required.

**SEO**
- Title, description, canonical, hreflang valid, crawlable links (real `<a href>`), `robots.txt` valid, legible
  font sizes (12px+), tap targets, status 200.

## When stuck

Read the failing audit's details in the JSON report (`.lighthouse/*.json` → `audits.<id>.details`), fix the cause,
rebuild, re-run only the failing path/theme with `--paths`/`--themes`, then the full gate again at the end.
