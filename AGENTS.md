# Stoa: notes for coding agents

Read this before you change anything. It applies to every agent working in this repo (Grok Build, Claude, Cursor, Copilot).

## What Stoa is

A calm, phone-first web app for practical Stoic wisdom. One thought at a time, and it should help.

- **Today**: one card a day. The front works on its own. The reverse shows how to use it.
- **Consult**: three quick questions about what's going on, then a fitting card.
- **Kept**: cards you saved.

It is not a quote feed, a self-help course or a poster gallery.

The owner is a product designer. Design quality and tone matter as much as working code. The agreed spec is the "Stoa v1 build spec" document in the Linear Stoa project.

## Stack

- No framework, no build step, no bundler. Plain HTML, CSS and JavaScript (ES modules) loaded by `index.html`.
- Content lives in `data/cards.json`. Cards are added or edited there, never in code.
- Fonts: Hanken Grotesk from Google Fonts. No other dependencies.
- Deployed on Vercel from the `main` branch of `the-pgb/stoa`, live at https://stoa-hazel-five.vercel.app (Vercel project `stoa`).

## Files

- `index.html`: page shell.
- `styles.css`: all CSS.
- `app.js`: state, views (Today, Consult, Kept), card rendering, wiring.
- `data/cards.json`: the deck. Each card has a front (title, quote, author), a reverse (meaning, try, example), a coin and tags.
- `sw.js`: offline cache, if present.

## The card

- Front: meta line (section and number, for example "Today · XII of XX"), theme title, coin plate, quote with author, a quiet "Use it" turn control.
- Reverse: "What it means", "Try it today", a worked example, then "Try it with mine" (goes to Consult) and "Keep".
- Front is paper with ink. Reverse is solid ink with paper-coloured text.
- The quote reference (`ref`) is kept in the data and not shown on the card.

## Look and feel: "neo-hellenic"

- Colours: ink riso red `#e0452b`, paper `#e6e5e1`, page `#fbfaf7`. Use the CSS variables. No new colours.
- Type: Hanken Grotesk ExtraLight/Light for display, Hanken Grotesk for body. Large, tight, confident titles.
- Coins are one-colour plates. Until real coin images are approved, show a plain placeholder plate. No procedural coins, no redraws.
- Content sits on the paper, separated by space. Avoid boxes and borders. Not posters.
- No Greek key borders, arch niches or other classical clichés.
- Static and rested. A simple card turn is fine. Respect `prefers-reduced-motion`.
- Buttons are real `<button>`s, at least 44px tall, with visible `:focus-visible` outlines. The card turn works by keyboard.
- Phone first. Check at 390px and at desktop width.

## Tone of copy

- British English. Short plain sentences. Never use em dashes.
- Calm and practical. No hype, no streaks, no exclamation marks.
- Quotes are modern paraphrases with the author named.
- The emergency note in Consult stays visible: in an emergency in Finland, call 112.

## Code rules

- Match the existing style: compact, small helper functions, no classes unless needed.
- No new dependencies and no build tooling.
- Keep changes small and focused on the task. Do not refactor unrelated code.
- Never invent content. If a value is missing, leave it out rather than guessing.
- "Kept" and "today's card" are stored on the device only (`localStorage`). No accounts, no tracking, no analytics.
- Do not touch `.vercel/`, `.env*` or any keys.
- Never look for or read credentials: no keychain queries, tokens, SSH keys or saved passwords. If a step seems to need them, stop and say so in your report.
- Do not commit, push or merge. The owner and Claude review first.
  Exception: Claude (Claude Code or the Claude app) builds, checks and pushes directly. See `CLAUDE.md`.

## How to work on a task

1. Tasks come from Linear (team PAU, project Stoa) or a task file in `tasks/`. Read the whole task first.
2. Make the change in the working tree. Do not commit.
3. Write a short report: `tasks/<number>-report.md`. Say what you changed, which files, how you checked it, and anything you were unsure about.

## Checking your work

- Serve the folder with any static server, for example `python3 -m http.server 8000`, and open `http://localhost:8000`.
- Check the browser console for errors, and check at phone and desktop width.
