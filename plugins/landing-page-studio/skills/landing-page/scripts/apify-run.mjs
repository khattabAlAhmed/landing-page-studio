#!/usr/bin/env node
// Runs an Apify actor and saves its dataset items, for sessions without an Apify MCP tool for that actor.
// Needs APIFY_TOKEN in the environment; the token goes in a header and is never printed.
//
//   node apify-run.mjs <user/actor> '<input JSON>' | @input.json  <out.json> [--timeout 300]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const [actor, rawInput, out, ...rest] = process.argv.slice(2);
if (!actor || !rawInput || !out) {
  console.error("usage: apify-run.mjs <user/actor> '<input JSON>' | @file.json <out.json> [--timeout 300]");
  process.exit(2);
}
const token = process.env.APIFY_TOKEN;
if (!token) {
  console.error('APIFY_TOKEN is not set. Set it in your environment (Apify Console -> Settings -> API & Integrations),'
    + ' or use the Apify MCP tools.');
  process.exit(2);
}
const timeout = Number(rest[rest.indexOf('--timeout') + 1]) || 300;
const input = JSON.parse(rawInput.startsWith('@') ? readFileSync(rawInput.slice(1), 'utf8') : rawInput);
const id = actor.replace('/', '~');
const url = `https://api.apify.com/v2/acts/${encodeURIComponent(id)}/run-sync-get-dataset-items?timeout=${timeout}&clean=true`;

const started = Date.now();
const res = await fetch(url, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(input),
  signal: AbortSignal.timeout((timeout + 30) * 1000),
});
const body = await res.text();
if (!res.ok) {
  let msg = body.slice(0, 500);
  try { msg = JSON.parse(body).error?.message || msg; } catch { /* keep raw */ }
  console.error(`${actor}: HTTP ${res.status}: ${msg}`);
  process.exit(1);
}
const items = JSON.parse(body);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(items, null, 2));
console.log(`${actor}: ${items.length} item(s) in ${Math.round((Date.now() - started) / 1000)} s -> ${out}`);
