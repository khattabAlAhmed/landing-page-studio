# Research and assets with Apify

Goal: the business's **own** photos, words and facts, so the page looks like them and states only true things.

## How to run actors

1. **Apify MCP tools**, if this session has a tool for the actor (e.g. a name containing
   `instagram-profile-scraper`, or the generic `call-actor`). Fetch its details first to confirm the input schema.
   The server URL that enables every actor below is in `preflight.md`.
2. Otherwise **the API** with `APIFY_TOKEN` set in the environment:

   ```bash
   node scripts/apify-run.mjs apify/instagram-profile-scraper '{"usernames":["handle"]}' .research/instagram.json
   ```

   The script uses the synchronous endpoint (runs up to 5 minutes) and sends the token in a header, never in the URL.

How the dedicated MCP tools behave (check with `fetch-actor-details` if unsure; they change):

- `apify--instagram-profile-scraper` is an HTTP-style tool: `GET /` with `query: {"username": "<handle>"}`, one
  profile per call, no run in the account. Use it for each handle.
- `apify--instagram-scraper`, `clockworks--tiktok-profile-scraper`, `compass--crawler-google-places` start a run:
  they wait at most `waitSecs` (max 45). If the run is still going, poll `get-actor-run` with the run ID, then read
  the results with `get-dataset-items` (page with `limit`/`offset`) and save them to `.research/<source>.json` so
  `fetch-assets.mjs` can read them.
- `clockworks--tiktok-scraper` takes single video URLs; for a business's videos use the profile scraper.
- `call-actor` for anything without a dedicated tool; set `callOptions.maxTotalChargeUsd` (pay-per-event actors) or
  `maxItems` (pay-per-result) to cap the cost.
- The inputs in the table below are the run inputs (for the run-starting tools, `call-actor` and `apify-run.mjs`).

Apify charges per call or per result. Keep limits tight (12 to 40 posts, 30 reviews, 30 images), and tell the user
the expected cost before anything likely to exceed $1. On the free plan, some fields (more comments, the about
section) are not returned.

## Actors and inputs

| Need | Actor | Input |
|---|---|---|
| Instagram profile: bio, profile picture HD, link, category, followers, latest ~12 posts with images and captions | `apify/instagram-profile-scraper` | `{"usernames": ["handle"]}` |
| More Instagram posts (30 to 60) for photo choice | `apify/instagram-scraper` | `{"directUrls": ["https://www.instagram.com/handle/"], "resultsType": "posts", "resultsLimit": 40}` |
| TikTok profile and video covers | `clockworks/tiktok-profile-scraper` | `{"profiles": ["handle"], "resultsPerPage": 12}` |
| Google Maps: address, coordinates, phone, hours, rating, categories, recent reviews, owner photos | `compass/crawler-google-places` | `{"startUrls": [{"url": "<maps link>"}], "maxReviews": 30, "reviewsSort": "newest", "maxImages": 30, "language": "ar"}` or `{"searchStringsArray": ["<name>"], "locationQuery": "<city>, Saudi Arabia", "maxCrawledPlacesPerSearch": 1, ...}` |
| Facebook page | `apify/facebook-pages-scraper` | `{"startUrls": [{"url": "<page>"}]}` |
| Existing website text | `apify/website-content-crawler` | `{"startUrls": [{"url": "<site>"}], "maxCrawlPages": 20}` |

## Downloading images

Instagram and TikTok image links expire within hours. Download immediately:

```bash
node scripts/fetch-assets.mjs .research/instagram.json src/assets/brand/raw
```

It finds image URLs in the scraped JSON (profile picture, post images, carousel children, video covers, Maps
images), downloads each once, and writes `manifest.json` (file, source URL, post caption, date, likes). If `sharp`
is installed in the project it also records width and height.

Then **look at the images** (open them) and choose:

- hero candidates: sharp, well-lit, wide enough (1600px+ ideal; Instagram usually gives 1080px, which is fine for a
  half-width hero, not for a full-bleed one; say so if nothing is large enough);
- 6 to 12 supporting photos with variety (product, place, people at work, detail);
- the palette, taken from the logo and the photos, not invented;
- the logo: the profile picture is small and often cropped in a circle. Ask the client for the real file; until
  then, use a typographic wordmark instead of an upscaled picture.

## Facts to extract into docs/brief.md

Name forms (Arabic/English), category, address and district, coordinates, phone and WhatsApp, opening hours,
price level, services/menu items mentioned in captions or reviews, the bio's claims, how long they have operated,
their own phrases (good copy material), what reviewers praise again and again (use it as themes for copy, not as
fake quotes).

## Rules

- Only the business's own content. Customers' review photos and other accounts' content are not ours to use.
- Reviews: do not copy them as testimonials without the client's permission; never invent testimonials. A line like
  "4.8 on Google Maps from 320 reviews" with a link is fine when it is true today.
- For a pitch demo, using the business's own Instagram photos to show them their page is normal practice; before
  launch, confirm the client is happy with every photo used.
- Keep `.research/` out of git: it holds other people's names and comments.
