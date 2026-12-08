# CMS options

## Choosing (recommend one in the intake question)

| Situation | Pick |
|---|---|
| Content changes a few times a year; the client will ask us for changes; pitch demo | **No CMS** |
| The client wants to change texts, prices, photos or offers themselves, one or two people, no new accounts | **Vercel Blob** |
| Frequent updates, a menu or catalogue with many items, several editors, a blog/news, scheduled content | **Sanity** |

Plain HTML has no CMS. Both CMS options keep the public page **static**: content is read at build time and a
publish/save triggers a rebuild through a Vercel Deploy Hook, so Lighthouse scores don't depend on the CMS.

## Shared content model

Model the page as data, with every text field per locale:

- `settings`: business name, phone, WhatsApp, email, address, coordinates, hours, social links, default SEO texts.
- `hero`: headline, sub-headline, CTA label and link, image + alt.
- `services[]`: title, short text, price (optional), image + alt.
- `gallery[]`: image + alt.
- `faq[]`: question, answer.
- `cta`: headline, text, button.
- `seo` per page: title, description, OG image.

Locales as fields: `{ "ar": "...", "en": "..." }` for each text (only the locales in the brief).

## Vercel Blob

What the client gets: `/admin` on the site, protected by a password, with a form for the content model and image
uploads. Saving publishes within about a minute.

Setup:

1. Create a Blob store and connect it to the Vercel project (Vercel MCP storage tools, or dashboard: Storage →
   Create → Blob → connect). This adds `BLOB_READ_WRITE_TOKEN` to the project; `vercel env pull .env.local` brings
   it local.
2. Create a Deploy Hook (Project → Settings → Git → Deploy Hooks, branch `main`); store it as
   `VERCEL_DEPLOY_HOOK_URL`. Add `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` (32+ random bytes) as env vars;
   give the password to the user, never write it in the repo.
3. Server routes (Astro: `@astrojs/vercel` + `prerender = false` on `/admin` and `/api/*`; Next.js: route handlers):
   - `POST /api/admin/login`: compare the password with `crypto.timingSafeEqual` on SHA-256 digests; set an
     `HttpOnly; Secure; SameSite=Strict` session cookie signed with HMAC, 8-hour expiry. Rate-limit by IP if easy.
   - `POST /api/admin/content`: check the session; validate the body against the model (reject unknown keys,
     cap lengths); write a **new versioned** blob `content/<ISO timestamp>.json` with `put(..., { access:
     'public', addRandomSuffix: false, contentType: 'application/json' })`; then POST the deploy hook.
   - Image uploads: client uploads with `@vercel/blob/client` `upload()` and a `handleUpload` route that checks
     the session in `onBeforeGenerateToken`, allows only `image/jpeg`, `image/png`, `image/webp`, `image/avif`, and
     caps size (10 MB).
4. Build-time read: `list({ prefix: 'content/' })`, take the newest by `uploadedAt`, fetch it; fall back to the
   committed `src/content/default.json` if the store is empty or unreachable (the build must never fail on it).
   Versioned names avoid stale CDN copies of an overwritten blob and give a history to roll back to; keep the last
   20 and delete older ones on save.
5. Images: allow the Blob host in the image optimiser (Astro `image.remotePatterns`, Next `images.remotePatterns`
   for `*.public.blob.vercel-storage.com`) so uploads still get AVIF/WebP and sizes.
6. `/admin` and `/api` are `noindex`, disallowed in robots.txt, absent from the sitemap, excluded from the gates.

## Sanity

What the client gets: Sanity Studio at `/studio` on the site (or `<name>.sanity.studio`), with roles and drafts.

Setup:

1. `npx sanity@latest init --create-project "<business> site" --dataset production` (the user logs in to Sanity
   in the browser when asked). Record the project ID; it is not secret. Create a read token only if the dataset is
   private.
2. Embed the Studio: Next.js with `next-sanity` (`app/studio/[[...tool]]/page.tsx`); Astro with `@sanity/astro`
   and `@astrojs/react`, `studioBasePath: '/studio'`.
3. Schemas for the shared model, with `localeString` / `localeText` object types holding one field per locale, a
   singleton `settings` document, and validation (required fields, max lengths, alt text required on images).
4. Read at build with GROQ (`@sanity/client`, `useCdn: true`, a fixed `apiVersion` date). Images through
   `@sanity/image-url` with `auto('format')` and explicit widths, or through the framework image component.
5. Add the site URLs to the project's CORS origins (with credentials) so the embedded Studio works.
6. Webhook: Sanity → API → Webhooks → on create/update/delete of published documents → POST the Vercel Deploy
   Hook URL.
7. Invite the client as an Editor (not Administrator). `/studio` is `noindex`, disallowed in robots.txt and
   excluded from the gates.
8. Seed the dataset with the real content from the brief (a small `scripts/seed.ts` using a write token from the
   environment), so the first build already shows the real page.
