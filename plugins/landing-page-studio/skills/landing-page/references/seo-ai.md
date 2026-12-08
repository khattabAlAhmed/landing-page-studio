# SEO and AI search

Both search engines and AI assistants (ChatGPT, Claude, Perplexity, Gemini, Copilot) reward the same things: the
content is in the HTML, the facts are explicit and consistent, and the page is fast and accessible.
`scripts/seo-check.mjs` checks most of this list on the served pages.

## Every page, every locale

- `<title>` unique, about 50 to 60 characters: `<Service> in <City> | <Business>` (Arabic: `<الخدمة> في <المدينة> | <النشاط>`).
- `<meta name="description">` 70 to 160 characters, written as an answer to "why this business".
- `<link rel="canonical">` absolute, pointing at itself.
- `<link rel="alternate" hreflang="ar|en">` for every locale + `hreflang="x-default"`, absolute and reciprocal.
- `<meta name="viewport" content="width=device-width, initial-scale=1">`, `<html lang dir>`.
- Open Graph: `og:type`, `og:title`, `og:description`, `og:url`, `og:image` (1200×630, absolute URL, real photo +
  name, under 300 KB), `og:image:alt`, `og:locale` + `og:locale:alternate`, `og:site_name`;
  `twitter:card=summary_large_image`. WhatsApp shows this preview when the link is shared: make it good.
- Exactly one `<h1>`, then `h2`/`h3` in order; landmarks `header`, `nav`, `main`, `footer`.
- Every image: `alt` in the page's language (empty `alt=""` only for decoration), `width` and `height`.
- Links: descriptive text; external links `rel="noopener"`; phone `tel:+966...`; WhatsApp `https://wa.me/966...`.
- Favicon set: `favicon.ico`, `icon.svg`, `apple-touch-icon.png` (180), and a `site.webmanifest`.

## Structured data (JSON-LD in the HTML)

One `@graph` per page with:

- The business as the most specific schema.org type: `CafeOrCoffeeShop`, `Restaurant`, `Bakery`, `MedicalClinic`,
  `Dentist`, `BeautySalon`, `HairSalon`, `DaySpa`, `ExerciseGym`, `RealEstateAgent`, `GeneralContractor`,
  `HomeAndConstructionBusiness`, `AutoRepair`, `DryCleaningOrLaundry`, `Florist`, `FurnitureStore`, `Store`...
  Fields: `@id` (`<site>/#business`), `name` (+ `alternateName` in the other language), `url`, `logo`, `image`,
  `telephone`, `address` (`PostalAddress`, `addressCountry: "SA"`), `geo`, `openingHoursSpecification`,
  `priceRange`, `areaServed`, `sameAs` (Instagram, TikTok, Maps, X...), `hasMap`.
- `WebSite` (`@id` `<site>/#website`, `inLanguage`) and `WebPage` (`about` → the business).
- `FAQPage` only with the FAQ visible on the page, same wording.
- `OfferCatalog` / `Menu` when services or a menu with prices are shown.
- **No `aggregateRating` or `review` taken from Google Maps**: Google does not allow marking up third-party or
  self-serving reviews for a LocalBusiness. Show the rating as text with a link instead.

## Crawl files

`robots.txt`: allow everything public, disallow `/admin`, `/api`, `/studio`, list the sitemap. AI crawlers are
welcome by default (they are how AI assistants find and cite the business):

```
User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /studio

Sitemap: https://<domain>/sitemap.xml
```

If the client wants to stay out of AI **training** but in AI **search**, add `Disallow: /` groups for `GPTBot`,
`ClaudeBot`, `Google-Extended`, `CCBot`, `Applebot-Extended`, and keep `OAI-SearchBot`, `ChatGPT-User`,
`Claude-SearchBot`, `Claude-User`, `PerplexityBot` allowed. Ask; default is allow all.

`sitemap.xml`: every public page, absolute URLs, `xhtml:link` alternates per locale, `lastmod`.

`llms.txt` at the root (plain Markdown, also `/en/llms.txt` is not needed): the business in one paragraph, then
sections for services, location and hours, contact, and links to each page in each language. Keep it factual and
in sync with the page. It is a proposed convention; cheap to provide.

## AI-readiness beyond the files

- Server-rendered HTML for all content (no text that only appears after JavaScript runs).
- State facts plainly and once: what, where (district + city), for whom, hours, how to book, price range.
- Name, address and phone **identical** to the Google Business Profile, Instagram bio and Maps listing.
- An FAQ with the questions people really ask (from reviews and DMs), answered in one or two sentences each.
- Both languages complete, not one summarised.

## Demo stage versus launch

- Demo: `X-Robots-Tag: noindex, nofollow` on every response (Vercel header), canonical URLs already point at the
  final domain if known, else the Vercel URL.
- Launch: remove the header, set the final domain everywhere (canonical, sitemap, OG, JSON-LD `url`), redeploy, then
  submit the sitemap in Google Search Console and Bing Webmaster Tools (Bing also feeds several AI assistants), add
  the website link on the Google Business Profile and in the Instagram bio, and ping IndexNow if available.
