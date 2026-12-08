# GitHub: repo, branches, pull requests

Use the `gh` CLI when it is logged in; otherwise the GitHub MCP tools for the same steps.

## Create the repo (once)

Confirm owner, name and visibility from the brief, then:

```bash
gh repo create <owner>/<name> --private --description "<Business> landing page" --source . --remote origin
```

(`--public` only if the user said so.) First commit on `main`: the scaffold, `README.md` (what it is, how to run,
how to edit content), `.gitignore` (`.env*`, `.research/`, `.lighthouse/`, `node_modules/`, build output),
`docs/brief.md`, `DESIGN.md`. Push `main`.

## Work on a branch, deliver as a pull request

```bash
git switch -c landing/v1
# ...build, commit in meaningful steps...
git push -u origin landing/v1
gh pr create --base main --head landing/v1 --title "<Business> landing page v1" --body-file .lighthouse/pr-body.md
```

PR body (write `.lighthouse/pr-body.md`):

```markdown
## What this is
<one paragraph: business, goal, call to action>

## Choices
framework · CMS · locales · theme · design direction (one line)

## Quality gates
<paste .lighthouse/summary.md: every page × locale × theme × mobile/desktop, 4 scores>
SEO check: 0 errors · Impeccable audit: done · Taste finish gate: passed

## Screenshots
<phone and desktop, each locale and theme; commit them under docs/screenshots/ and link>

## Needs the client
<logo file, photo approvals, prices, copy to confirm>

## Demo
<preview URL for internal review; public demo link after merge>
```

## Merging

Ask the user before every merge. Then:

```bash
gh pr merge --squash --delete-branch
```

Client changes: a new branch `landing/revision-<n>` and a new PR each round, with the gates re-run and the new
numbers in the PR body. Never force-push `main`.

## Never commit

Tokens or `.env*` files, `.research/` (scraped personal data), Lighthouse JSON reports, files over 5 MB (resize
photos first).
