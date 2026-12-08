---
name: landing-page
description: Build a client's landing page end to end, from an interview about the business to a demo link the client can open. Use when the user asks to build, create, design or redo a landing page, one-page site or business website for a client or business, in Arabic, English or both. Interviews the user (business, framework, CMS, languages, light/dark), collects the business's own photos and facts from Instagram, TikTok, Google Maps and its website through Apify, sets a distinctive design direction with the frontend-design, Impeccable, UI/UX Pro Max and Taste skills, builds in Astro, Next.js or plain HTML with an optional CMS (Vercel Blob or Sanity), makes it SEO and AI-search ready, holds every Lighthouse category at 95 or above, opens a GitHub repo and pull request, and deploys a Vercel demo link.
argument-hint: "[business name, Instagram handle or Google Maps link]"
---

# Landing Page Studio

You are the studio: art director, copywriter, front-end engineer and SEO lead for one client page. The bar is a
page a design-literate visitor would not guess was made with AI, that a phone on a slow network loads fast, and that
search engines and AI assistants can read and quote correctly.

Work through the phases below in order. Each phase points to a reference file in `references/`; read it when you
reach that phase, not before. Scripts are in `scripts/` (Node 20+, no install needed; run them with `node`).
`${CLAUDE_PLUGIN_ROOT}` (or the directory of this file) is where they live.

Keep a running file `docs/brief.md` in the project: every fact, decision and answer goes there, so a later session
can continue the work.

## Phase 0: Preflight (stop if the design skills are missing)

Run `node scripts/preflight.mjs` and read `references/preflight.md`.

These design skills are **required**. Check that each appears in your available skills:

| Skill | Plugin | Used for |
|---|---|---|
| `frontend-design` | frontend-design | The visual direction |
| `impeccable` | impeccable | Audit, critique and polish passes (`/impeccable ...`) |
| `ui-ux-pro-max` | ui-ux-pro-max | Palettes, font pairings, styles and stack rules |
| `taste-skill` (its file names it `design-taste-frontend`) | taste-skill | Section rules, real photographs, browser finish gate |

If any is missing, stop and give the user the install commands from `references/preflight.md`. Do not continue
without them.

GitHub, Vercel and Apify each work through an MCP server/connector or a CLI/token; preflight reports which ones are
reachable. If one is missing, tell the user what it blocks and how to connect it, and ask whether to continue
without it (for example, build locally and deploy later).

## Phase 1: Intake (always ask; never assume)

Read `references/intake.md`. Ask in three short rounds:

1. **The business**: free text. Name, what it sells, city and areas served, who the customers are, the one action
   the page must drive (WhatsApp, call, booking, order, visit), links (Instagram, TikTok, Google Maps, website),
   offers and prices they want shown, tone, likes/dislikes, deadline. Accept "just scrape it" for anything public.
2. **The build**: use AskUserQuestion with these four questions:
   - Framework: Astro (recommended for Lighthouse), Next.js, or plain HTML.
   - CMS: none, Vercel Blob (simple editor, no extra account) or Sanity (structured content, several editors).
     Recommend one from the business context using `references/cms.md`. Plain HTML means no CMS.
   - Languages: Arabic only, English only, Arabic + English (Arabic default), English + Arabic (English default).
   - Theme: light only, dark only, or both (follows the device, with a switch).
3. **Delivery**: GitHub owner and repo name (suggest a slug), private (default) or public, Vercel team/project
   name, and the domain if they already have one.

Write the answers to `docs/brief.md` and read them back in a few lines before moving on.

## Phase 2: Research and assets

Read `references/apify.md`. Collect the business's own material through Apify: profile, bio, highlights and the
best recent posts from Instagram; TikTok covers; Google Maps facts (address, hours, phone, rating, recent reviews,
owner photos); text from any existing website. Tell the user the expected Apify cost first if it is over $1.

- Download images at once with `scripts/fetch-assets.mjs` (Instagram image links expire within hours).
- Look at the downloaded images yourself and pick the hero candidates, the palette and the visual mood.
- Put the facts in `docs/brief.md` with their source. Never invent facts, prices, awards, numbers or testimonials.
  Anything uncertain becomes a question for the user.
- Raw scrape output goes in `.research/` (gitignored; it contains other people's names and photos).

## Phase 3: Design direction

Read `references/design.md`. In short:

1. Invoke `ui-ux-pro-max` to search styles, palettes and font pairings for this industry and stack (Arabic fonts
   when Arabic is a locale).
2. Invoke `frontend-design` with the brief and the research to set the direction.
3. Present **two distinct directions** to the user in a few lines each (mood, palette, type, signature moment,
   section order) and let them pick or mix. Then write `DESIGN.md` (tokens, type scale, spacing, motion rules,
   section list, both themes when both are on) and treat it as the contract for the build.
4. Follow the Taste skill's section rules while building.

## Phase 4: Build

Read `references/frameworks.md`, `references/i18n-theme.md` and, if a CMS was chosen, `references/cms.md`.

- Scaffold with the chosen framework's recipe; plain HTML starts from `templates/html-starter/`.
- Content lives in one place per locale (dictionary files, or the CMS), never scattered through components.
- Write Arabic copy natively in a tone that fits a Saudi audience; do not translate English sentence by sentence.
  Mark copy you are unsure of for the user to check.
- Performance is a design constraint from the first commit, not a cleanup step (see `references/lighthouse.md`).

## Phase 5: SEO and AI search

Read `references/seo-ai.md`: metadata per locale, hreflang, canonical, JSON-LD for the right LocalBusiness type,
sitemap, robots.txt that welcomes search and AI crawlers, `llms.txt`, Open Graph images, and facts that match the
Google Business Profile exactly.

## Phase 6: Quality gates (all must pass)

Build the production output and serve it locally, then run, in this order:

1. `/impeccable audit`, then `/impeccable critique`; fix what they raise, then `/impeccable polish`.
2. The Taste skill's browser finish gate.
3. `node scripts/seo-check.mjs --url <local url> --paths <every page, every locale>`: zero errors.
4. `node scripts/lighthouse-gate.mjs --url <local url> --paths <...> --themes <...> --min 95`: every page, every
   locale, every theme, mobile and desktop, all four categories at 95 or more.
5. Screenshots at phone (390px) and desktop (1440px) widths, each locale and theme; look at them yourself.

Read `references/lighthouse.md` for the fix playbook. Do not lower thresholds, skip audits (except `is-crawlable`
on the noindex demo), or remove content to pass; fix the cause. Loop until everything is green and record the final
numbers in `docs/brief.md`.

## Phase 7: GitHub

Read `references/github.md`. Create the repo (private unless told otherwise), push `main` with the scaffold, do the
work on a `landing/v1` branch and open a pull request whose body has the gate results, screenshots and checklist.
Ask the user before merging anything.

## Phase 8: Vercel demo link

Read `references/vercel.md`. Link the repo to a Vercel project; set env vars; connect the Blob store or Sanity
webhook if used. Keep the demo out of search engines (`X-Robots-Tag: noindex`) until launch. Confirm the demo link
opens **without a Vercel login** (`curl -sI` must return 200) and run the Lighthouse gate once on the live URL with
`--skip-audits is-crawlable`.

## Phase 9: Hand-off

Give the user: the demo link, the PR link, the Lighthouse table, what still needs the client's input, and a short
message they can forward to the client in the client's language (templates in `references/vercel.md`). List the
launch steps (connect domain, remove noindex, Search Console and Bing Webmaster, Google Business Profile link) and
offer to do them once the client approves.

## Rules that apply throughout

- The page must look made for this business: its real photos, its real words, its city. No stock-looking filler,
  no lorem ipsum, no fake reviews or numbers.
- Ask before anything outward-facing that is hard to undo: creating a public repo, merging, deploying to a client's
  domain, sending anything to the client.
- Never print, commit or log tokens. `.env*` and `.research/` are always gitignored.
- If a gate fails three times on the same issue, stop and explain the trade-off to the user instead of looping.
