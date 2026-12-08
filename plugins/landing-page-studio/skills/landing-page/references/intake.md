# Intake

Three short rounds. Ask in the user's language (Arabic if they write in Arabic). Do not ask what the research can
answer; say "I'll take this from their Instagram/Maps unless you tell me otherwise".

## Round 1: the business (free text)

Ask for whatever they have; all optional except the name and one link:

1. Business name (as customers know it, in Arabic and/or English).
2. What they sell or do, the 3 to 6 main services/products, and what makes them different.
3. City, district, areas served; one branch or several.
4. Who the customers are (age, women/men/families, businesses, budget level).
5. **The one action** the page must drive: WhatsApp message, phone call, booking, online order, store visit,
   quote request. Plus the number/link for it.
6. Links: Instagram, TikTok, Snapchat, X, Google Maps, existing website, delivery apps.
7. Offers, prices or packages to show (or "no prices").
8. Tone: formal, warm, playful, luxurious, technical... and any words to use or avoid.
9. Brand assets they can send: logo file (SVG/PNG), colours, fonts, photos, menu/catalogue PDF.
10. Pages or sites they like (and why), and anything they hate.
11. Deadline, and whether this is a pitch demo (we approach the client) or an ordered project.

## Round 2: the build (AskUserQuestion, four questions in one call)

- **Framework** (header "Framework"):
  - Astro (Recommended): static HTML, almost no JavaScript, the easiest path to Lighthouse 95+; works with both CMSs.
  - Next.js: when the client will grow into an app (accounts, bookings, dashboards) or the team knows React.
  - Plain HTML: one static page, no build step; no CMS.
- **CMS** (header "CMS"): recommend from the business (see `cms.md`) and put "(Recommended)" on that option:
  - No CMS: content in the code; changes go through us.
  - Vercel Blob: a small password-protected editor for texts and photos; no extra account; the site rebuilds after
    each save.
  - Sanity: a full editor for frequent updates, several editors, menus/catalogues, blog.
- **Languages** (header "Languages"): Arabic + English (Arabic default), English + Arabic (English default),
  Arabic only, English only.
- **Theme** (header "Theme"): both (follows the device, with a switch), light only, dark only.

If they pick plain HTML with a CMS, explain it needs Astro or Next.js and ask again.

## Round 3: delivery

- GitHub owner (user or organisation) and repo name: suggest `<business-slug>-landing`.
- Private (default) or public repo.
- Vercel team (if several) and project name (default: the repo name).
- Domain, if they own one (used for canonical URLs from the start; the demo uses the Vercel URL).
- Who approves: the user alone, or the client too (affects the hand-off message).

## Write it down

Create `docs/brief.md`:

```markdown
# <Business> landing page
## Business
...facts, each with its source: (user) / (instagram) / (maps) / (website)
## Goal and call to action
## Audience and tone
## Build
framework: astro | next | html
cms: none | vercel-blob | sanity
locales: [ar, en]  default: ar
theme: both | light | dark
## Delivery
repo: owner/name (private)   vercel: team/project   domain: ...
## Open questions
## Decisions log
## Gate results
```

Read back a five-line summary and continue unless the user corrects something.
