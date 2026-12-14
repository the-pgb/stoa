# 001 report

First version of Stoa is in the working tree. Today, Consult and Kept, with the card front and reverse. Nothing is committed.

## Files

- `index.html`: page shell, Hanken Grotesk (weights 200, 300, 400, 500), module script.
- `styles.css`: layout and the card turn.
- `app.js`: state, the three views, card rendering, `localStorage`, service worker registration.
- `sw.js`: offline cache of the shell and `data/cards.json`.

Not edited: `data/cards.json`, `AGENTS.md`, `CLAUDE.md`.

## Behaviour

- Nav is three buttons. The URL hash is `#today`, `#consult` or `#kept`, so the browser back button moves between views.
- Today uses the local calendar date. Days since 1 Jan 2026, rounded so a 23-hour or 25-hour daylight-saving day does not skip a date, then modulo the deck length. The chosen id and date are stored as `stoa.today`. The date rule wins over an older stored id, so the same local date shows the same card. By hand, 14 Dec 2026 is day 347, index 7, card VIII, "Given back".
- Consult asks the three questions one screen at a time, with step progress and Back (disabled on the first step). Feeling match scores 4, control 2, topic 1, which ranks feeling first, then control, then topic. Ties keep deck order. Only cards with a score above zero are shown. "Show me another" steps through that list without repeats, then disables. "Start again" clears the answers. Answer labels are capitalised. Control uses `labels` from the deck.
- The line "In an emergency in Finland, call 112." is at the top of every Consult screen.
- Kept stores ids in `stoa.kept` on this device. The list shows title and author. A row opens the card. "All kept", the Kept nav button, and the browser back button return to the list. "Keep" on the reverse toggles, and reads "Kept" while saved.
- The front has the meta line ("Today · XII of XX", or Consult / Kept), the title, a plain disc for the coin (its accessible name is `coin.name`), the quote and the author. `quote.ref` is not shown. "Use it" turns the card. The reverse has "What it means", "Try it today", "Example", "Turn back", "Try it with mine" and "Keep". Empty fields are left out.
- The turn is a crossfade. `prefers-reduced-motion` turns the fade off. Enter or Space on the turn buttons works. Escape returns to the front. Focus moves to the heading of the face just shown. The hidden face is `inert`.

## Contrast

`#e0452b` on `#e6e5e1` is about 3.3:1. That passes for large text and fails for small text. I added `--ink-deep: #ad2e1d`, a darker tone of the same red, about 5.2:1 on paper.

Large type stays `#e0452b`: titles, the quote (26px), Consult choices (26px), kept titles and the wordmark. Small text uses `#ad2e1d`. The reverse is painted `#ad2e1d` so paper-coloured body text also clears 4.5:1. These ratios are from the WCAG luminance formula, worked by hand. I did not run a contrast checker.

## How I checked

This run could not use the shell, and there was no browser. I did not serve the folder, open it, or read the console. I checked by reading the code against `tasks/001-first-build.md` and `AGENTS.md`. Phone width, desktop width and the console still need a look in the browser.

## Unsure

- The turn is a crossfade, not a 3D flip. The card height follows the face you can see.
- The spec did not name the control that turns back to the front. I called it "Turn back".
- "All kept" is extra. The spec did not name a way back to the list.
- Around midnight, two time zones can show different cards, because the rule uses the local date.
- A score of zero is not treated as a match. On this deck every feeling matches at least one card.
- Offline, Hanken Grotesk is not cached. The fallback is Avenir Next, then Segoe UI.
- `sw.js` tries the network first and falls back to the cache. A failed navigation falls back to `index.html`. Registration failures are ignored.

## Claude's review (14 Dec 2026)

- Checked in a browser at 375px and 1280px: Today, the card turn (click, Enter, Escape), Consult end to end, Keep, and the Kept list. No layout overflow.
- Changed: Consult tie-break. When scores tie, a card written for fewer topics now ranks first, so "Anger, Work, Some" gives "The pause" rather than a general card.
- Kept Grok's darker ink `#ad2e1d` for small text and the reverse face, because `#e0452b` fails contrast for body text on both faces. Worth a look in the polish pass.
- Not verified: the offline cache. The in-app browser refuses service worker registration ("unknown error when fetching the script"), and that is the only console error. Check it once the site is on Vercel.
- Consult uses the 20 deck cards only. The Nov prototype practices were not available.
