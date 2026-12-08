# Design direction

The four design skills do the heavy lifting; this file says how to combine them so they don't fight.

| Step | Skill | What to ask it for |
|---|---|---|
| Reference search | `ui-ux-pro-max` | Styles, palettes and font pairings for the industry, the audience and the stack. Give it the photos' mood and the brand colours you found. Ask for Arabic-capable fonts when Arabic is a locale. |
| Direction | `frontend-design` | The visual direction from the brief, research and references: palette, type, layout idea, one signature moment. |
| Section rules | `taste-skill` (`design-taste-frontend`) | One idea per section, real photographs, plain copy, equal edges, hero entrance and one or two "moments"; its browser checker at the end. |
| Review | `impeccable` | `/impeccable audit` and `/impeccable critique` on the built page, then `/impeccable polish`. Use its other commands (typeset, colorize, arrange, animate...) for targeted fixes. |

Only **one** skill sets the direction (frontend-design). The others inform it or check it. If they disagree, the
brief and the business's own material win, then Lighthouse.

## Two directions, then commit

Show the user two directions that differ in more than colour. For each: a name, mood in one line, palette (hex),
type pairing (Arabic + Latin), layout idea, signature moment, section order. Let them pick or mix, then write
`DESIGN.md`:

- tokens: colours (light and dark when both themes), radius, shadow, spacing scale, type scale (fluid `clamp()`),
  font families with weights actually used;
- layout grid and max widths, section rhythm;
- motion rules: durations, easing, what moves and what never moves; all of it off under `prefers-reduced-motion`;
- the section list with the job of each section;
- the "never" list for this page (see below).

## The landing page skeleton (adapt; don't fill every slot)

1. Hero: who they are + the promise in the visitor's words + the call to action + a real photo.
2. Proof early: rating with count and source, years, clients, a recognisable fact.
3. Services/products: 3 to 6, each with a photo or a precise detail, not an icon grid.
4. How it works / what to expect (booking, delivery, visit).
5. The place or the team (real photos), location and hours, map as a static image or a click-to-load facade.
6. FAQ answering real questions (also feeds AI answers and FAQPage data).
7. Final call to action + contact, sticky WhatsApp/call button on phones.

## Never (the AI-slop tells)

- purple/blue gradients, glassmorphism cards, glowing blobs, gradient text headlines;
- cream background + terracotta accent as a default, Inter centred everywhere, emoji as icons;
- a grid of identical icon cards; "Welcome to X" headlines; "Elevate", "Unlock", "Seamless", "نرتقي بتجربتك";
- stock photos or AI images standing in for the business; fake testimonials, fake logos, fake numbers;
- animation on everything, scroll-jacking, parallax that hurts performance;
- left accent bars on cards, pill badges above every heading.

## Arabic typography

- Arabic-first fonts with a matching Latin: IBM Plex Sans Arabic, Readex Pro, Noto Kufi Arabic, Noto Naskh Arabic,
  Alexandria, Almarai, Rubik, Baloo Bhaijaan 2 (friendly), El Messiri or Lalezar (display only), Amiri (classical).
  Cairo and Tajawal are everywhere; use them only if the brand already does.
- Never letter-space Arabic (it breaks letter joins) and never fake bold or italic; Arabic has no capitals, so
  don't rely on uppercase for hierarchy.
- Line-height 1.6 to 1.9 for Arabic body, slightly larger sizes than Latin for the same visual weight.
- Mixed-direction strings (phone numbers, prices, English brand names) go in `<bdi>` or `dir="ltr"` spans.
- Choose digits once: Western (0-9, most common on Saudi sites) or Arabic-Indic (٠-٩); be consistent.

## Motion that survives Lighthouse

CSS transitions and `@keyframes` for entrances; `IntersectionObserver` for reveal-on-scroll; the View Transitions
API for theme/locale switches. Reach for GSAP/Lenis/Three.js only for one signature moment, loaded after the page
is interactive, and never for the hero's first paint. Animate `transform` and `opacity` only.
