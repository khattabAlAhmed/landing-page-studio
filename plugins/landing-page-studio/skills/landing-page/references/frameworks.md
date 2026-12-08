# Framework recipes

Pick the newest stable version when scaffolding; the commands below are the shape, not pinned versions.
Every project gets: `docs/brief.md`, `DESIGN.md`, `.gitignore` with `.env*`, `.research/`, `node_modules/`,
build output, and `.lighthouse/`.

## Astro (recommended)

```bash
npm create astro@latest <dir> -- --template minimal --typescript strict --install --no-git --skip-houston
```

- Static output by default. Add `@astrojs/vercel` only if a CMS needs server routes (Blob editor) and mark only those
  routes `export const prerender = false`.
- i18n routing in `astro.config.mjs`:

  ```js
  i18n: { defaultLocale: 'ar', locales: ['ar', 'en'], routing: { prefixDefaultLocale: false } }
  ```

  Default locale at `/`, the other at `/en/` (or `/ar/`). One layout sets `<html lang dir>` from the locale.
- `site: 'https://<final domain or vercel url>'` so canonical and sitemap URLs are absolute.
- `@astrojs/sitemap` with its `i18n` option for hreflang alternates in the sitemap.
- Images: `astro:assets` `<Picture>` with `formats={['avif','webp']}`, explicit `widths`/`sizes`; the hero gets
  `loading="eager"` and `fetchpriority="high"`.
- Fonts: self-host with `@fontsource-variable/<font>` (or `@fontsource/<font>` with only the weights used); preload
  the one or two files the first screen needs.
- Islands: none by default. If something must be interactive, a few lines of inline `<script>`; a framework island
  only with `client:visible`.
- Tailwind is optional; if used, use the logical utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`).

## Next.js

```bash
npx create-next-app@latest <dir> --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```

- App Router with `app/[locale]/` and `generateStaticParams` for the locales; `export const dynamic =
  'force-static'` on pages. Serve the default locale at `/` with a rewrite in `middleware.ts` (rewrite, not
  redirect, so `/` itself is the canonical page).
- Server Components everywhere; `'use client'` only on the theme switch and similar small leaves.
- Metadata API: `generateMetadata` per locale with `alternates.canonical` and `alternates.languages` (+
  `x-default`), `openGraph`, `twitter`. `app/sitemap.ts`, `app/robots.ts`, `app/[locale]/opengraph-image.tsx`.
- `next/font/google` (self-hosts at build) with `subsets: ['arabic', 'latin']`, `display: 'swap'`, only the weights
  used. `next/image` with `priority` on the hero only, `sizes` on every image.
- Keep client JavaScript small: no animation libraries in the first load, no client-side data fetching for content.
- Check the first-load JS in `next build` output; keep it as low as practical (aim < 100 KB gzipped per route).

## Plain HTML

Copy `templates/html-starter/` (it already passes the SEO check and the Lighthouse gate): `index.html` (default
locale), `en/index.html` (second locale), `assets/site.css`, `assets/theme.js` (inline in `<head>`), `robots.txt`,
`sitemap.xml`, `llms.txt`, `vercel.json`.

- No build step. Optimise images yourself before adding them: AVIF/WebP at 2 to 3 widths with `srcset`/`sizes`
  (`npx sharp-cli` or `sharp` in a small script).
- Keep CSS in one file under ~30 KB; inline the critical part only if the first paint needs it. Assets are cached
  for a year, so bump the `?v=` on `/assets/site.css?v=1` (and any other asset) whenever the file changes.
- `vercel.json` sets `cleanUrls`, cache headers for `/assets/` and the demo `X-Robots-Tag`.

## Local production serve for the gates

| Framework | Build | Serve |
|---|---|---|
| Astro | `npm run build` | `npm run preview -- --port 4321` |
| Next.js | `npm run build` | `npm run start -- -p 3000` |
| HTML | none | `npx serve@14 -l 5000 .` (or any static server) |

Always run the gates against this production serve, never the dev server.
