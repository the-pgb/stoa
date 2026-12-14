# 001: First build from the spec (Linear PAU-18)

Build the first version of Stoa: Today, Consult and Kept, with the card front and reverse. Read `AGENTS.md` first. Build only what this task says. Structure and behaviour first; visual polish is the next task.

## Ground rules

- Do not commit, push, merge or create branches. Leave changes in the working tree.
- Never look for or read credentials: no keychain, tokens, SSH keys, `.env` files or saved passwords.
- No framework, no build step, no npm packages.
- Do not edit `data/cards.json`, `AGENTS.md` or `CLAUDE.md`.

## Files to create

`index.html`, `styles.css`, `app.js`, `sw.js` (offline cache), `tasks/001-report.md`.

## The spec (agreed 14 Dec 2026)

### What Stoa is
A calm, phone-first web app for practical Stoic wisdom.
- **Today**: one card a day. The front works on its own. The reverse shows how to use it.
- **Consult**: a few quick questions about what's going on, then a fitting card.
- **Kept**: cards you saved.
Not a quote feed, a self-help course or a poster gallery. One thought at a time.

### Navigation
Three views: Today, Consult, Kept. A simple nav with real buttons. Use the URL hash (`#today`, `#consult`, `#kept`) so back works.

### The card
Front (paper `#e6e5e1` with ink `#e0452b`), must stand alone:
- Small meta line: section and card number in Roman numerals, for example "Today · XII of XX". In Consult use "Consult", in Kept use "Kept".
- Theme title in large, light display type.
- A coin plate beside the title. `coin.image` is null for now: show a plain placeholder plate (a quiet ink circle or disc outline is fine, no drawn coin detail), with the coin name as its accessible label.
- The quote, and the author. Do NOT show `quote.ref`.
- A quiet "Use it" control that turns the card to its reverse.

Reverse (solid ink background with paper-coloured text), plainly actionable:
- "What it means": `meaning`.
- "Try it today": `try`.
- "Example": `example`.
- Actions: "Try it with mine" (goes to Consult) and "Keep" (toggles; shows "Kept" when kept).
- A way to turn back to the front.

The turn works by keyboard, moves focus sensibly, and is a simple flip or crossfade. With `prefers-reduced-motion`, no animation.

### Today
- The same card for everyone each day, cycling through the deck in the fixed order of `cards.json`. Use the local calendar date: days since 1 Jan 2026 modulo deck length.
- Store today's card id and date in `localStorage`.

### Consult
Three steps, one per screen, tap to answer:
1. How are you feeling? `options.feeling`
2. What is it about? `options.topic`
3. How much of it is in your control? `options.control`, labelled with `labels` (Hardly any, Some, Most).
Show step progress and a Back control. Then show the best-matching card: score each card by its tags (feeling match counts most, then control, then topic) and show the top one, with "Show me another" stepping through the next best matches without repeats, and "Start again". Capitalise answer labels for display.
A small note that is always visible in Consult: "In an emergency in Finland, call 112."

### Kept
- A list of kept cards (title and author), each opening the full card. Remove from Kept from the card's reverse.
- Empty state: one short plain line.
- Stored on the device only in `localStorage`. No accounts, no tracking.

### Look and feel: neo-hellenic
- Type: Hanken Grotesk from Google Fonts, weights 200, 300, 400, 500. ExtraLight/Light for display, regular for body. Large, tight, confident titles.
- Colours: ink `#e0452b`, paper `#e6e5e1`, page `#fbfaf7`, as CSS variables. Check contrast on both faces; use the ink for large type and pick a darker ink-family tone only if small text fails contrast (note it in your report).
- Content sits on the paper, separated by space. Avoid boxes and borders. Not posters.
- No Greek key borders, arch niches or classical clichés. No spinning coin.
- Phone first (390px). On desktop, keep the card a comfortable reading width, centred.
- Real buttons, at least 44px tall, visible `:focus-visible` outlines.

### Copy
British English, short plain sentences, no em dashes, no exclamation marks.

### Offline
`sw.js` caches the app shell and `data/cards.json` so it works offline once loaded. Register it from `app.js`. Fail quietly if unsupported.

### Data
Load `data/cards.json` with `fetch`. Never hard-code card content. Handle a failed load with a short plain message.

## Report
Write `tasks/001-report.md`: what you built, which files, how you checked it, anything you were unsure about.
