# Notes for Claude Code

Read `AGENTS.md` first. It has this project's rules: look, tone, code style and what not to touch.

## How Paul works

- Build, test and push yourself. Don't hand Paul Terminal steps unless something truly needs him.
- Before pushing, check the change in a browser at 390px and desktop width, and check the console for errors.
- Push to `main` when the work is checked. Vercel deploys from `main`.
- Copy and messages: British English, short plain sentences, no em dashes.

## Tasks live in Linear

- Workspace "Paul Bamford", team PAU, project "Stoa".
- The spec is the "Stoa v1 build spec" document. The deck is "Stoa deck: 20 cards (draft)". `data/cards.json` is built from the deck; keep them in step.
- When Paul says "do PAU-n", read that issue (including its Agent notes), do the work, push, then attach the commit link, add a one-line note of what changed, and set the issue to Done.
- When Paul describes new work, create the Linear issue first, then do it.
- If something is only partly done, say so in the issue and leave it open.

## Working with Grok

- The Grok Build CLI is installed on this Mac (`grok`).
- Grok may build a feature from a task: `grok -p "<task>"` in this folder. Tell it plainly that it must not commit, push or look for credentials.
- For a non-trivial change, ask it for a read-only review before pushing, for example:
  `grok -p "Review the uncommitted changes in this repo for bugs. Read only: do not edit files."`
- Review Grok's work against the spec before committing. Weigh its points; don't follow them blindly. Grok never pushes, commits or looks for credentials.
