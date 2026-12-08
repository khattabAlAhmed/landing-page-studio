# Preflight

Run `node scripts/preflight.mjs`. It checks the local tools and prints what it found, never the value of a token.
Then check the things only you can see: which skills and MCP tools this session has.

## 1. Required design skills

Look in your available skills for `frontend-design`, `impeccable`, `ui-ux-pro-max` and `taste-skill` (also shown
as `design-taste-frontend`; plugin names may prefix them, e.g. `impeccable:impeccable`). Installing Landing Page Studio from its marketplace
installs all four as dependencies; if one is missing, the user installs it with:

```
/plugin marketplace add khattabAlAhmed/landing-page-studio
/plugin install frontend-design@landing-page-studio
/plugin install impeccable@landing-page-studio
/plugin install ui-ux-pro-max@landing-page-studio
/plugin install taste-skill@landing-page-studio
```

Each also has its own official source: `frontend-design@claude-plugins-official`, `pbakaus/impeccable`,
`nextlevelbuilder/ui-ux-pro-max-skill`, `Leonxlnx/taste-skill` (`/plugin marketplace add <repo>` then
`/plugin install <name>@<marketplace>`). After installing, Claude Code must be restarted (or `/reload-plugins`).

Stop here until all four are available.

## 2. Services

| Service | Preferred | Fallback | Blocks without it |
|---|---|---|---|
| GitHub | `gh` CLI logged in (`gh auth status`) | GitHub MCP tools | Repo, PRs, merging |
| Vercel | Vercel MCP tools (names contain `vercel`) | `vercel` CLI logged in, or `VERCEL_TOKEN` | Demo link, Blob store |
| Apify | Apify MCP tools for the actors you need | `APIFY_TOKEN` + `scripts/apify-run.mjs` | Scraped photos and facts |
| Chrome/Chromium | Installed Chrome or Edge | `CHROME_PATH` env var | Lighthouse gate |

Notes:

- The Apify MCP server only exposes the actors named in its URL. If you see only generic tools (`rag-web-browser`,
  `web-fetch`...), the social scrapers are not there. The user connects the server with this URL (sign-in by OAuth,
  no token to copy):

  ```
  https://mcp.apify.com/?tools=actors,docs,apify/web-search,apify/web-fetch,apify/instagram-profile-scraper,apify/instagram-scraper,clockworks/tiktok-scraper,clockworks/tiktok-profile-scraper,compass/crawler-google-places
  ```

  - claude.ai, Claude Desktop and Claude Code signed in with the same account: Settings → Connectors → Add custom
    connector → name "Apify", this URL → Add → Connect. Disable any other Apify connector so tools aren't doubled.
  - Claude Code only: `claude mcp add apify "<URL>" -t http -s user`, then `/mcp` → apify → Authenticate.

  Otherwise use `APIFY_TOKEN` with `scripts/apify-run.mjs`.
- Never ask the user to paste a token into the chat. Tell them where to set it (an environment variable, `gh auth
  login`, `vercel login`, or the connector settings).
- On Windows, run the scripts from Git Bash or PowerShell with `node`; they have no shell-specific parts.
