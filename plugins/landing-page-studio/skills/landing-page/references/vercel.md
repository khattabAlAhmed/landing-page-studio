# Vercel: project, demo link, launch

Use the Vercel MCP tools when this session has them; otherwise the `vercel` CLI (`npx vercel@latest`, logged in with
`vercel login` or `VERCEL_TOKEN` in the environment). Never print the token.

## Project linked to the repo

- MCP: create the project from the GitHub repo (the tool that creates a project from a Git repository), framework
  preset auto-detected.
- CLI: `vercel link --yes --project <name>` then `vercel git connect` (the Vercel GitHub app must have access to the
  repo; if it doesn't, the user grants it at vercel.com → the GitHub integration settings).
- Env vars from the CMS setup: `vercel env add <NAME> production` (and `preview`), or the MCP env tool.
- With Git connected: every push to a PR branch makes a **Preview** deployment; every merge to `main` makes the
  **Production** deployment.

## Keep the demo out of search engines

Until launch, `vercel.json` in the repo:

```json
{
  "headers": [
    { "source": "/(.*)", "headers": [{ "key": "X-Robots-Tag", "value": "noindex, nofollow" }] }
  ]
}
```

(For plain HTML, merge this with the starter's `vercel.json`.) Local gates run without it, so the SEO score is
measured as it will be at launch.

## The demo link for the client

1. The user reviews the PR's Preview deployment (Vercel posts it on the PR; or read it with the MCP/CLI).
   Previews usually sit behind Vercel's login (Deployment Protection), which is fine for the user, not for a client.
2. After the user approves and you merge, the Production deployment lives at `https://<project>.vercel.app`. That is
   the demo link.
3. **Verify it is public**: `curl -sI https://<project>.vercel.app` must return `200`, not `401`/`403` or a redirect
   to a Vercel login page. If it is protected, tell the user and offer: change Deployment Protection for the project
   so production is public, or create a shareable link (protection bypass) for the client. Don't change protection
   settings without asking.
4. Run the gate on it once: `node scripts/lighthouse-gate.mjs --url https://<project>.vercel.app --paths <...>
   --skip-audits is-crawlable`.

## Message to forward to the client

Arabic:

```
السلام عليكم <الاسم>،
جهزنا لكم نسخة تجريبية من صفحة <النشاط>: <الرابط>
افتحوها من الجوال، وأي ملاحظة على النصوص أو الصور أو الأسعار أرسلوها لنا هنا ونعدلها.
الصفحة سريعة ومهيأة لمحركات البحث، ونربطها بنطاقكم بعد موافقتكم.
```

English:

```
Hi <name>,
Here is a demo of the <business> page: <link>
Have a look on your phone and send any notes on the text, photos or prices; we'll update it.
It's fast and search-ready, and goes live on your own domain once you approve.
```

## Launch (only after the client approves; ask the user first)

1. Add the domain to the project (MCP domain tool or `vercel domains add <domain> <project>`); give the user the DNS
   records to set; wait until verified.
2. Remove the `X-Robots-Tag` header, set the final domain everywhere (site URL config, canonical, sitemap, OG,
   JSON-LD), PR + merge.
3. Gate the live domain once more without `--skip-audits`.
4. The SEO launch steps in `seo-ai.md` (Search Console, Bing Webmaster, Google Business Profile, Instagram bio).
