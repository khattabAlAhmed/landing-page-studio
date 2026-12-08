#!/usr/bin/env node
// Downloads every image found in Apify output (Instagram, TikTok, Google Maps, Facebook) into a folder, once each,
// and writes manifest.json with where each came from. Instagram/TikTok image links expire: run it right after
// the scrape.
//
//   node fetch-assets.mjs <scrape.json> [more.json ...] <out dir> [--max 80] [--prefix ig]
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';

const argv = process.argv.slice(2);
const flags = {};
const pos = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) flags[argv[i].slice(2)] = argv[++i];
  else pos.push(argv[i]);
}
if (pos.length < 2) {
  console.error('usage: fetch-assets.mjs <scrape.json> [more.json ...] <out dir> [--max 80] [--prefix name]');
  process.exit(2);
}
const outDir = pos.pop();
const max = Number(flags.max || 80);
mkdirSync(outDir, { recursive: true });

const IMAGE_KEY = /(pic|image|img|photo|display|cover|avatar|thumbnail|logo)/i;
const IMAGE_URL = /^https?:\/\/\S+\.(jpe?g|png|webp|avif|heic)(\?|$)/i;
const CONTEXT_KEYS = ['caption', 'text', 'timestamp', 'createTime', 'publishedAt', 'likesCount', 'diggCount', 'type',
  'username', 'ownerUsername', 'title', 'url', 'shortCode', 'webVideoUrl'];

// Find image URLs with the nearest object's context (caption, date, likes...).
function collect(node, ctx, found, key = '') {
  if (Array.isArray(node)) { node.forEach((x) => collect(x, ctx, found, key)); return; }
  if (node && typeof node === 'object') {
    const here = { ...ctx };
    for (const k of CONTEXT_KEYS) if (typeof node[k] === 'string' || typeof node[k] === 'number') here[k] = node[k];
    for (const [k, v] of Object.entries(node)) collect(v, here, found, k);
    return;
  }
  if (typeof node === 'string' && /^https?:\/\//i.test(node) && (IMAGE_URL.test(node) || IMAGE_KEY.test(key))
      && !/\.(mp4|mov|m3u8)(\?|$)/i.test(node)) {
    found.push({ url: node, key, context: ctx });
  }
}

const found = [];
for (const file of pos) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  collect(data, { source: basename(file) }, found);
}
// Prefer the large versions: HD profile pictures and post images before thumbnails.
const rank = (f) => (/hd|display|images|imageUrls|cover/i.test(f.key) ? 0 : /thumbnail|avatar/i.test(f.key) ? 2 : 1);
found.sort((a, b) => rank(a) - rank(b));

let sharp = null;
try { sharp = createRequire(join(process.cwd(), 'noop.js'))('sharp'); } catch { /* optional */ }

const manifestPath = join(outDir, 'manifest.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : [];
const known = new Set(manifest.map((m) => m.sha1));
const seenUrls = new Set();
const prefix = flags.prefix || 'img';
let n = manifest.length;
let saved = 0;
let failed = 0;

for (const f of found) {
  if (saved >= max) break;
  const key = f.url.split('?')[0];
  if (seenUrls.has(key)) continue;
  seenUrls.add(key);
  try {
    const r = await fetch(f.url, { headers: { 'user-agent': 'Mozilla/5.0 (landing-page-studio asset fetch)' } });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/')) { failed++; continue; }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 4000) continue; // tracking pixels and tiny icons
    const sha1 = createHash('sha1').update(buf).digest('hex');
    if (known.has(sha1)) continue;
    known.add(sha1);
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif',
                  'image/heic': 'heic' }[type.split(';')[0]] || 'jpg';
    const name = `${prefix}-${String(++n).padStart(3, '0')}.${ext}`;
    writeFileSync(join(outDir, name), buf);
    const entry = { file: name, sha1, bytes: buf.length, source_url: f.url, found_in: f.context.source, field: f.key,
                    context: Object.fromEntries(Object.entries(f.context).filter(([k]) => k !== 'source')) };
    if (sharp) {
      try { const m = await sharp(buf).metadata(); entry.width = m.width; entry.height = m.height; } catch { /* skip */ }
    }
    manifest.push(entry);
    saved++;
  } catch {
    failed++;
  }
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log(`${found.length} image links found, ${saved} new images saved to ${outDir}` +
  `${failed ? `, ${failed} failed (expired links: scrape again)` : ''}${sharp ? '' : ' (install sharp in the project to record sizes)'}`);
