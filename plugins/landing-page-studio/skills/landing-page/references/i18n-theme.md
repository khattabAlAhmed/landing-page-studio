# Languages (Arabic/English) and themes (light/dark)

## Locales

- URLs: default locale at `/`, the other under its prefix (`/en/` or `/ar/`). One page per locale, same sections.
- `<html lang="ar" dir="rtl">` / `<html lang="en" dir="ltr">` per page; `og:locale` `ar_SA` / `en_US` (or `en_SA`)
  and `og:locale:alternate` for the other.
- Content per locale in one place: `src/i18n/ar.json` + `en.json` (or the CMS with per-locale fields). Components
  read keys; no strings in markup.
- The language switch links to the **same section of the other locale's page**, labelled in its own language
  ("English", "العربية"), never with flags. Add `hreflang` on the link.
- Every page lists every locale in `<link rel="alternate" hreflang="..">` plus `x-default` (the default locale),
  reciprocally, with absolute URLs; the sitemap repeats them.

## RTL done properly

- CSS logical properties only: `margin-inline-start`, `padding-inline`, `inset-inline-end`, `border-inline-start`,
  `text-align: start`. No `left`/`right` in layout CSS (lint for it).
- Flexbox/grid flip automatically with `dir`; don't reverse orders by hand.
- Mirror only directional icons (arrows, chevrons, "next"), with `[dir=rtl] .icon-dir { transform: scaleX(-1) }`.
  Never mirror logos, photos, media controls, or checkmarks.
- Numbers, phones, prices, emails, English names inside Arabic text: `<bdi>` or `<span dir="ltr">`.
- Forms: `dir="auto"` on free-text inputs; phone inputs `dir="ltr"` with `inputmode="tel"`.

## Writing Arabic copy

Write it natively. A Saudi audience reads Modern Standard Arabic comfortably; a light Saudi touch suits casual
brands (cafés, salons), less so clinics and real estate. Keep sentences short, verbs first, the call to action
specific ("احجز موعدك عبر واتساب" rather than "تواصل معنا"). Mark lines you are unsure of for the user.

## Themes

When the brief says **both**:

- Tokens on `:root` (light) and `[data-theme="dark"]`; default follows `prefers-color-scheme`.
- A tiny **inline** script in `<head>`, before any CSS paints, sets `data-theme` from (in order) the `?theme=` query
  parameter, `localStorage`, then the system preference. The query parameter is what the Lighthouse gate uses to
  test each theme. Wrap `localStorage` in try/catch.
- `<meta name="color-scheme" content="light dark">` and two `theme-color` metas with `media` queries.
- The switch: a real `<button>` with an accessible name that says what it does, `aria-pressed`, 44px+ target.
- Both themes must pass contrast (AA: 4.5:1 body, 3:1 large text and UI). Dark is not inverted light: lift surfaces
  with lighter greys, lower saturation of brand colours, avoid pure black/white for large areas.
- Images: logos with transparency need a dark variant; photos may need a slightly lower brightness in dark mode.

When the brief says **one theme**: still set `color-scheme` to that theme so form controls and scrollbars match,
and drop the switch and the script.

`templates/html-starter/assets/theme.js` is the reference implementation of the head script.
