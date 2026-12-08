# Landing Page Studio

A Claude Code plugin that builds a client's landing page from the first question to a demo link:

1. **Interview**: asks about the business, then the framework (Astro, Next.js, plain HTML), the CMS (none, Vercel
   Blob or Sanity), the languages (Arabic, English or both) and the theme (light, dark or both).
2. **Research**: pulls the business's own photos and facts from Instagram, TikTok, Google Maps and its website
   through Apify, and downloads the images before their links expire.
3. **Design**: sets a direction with Anthropic's frontend-design skill, informed by UI/UX Pro Max, built to Taste
   Skill's section rules, and reviewed with Impeccable. Two directions are offered before anything is built.
4. **Build**: proper RTL Arabic, a light/dark switch without flashes, content in one place per language, and an
   optional editor for the client.
5. **SEO and AI search**: metadata, hreflang, JSON-LD for the right business type, sitemap, robots.txt that welcomes
   AI search crawlers, and `llms.txt`.
6. **Quality gates**: Lighthouse 95+ in performance, accessibility, best practices and SEO, on every page, language
   and theme, on phone and desktop; plus an SEO check script and the design skills' audits.
7. **Delivery**: a GitHub repo with a pull request carrying the scores, and a Vercel demo link kept out of search
   engines until launch.

## Install

In Claude Code:

```
/plugin marketplace add khattabAlAhmed/landing-page-studio
/plugin install landing-page-studio@landing-page-studio
```

Installing it also installs the four design plugins it depends on (listed in this marketplace, pinned to reviewed
versions): `frontend-design` (Anthropic), `impeccable` (Paul Bakaus), `ui-ux-pro-max` (nextlevelbuilder) and
`taste-skill` (leonxlnx). Restart Claude Code (or run `/reload-plugins`) afterwards.

Note: Impeccable adds hooks that run its design checker after edits; on first use it downloads its checker
program, verified against checksums shipped with the plugin.

## Use

```
/landing-page-studio:landing-page Cafe Nakhla, instagram.com/nakhla.cafe
```

or just ask: "build a landing page for this salon: <Instagram link>". The skill asks its questions, then works
phase by phase and keeps everything in the project's `docs/brief.md`, so a later session can pick up where it left.

## What it needs

| For | One of |
|---|---|
| GitHub repo and PRs | `gh` CLI logged in (`gh auth login`), or the GitHub MCP server |
| Vercel demo link | the Vercel MCP server, or the `vercel` CLI logged in, or `VERCEL_TOKEN` |
| Photos and facts | the Apify MCP server with the social scrapers enabled, or `APIFY_TOKEN` |
| Lighthouse | Chrome, Chromium or Edge (or `CHROME_PATH`) |
| Scripts | Node.js 20+ |

The skill's first step checks all of this and says what is missing and what it blocks. Tokens are never printed
or committed.

## Scripts (usable on their own)

In `plugins/landing-page-studio/skills/landing-page/scripts/`:

- `lighthouse-gate.mjs`: runs Lighthouse on every page × theme × phone/desktop and fails below a minimum score.
- `seo-check.mjs`: checks titles, descriptions, canonical, hreflang (both ways), Open Graph, headings, images,
  JSON-LD, robots.txt, sitemap and llms.txt on a served site.
- `fetch-assets.mjs`: downloads every image in Apify output once, with a manifest of where each came from.
- `apify-run.mjs`: runs an Apify actor through the API when no MCP tool is available.
- `preflight.mjs`: checks the local tools.

`templates/html-starter/` is a bilingual (Arabic/English), light/dark starter that passes both checks.

## Development

```bash
node tests/run.mjs              # script tests (fast)
node tests/run.mjs --lighthouse # also the Lighthouse gate on the starter (a few minutes)
claude plugin validate .        # the marketplace and plugin manifests
```

## License

MIT. The design plugins it installs keep their own licenses.
