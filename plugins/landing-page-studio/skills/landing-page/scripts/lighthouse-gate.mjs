#!/usr/bin/env node
// Lighthouse gate: every path x theme x (mobile, desktop) must score >= --min in performance, accessibility,
// best-practices and SEO. Writes .lighthouse/summary.md, summary.json and the full reports.
//
//   node lighthouse-gate.mjs --url http://localhost:4321 --paths /,/en/ [--themes light,dark] [--min 95]
//                            [--runs 1] [--forms mobile,desktop] [--skip-audits is-crawlable] [--out .lighthouse]
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findChrome } from './lib/chrome.mjs';

const LIGHTHOUSE = 'lighthouse@13.6.0';
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const SHORT = { performance: 'Perf', accessibility: 'A11y', 'best-practices': 'BP', seo: 'SEO' };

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
  console.error('usage: lighthouse-gate.mjs --url <base url> [--paths /,/en/] [--themes light,dark] [--min 95] [--runs 1]');
  process.exit(2);
}
const base = opt.url.replace(/\/+$/, '');
const paths = (opt.paths || '/').split(',').map((p) => p.trim()).filter(Boolean);
const themes = opt.themes ? opt.themes.split(',').map((t) => t.trim()).filter(Boolean) : [null];
const forms = (opt.forms || 'mobile,desktop').split(',').map((f) => f.trim());
const min = Number(opt.min || 95);
const runs = Math.max(1, Number(opt.runs || 1));
const outDir = opt.out || '.lighthouse';
mkdirSync(outDir, { recursive: true });

const chrome = findChrome();
const env = { ...process.env };
if (chrome) env.CHROME_PATH = chrome;
else console.warn('No Chrome/Chromium/Edge found; Lighthouse will try its own search (set CHROME_PATH to help).');

function pageUrl(path, theme) {
  const u = new URL(base + (path.startsWith('/') ? path : `/${path}`));
  if (theme) u.searchParams.set('theme', theme);
  return u.toString();
}

function slug(s) {
  return s.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 80) || 'root';
}

function runLighthouse(url, form, file) {
  const flags = [
    '-y', LIGHTHOUSE, url,
    '--output=json', `--output-path=${file}`, '--quiet',
    `--only-categories=${CATEGORIES.join(',')}`,
    '--chrome-flags=--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage',
    '--max-wait-for-load=60000',
  ];
  if (form === 'desktop') flags.push('--preset=desktop');
  if (opt['skip-audits']) flags.push(`--skip-audits=${opt['skip-audits']}`);
  const win = process.platform === 'win32';
  const cmd = win ? 'npx.cmd' : 'npx';
  const finalArgs = win ? flags.map((f) => (/\s/.test(f) ? `"${f}"` : f)) : flags;
  const r = spawnSync(cmd, finalArgs, { env, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', shell: win,
                                        timeout: 240_000 });
  if (r.status !== 0) {
    throw new Error(`lighthouse failed for ${url} (${form}): ${(r.stderr || r.stdout || r.error || '').toString().trim().slice(-600)}`);
  }
  return JSON.parse(readFileSync(file, 'utf8'));
}

function median(xs) {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function failingAudits(report, category) {
  const refs = report.categories[category].auditRefs.filter((r) => r.weight > 0);
  return refs
    .map((r) => ({ ...report.audits[r.id], weight: r.weight }))
    .filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'notApplicable')
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 6)
    .map((a) => `${a.id}${a.displayValue ? ` (${a.displayValue})` : ''}: ${a.title}`);
}

const rows = [];
let failed = false;
for (const path of paths) {
  for (const theme of themes) {
    for (const form of forms) {
      const url = pageUrl(path, theme);
      const scores = Object.fromEntries(CATEGORIES.map((c) => [c, []]));
      let last;
      for (let i = 0; i < runs; i++) {
        const file = join(outDir, `${slug(url)}-${form}-${i + 1}.json`);
        process.stderr.write(`lighthouse ${form} ${url} (run ${i + 1}/${runs})...\n`);
        try {
          last = runLighthouse(url, form, file);
        } catch (e) {
          console.error(e.message);
          failed = true;
          last = null;
          break;
        }
        if (last.runtimeError) {
          console.error(`runtime error on ${url}: ${last.runtimeError.message}`);
        }
        for (const c of CATEGORIES) scores[c].push(Math.round((last.categories[c]?.score ?? 0) * 100));
      }
      if (!last) {
        rows.push({ path, theme, form, scores: null, issues: ['Lighthouse did not run'] });
        continue;
      }
      const med = Object.fromEntries(CATEGORIES.map((c) => [c, median(scores[c])]));
      const issues = [];
      for (const c of CATEGORIES) {
        if (med[c] < min) {
          failed = true;
          issues.push(`${SHORT[c]} ${med[c]}: ${failingAudits(last, c).join('; ') || 'see report'}`);
        }
      }
      rows.push({ path, theme, form, scores: med, issues });
    }
  }
}

const head = `| Page | Theme | Device | ${CATEGORIES.map((c) => SHORT[c]).join(' | ')} | |`;
const sep = `|---|---|---|${CATEGORIES.map(() => '---').join('|')}|---|`;
const lines = rows.map((r) => {
  const cells = r.scores ? CATEGORIES.map((c) => String(r.scores[c])) : CATEGORIES.map(() => '-');
  return `| ${r.path} | ${r.theme || '-'} | ${r.form} | ${cells.join(' | ')} | ${r.issues.length ? 'FAIL' : 'ok'} |`;
});
const issues = rows.filter((r) => r.issues.length)
  .map((r) => `- ${r.path} ${r.theme || ''} ${r.form}: ${r.issues.join(' / ')}`);
const md = [
  `Lighthouse ${LIGHTHOUSE.split('@')[1]}, minimum ${min} in every category, ${runs} run(s) per row (median)`,
  '', head, sep, ...lines, '', ...(issues.length ? ['Below the minimum:', ...issues] : ['Every row passes.']), '',
].join('\n');
writeFileSync(join(outDir, 'summary.md'), md);
writeFileSync(join(outDir, 'summary.json'), JSON.stringify({ min, runs, rows }, null, 2));
console.log(md);
process.exit(failed ? 1 : 0);
