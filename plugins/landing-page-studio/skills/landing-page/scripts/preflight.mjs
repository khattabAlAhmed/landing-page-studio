#!/usr/bin/env node
// Checks the local tools Landing Page Studio uses. Prints what is present; never prints a token's value.
// MCP servers (GitHub, Vercel, Apify) and the design skills can't be seen from here: Claude checks those itself.
import { spawnSync } from 'node:child_process';
import { findChrome } from './lib/chrome.mjs';

const win = process.platform === 'win32';
function run(cmd, args) {
  const r = spawnSync(win ? `${cmd}.cmd` : cmd, args, { encoding: 'utf8', shell: win, timeout: 20_000 });
  if (r.error || r.status === null) {
    const r2 = win ? spawnSync(cmd, args, { encoding: 'utf8', shell: true, timeout: 20_000 }) : r;
    return { ok: r2.status === 0, out: `${r2.stdout || ''}${r2.stderr || ''}`.trim(), missing: !!r2.error || r2.status === 127 };
  }
  return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}`.trim(), missing: r.status === 127 };
}

const rows = [];
const add = (name, ok, detail, blocks) => rows.push({ name, ok, detail, blocks });

const major = Number(process.versions.node.split('.')[0]);
add('Node.js 20+', major >= 20, `v${process.versions.node}`, 'everything');
const git = run('git', ['--version']);
add('git', git.ok, git.ok ? git.out : 'not found', 'repo and PRs');

const gh = run('gh', ['auth', 'status']);
add('GitHub CLI logged in', gh.ok, gh.ok ? 'gh auth status ok' : (gh.missing ? 'gh not installed' : 'gh not logged in: run gh auth login'),
  'repo and PRs (unless the GitHub MCP server is connected)');

const vercel = run('vercel', ['--version']);
const vercelToken = Boolean(process.env.VERCEL_TOKEN);
add('Vercel CLI or VERCEL_TOKEN', vercel.ok || vercelToken,
  [vercel.ok ? `vercel ${vercel.out.split('\n').pop()}` : 'vercel CLI not installed (npx vercel@latest works)',
   vercelToken ? 'VERCEL_TOKEN set' : 'VERCEL_TOKEN not set'].join('; '),
  'demo link (unless the Vercel MCP server is connected)');

add('APIFY_TOKEN', Boolean(process.env.APIFY_TOKEN), process.env.APIFY_TOKEN ? 'set' : 'not set',
  'scraping photos and facts (unless the Apify MCP server has the actors)');

const chrome = findChrome();
add('Chrome / Chromium / Edge', Boolean(chrome), chrome || 'not found: install Chrome or set CHROME_PATH', 'Lighthouse gate');

const npx = run('npx', ['--version']);
add('npx', npx.ok, npx.ok ? `npx ${npx.out}` : 'not found', 'Lighthouse gate and scaffolding');

const w = Math.max(...rows.map((r) => r.name.length));
for (const r of rows) console.log(`${r.ok ? 'ok  ' : 'MISS'}  ${r.name.padEnd(w)}  ${r.detail}${r.ok ? '' : `  -> blocks: ${r.blocks}`}`);
console.log('\nAlso check in this session: the design skills (frontend-design, impeccable, ui-ux-pro-max,'
  + ' design-taste-frontend) and any GitHub / Vercel / Apify MCP tools.');
process.exit(rows.find((r) => !r.ok && r.name.startsWith('Node')) ? 1 : 0);
