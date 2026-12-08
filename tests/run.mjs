#!/usr/bin/env node
// Tests the skill's scripts against the HTML starter:
//   seo-check passes on the starter and catches broken pages; fetch-assets downloads and dedupes images;
//   apify-run refuses to run without a token; preflight runs; lighthouse-gate scores the starter (with --lighthouse).
//
//   node tests/run.mjs [--lighthouse]
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const skill = join(here, '..', 'plugins', 'landing-page-studio', 'skills', 'landing-page');
const scripts = join(skill, 'scripts');
const starter = join(skill, 'templates', 'html-starter');
const work = mkdtempSync(join(tmpdir(), 'lps-test-'));
let failures = 0;

// Async on purpose: the test servers run in this process, so a blocking spawn would deadlock them.
function node(script, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [join(scripts, script), ...args],
                        { cwd: opts.cwd || work, env: { ...process.env, ...(opts.env || {}) } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `\n${detail}`}`);
  if (!ok) failures++;
}

const server = await serve(starter);
const base = `http://127.0.0.1:${server.address().port}`;
try {
  // 1. the starter passes the SEO check
  let r = await node('seo-check.mjs', ['--url', base, '--paths', '/,/en/']);
  check('seo-check passes on the starter', r.status === 0, r.stdout + r.stderr);

  // 2. a broken copy fails it, for the right reasons
  const broken = join(work, 'broken');
  cpSync(starter, broken, { recursive: true });
  const html = readFileSync(join(broken, 'en', 'index.html'), 'utf8')
    .replace(/<link rel="canonical"[^>]*>/, '')
    .replace('<html lang="en" dir="ltr">', '<html lang="ar">')
    .replace(/<h1>/, '<h1>x</h1><h1>')
    .replace(/<link rel="alternate" hreflang="ar"[^>]*>/, '');
  writeFileSync(join(broken, 'en', 'index.html'), html.replace('<main id="main">', '<main id="main"><img src="/x.jpg">'));
  rmSync(join(broken, 'llms.txt'));
  const bserver = await serve(broken);
  r = await node('seo-check.mjs', ['--url', `http://127.0.0.1:${bserver.address().port}`, '--paths', '/,/en/']);
  bserver.close();
  const out = r.stdout;
  for (const expect of ['no canonical link', 'needs dir="rtl"', '2 <h1> elements', 'image without alt', '/llms.txt',
                        'not reciprocal']) {
    check(`seo-check catches: ${expect}`, r.status === 1 && out.includes(expect), out);
  }

  // 3. fetch-assets downloads images found in scraped JSON, once each, with context
  const imgs = join(work, 'imgs');
  cpSync(starter, imgs, { recursive: true });
  const jpg = Buffer.alloc(6000, 1);
  writeFileSync(join(imgs, 'a.jpg'), jpg);
  writeFileSync(join(imgs, 'b.jpg'), Buffer.alloc(6000, 2));
  const iserver = await serve(imgs);
  const ib = `http://127.0.0.1:${iserver.address().port}`;
  const scrape = [{ username: 'demo', profilePicUrlHD: `${ib}/a.jpg`,
                    latestPosts: [{ caption: 'first post', displayUrl: `${ib}/b.jpg`, images: [`${ib}/a.jpg?dup=1`] },
                                  { caption: 'missing', displayUrl: `${ib}/gone.jpg` }] }];
  writeFileSync(join(work, 'scrape.json'), JSON.stringify(scrape));
  r = await node('fetch-assets.mjs', [join(work, 'scrape.json'), join(work, 'out'), '--prefix', 'ig']);
  iserver.close();
  const manifest = existsSync(join(work, 'out', 'manifest.json')) ? JSON.parse(readFileSync(join(work, 'out', 'manifest.json'), 'utf8')) : [];
  check('fetch-assets saves each image once', r.status === 0 && manifest.length === 2, r.stdout + r.stderr);
  check('fetch-assets keeps the post caption', manifest.some((m) => m.context.caption === 'first post'), JSON.stringify(manifest));

  // 4. apify-run needs a token and says so
  r = await node('apify-run.mjs', ['apify/instagram-profile-scraper', '{"usernames":["x"]}', join(work, 'x.json')],
           { env: { APIFY_TOKEN: '' } });
  check('apify-run refuses without APIFY_TOKEN', r.status === 2 && r.stderr.includes('APIFY_TOKEN'), r.stderr);

  // 5. preflight runs and reports
  r = await node('preflight.mjs', []);
  check('preflight runs', r.status === 0 && r.stdout.includes('Chrome / Chromium / Edge'), r.stdout + r.stderr);

  // 6. the Lighthouse gate (slow: about a minute per row)
  if (process.argv.includes('--lighthouse')) {
    r = await node('lighthouse-gate.mjs', ['--url', base, '--paths', '/,/en/', '--themes', 'light,dark', '--min', '95',
                                     '--out', join(work, 'lh')]);
    console.log(r.stdout);
    check('lighthouse-gate: the starter scores 95+ everywhere', r.status === 0, r.stderr.slice(-2000));
  }
} finally {
  server.close();
  rmSync(work, { recursive: true, force: true });
}
console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
