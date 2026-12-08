#!/usr/bin/env node
// SEO and AI-readiness check of the served pages: metadata, hreflang, canonical, Open Graph, headings, images,
// JSON-LD, robots.txt, sitemap and llms.txt. Errors make the exit code 1; warnings don't.
//
//   node seo-check.mjs --url http://localhost:4321 --paths /,/en/ [--allow-noindex] [--json]
const BUSINESS_TYPES = /LocalBusiness|Store|Restaurant|CafeOrCoffeeShop|Bakery|BarOrPub|FastFoodRestaurant|MedicalClinic|Dentist|Physician|Optician|Pharmacy|BeautySalon|HairSalon|NailSalon|DaySpa|HealthAndBeautyBusiness|ExerciseGym|SportsActivityLocation|RealEstateAgent|GeneralContractor|HomeAndConstructionBusiness|Electrician|Plumber|HousePainter|RoofingContractor|AutoRepair|AutomotiveBusiness|DryCleaningOrLaundry|Florist|FurnitureStore|ProfessionalService|LegalService|Attorney|AccountingService|FinancialService|TravelAgency|LodgingBusiness|Hotel|ChildCare|EducationalOrganization|Organization/;

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const [k, inline] = a.slice(2).split('=', 2);
    out[k] = inline ?? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true');
  }
  return out;
}

const opt = args(process.argv.slice(2));
if (!opt.url) {
  console.error('usage: seo-check.mjs --url <base url> --paths /,/en/ [--allow-noindex] [--json]');
  process.exit(2);
}
const base = new URL(opt.url.replace(/\/+$/, '') + '/');
const paths = (opt.paths || '/').split(',').map((p) => p.trim()).filter(Boolean);
const results = [];
const err = (where, msg) => results.push({ level: 'error', where, msg });
const warn = (where, msg) => results.push({ level: 'warn', where, msg });

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) || [];
const meta = (html, key, val) => tags(html, 'meta').find((t) => (attr(t, key) || '').toLowerCase() === val.toLowerCase());
const metaContent = (html, key, val) => {
  const t = meta(html, key, val);
  return t ? attr(t, 'content') : null;
};
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const text = (s) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const normPath = (p) => {
  let x = p.replace(/\/index\.html?$/, '/');
  if (!x.endsWith('/') && !/\.[a-z0-9]+$/i.test(x)) x += '/';
  return x;
};
const pathOf = (u) => {
  try { return normPath(new URL(u, base).pathname); } catch { return null; }
};
const isAbs = (u) => /^https?:\/\//i.test(u || '');
const local = (u) => { // fetch final-domain URLs from the server under test
  const x = new URL(u, base);
  return new URL(x.pathname + x.search, base).toString();
};

async function get(u) {
  try {
    const r = await fetch(u, { redirect: 'follow', headers: { 'user-agent': 'landing-page-studio-seo-check' } });
    return { status: r.status, headers: r.headers, body: await r.text() };
  } catch (e) {
    return { status: 0, headers: new Headers(), body: '', error: e.message };
  }
}

const alternates = new Map(); // page path -> Map(hreflang -> path)

for (const p of paths) {
  const where = p;
  const url = new URL(p.replace(/^\//, ''), base).toString();
  const res = await get(url);
  if (res.status !== 200) { err(where, `status ${res.status}${res.error ? ` (${res.error})` : ''}`); continue; }
  const html = res.body;
  const htmlTag = tags(html, 'html')[0] || '';
  const lang = attr(htmlTag, 'lang');
  const dir = attr(htmlTag, 'dir');
  if (!lang) err(where, '<html> has no lang');
  if (lang && /^(ar|fa|he|ur)\b/i.test(lang) && (dir || '').toLowerCase() !== 'rtl') err(where, `lang="${lang}" needs dir="rtl"`);

  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
  if (!title || !text(title)) err(where, 'no <title>');
  else if (text(title).length > 65) warn(where, `title is ${text(title).length} characters (aim for 50-60)`);
  else if (text(title).length < 20) warn(where, `title is short (${text(title).length} characters)`);

  const desc = metaContent(html, 'name', 'description');
  if (!desc) err(where, 'no meta description');
  else if (desc.length < 50 || desc.length > 170) warn(where, `meta description is ${desc.length} characters (aim for 70-160)`);

  if (!metaContent(html, 'name', 'viewport')) err(where, 'no meta viewport');
  const robots = (metaContent(html, 'name', 'robots') || '') + ' ' + (res.headers.get('x-robots-tag') || '');
  if (/noindex/i.test(robots) && !opt['allow-noindex']) err(where, 'page is noindex (meta robots or X-Robots-Tag)');

  const canonTag = tags(html, 'link').find((t) => (attr(t, 'rel') || '').toLowerCase() === 'canonical');
  const canon = canonTag && attr(canonTag, 'href');
  if (!canon) err(where, 'no canonical link');
  else if (!isAbs(canon)) err(where, `canonical is not absolute: ${canon}`);
  else if (pathOf(canon) !== normPath(new URL(url).pathname)) err(where, `canonical points elsewhere: ${canon}`);

  const alts = new Map();
  for (const t of tags(html, 'link').filter((t) => (attr(t, 'rel') || '').toLowerCase() === 'alternate' && attr(t, 'hreflang'))) {
    const hl = attr(t, 'hreflang');
    const href = attr(t, 'href');
    if (!isAbs(href)) err(where, `hreflang ${hl} href is not absolute: ${href}`);
    alts.set(hl.toLowerCase(), pathOf(href));
  }
  alternates.set(normPath(new URL(url).pathname), alts);
  if (paths.length > 1 || alts.size) {
    if (!alts.size) err(where, 'no hreflang alternates');
    else {
      if (!alts.has('x-default')) err(where, 'hreflang has no x-default');
      if (![...alts.values()].includes(normPath(new URL(url).pathname))) err(where, 'hreflang does not list the page itself');
    }
  }

  for (const [k, v] of [['property', 'og:title'], ['property', 'og:description'], ['property', 'og:image'],
                        ['property', 'og:url'], ['property', 'og:type'], ['name', 'twitter:card']]) {
    const c = metaContent(html, k, v);
    if (!c) err(where, `no ${v}`);
    else if ((v === 'og:image' || v === 'og:url') && !isAbs(c)) err(where, `${v} is not absolute: ${c}`);
  }
  if (!metaContent(html, 'property', 'og:locale')) warn(where, 'no og:locale');
  if (!metaContent(html, 'property', 'og:image:alt')) warn(where, 'no og:image:alt');

  const h1s = html.match(/<h1\b/gi) || [];
  if (h1s.length !== 1) err(where, `${h1s.length} <h1> elements (need exactly 1)`);
  if (!/<main\b/i.test(html)) warn(where, 'no <main> landmark');

  for (const img of tags(html, 'img')) {
    const src = attr(img, 'src') || attr(img, 'srcset') || '(no src)';
    if (attr(img, 'alt') === null) err(where, `image without alt: ${src.slice(0, 80)}`);
    if ((attr(img, 'width') === null || attr(img, 'height') === null) && !/aspect-ratio/i.test(attr(img, 'style') || '')) {
      warn(where, `image without width/height: ${src.slice(0, 80)}`);
    }
  }
  for (const a of html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || []) {
    const open = a.match(/<a\b[^>]*>/i)[0];
    if (attr(open, 'href') === null) warn(where, `link without href: ${text(a).slice(0, 40)}`);
    if (!text(a) && !attr(open, 'aria-label') && !/<img\b[^>]*\salt="[^"]+"/i.test(a)) {
      err(where, `link without accessible text: ${attr(open, 'href')}`);
    }
  }

  const ld = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  if (!ld.length) err(where, 'no JSON-LD structured data');
  const nodes = [];
  for (const block of ld) {
    try {
      const data = JSON.parse(block);
      const walk = (x) => {
        if (Array.isArray(x)) x.forEach(walk);
        else if (x && typeof x === 'object') { if (x['@type']) nodes.push(x); Object.values(x).forEach(walk); }
      };
      walk(data);
    } catch (e) {
      err(where, `JSON-LD does not parse: ${e.message}`);
    }
  }
  const types = (n) => [].concat(n['@type']).join(' ');
  const biz = nodes.find((n) => BUSINESS_TYPES.test(types(n)));
  if (ld.length && !biz) err(where, 'JSON-LD has no business (LocalBusiness or subtype) node');
  if (biz) {
    for (const f of ['name', 'url', 'telephone', 'address']) if (!biz[f]) warn(where, `business JSON-LD has no ${f}`);
    if (biz.aggregateRating || biz.review) warn(where, 'business JSON-LD marks up ratings/reviews (not eligible for a LocalBusiness; show them as text)');
  }
  if (/FAQPage/.test(nodes.map(types).join(' '))) {
    const faq = nodes.find((n) => /FAQPage/.test(types(n)));
    for (const q of [].concat(faq.mainEntity || [])) {
      const name = (q.name || '').trim();
      if (name && !text(html).includes(name.slice(0, 25))) warn(where, `FAQ question not visible on the page: ${name.slice(0, 50)}`);
    }
  }
}

// hreflang reciprocity: every alternate a page lists must list that page back
for (const [page, alts] of alternates) {
  for (const [hl, target] of alts) {
    if (hl === 'x-default' || target === page) continue;
    const back = alternates.get(target);
    if (!back) warn(page, `hreflang ${hl} points to ${target}, which was not checked (add it to --paths)`);
    else if (![...back].some(([k, v]) => k !== 'x-default' && v === page)) {
      err(page, `hreflang ${hl} -> ${target} is not reciprocal`);
    }
  }
}

// site files
const robots = await get(new URL('robots.txt', base).toString());
let sitemapUrls = [];
if (robots.status !== 200) err('/robots.txt', `status ${robots.status}`);
else {
  const groups = robots.body.split(/\n(?=\s*user-agent)/i);
  const star = groups.find((g) => /user-agent:\s*\*/i.test(g)) || '';
  if (/^\s*disallow:\s*\/\s*$/im.test(star)) err('/robots.txt', 'User-agent: * is disallowed from the whole site');
  sitemapUrls = [...robots.body.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
  if (!sitemapUrls.length) err('/robots.txt', 'no Sitemap: line');
}
if (!sitemapUrls.length) sitemapUrls = [new URL('sitemap.xml', base).toString()];
const inSitemap = new Set();
const seen = new Set();
let sitemapOk = false;
async function readSitemap(u, depth = 0) {
  if (seen.has(u) || depth > 2) return;
  seen.add(u);
  const r = await get(local(u));
  if (r.status !== 200) { err('sitemap', `${u}: status ${r.status}`); return; }
  sitemapOk = true;
  const locs = [...r.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => decode(m[1]));
  if (/<sitemapindex/i.test(r.body)) for (const l of locs) await readSitemap(l, depth + 1);
  else for (const l of locs) inSitemap.add(pathOf(l));
}
for (const s of sitemapUrls) await readSitemap(s);
if (sitemapOk) for (const p of paths) if (!inSitemap.has(normPath(p))) err('sitemap', `${p} is not in the sitemap`);

const llms = await get(new URL('llms.txt', base).toString());
if (llms.status !== 200) err('/llms.txt', `status ${llms.status} (add an llms.txt for AI assistants)`);
else if (llms.body.trim().length < 200) warn('/llms.txt', 'llms.txt is very short');

const errors = results.filter((r) => r.level === 'error');
if (opt.json) console.log(JSON.stringify(results, null, 2));
else {
  for (const r of results) console.log(`${r.level === 'error' ? 'ERROR' : 'warn '}  ${r.where}  ${r.msg}`);
  console.log(`\n${errors.length} error(s), ${results.length - errors.length} warning(s) on ${paths.length} page(s)`);
}
process.exit(errors.length ? 1 : 0);
