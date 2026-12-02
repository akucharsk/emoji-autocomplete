# Emoji Autocomplete

A browser extension that brings Slack-style emoji shortcodes to every text box. Type `:` and a few letters
(`:thu`, `:tada`, `:heart`) and a grid of matching emoji opens at the caret. Tab or Enter inserts the emoji
itself (👍, not the text `:thumbsup:`), so it works in any chat.

It stays out of the way on sites that already have their own `:` emoji suggestions. Slack, Discord, GitHub,
Teams, WhatsApp, Notion and other known apps are on a built-in list. On any other site it watches for the
page's own emoji list while you type, and steps aside there from then on. The toolbar popup shows why it is
on or off for the current site, and has a button to flip it.

Everything stays in the browser (`storage.local`). Nothing is sent anywhere.

Built with [WXT](https://wxt.dev), TypeScript, React and [shadcn/ui](https://ui.shadcn.com), like
`youtube-time-tracker`. One codebase builds the Chrome, Edge, Opera and Firefox versions.

## Build

```sh
npm install              # also generates the emoji data (src/generated/)
npm run build:all        # Chrome, Edge, Opera and Firefox into .output/
npm run dev              # Chrome with live reload (dev:firefox for Firefox)
npm run zip:all          # zips for the stores
npm run typecheck
```

| Browser | Build | How to load it |
|---|---|---|
| Chrome / Brave / Vivaldi | `npm run build:chrome` → `.output/chrome-mv3` | `chrome://extensions` → Developer mode → **Load unpacked** |
| Edge | `npm run build:edge` → `.output/edge-mv3` | `edge://extensions` → Developer mode → **Load unpacked** |
| Opera | `npm run build:opera` → `.output/opera-mv3` | `opera://extensions` → Developer mode → **Load unpacked** |
| Firefox 128+ | `npm run build:firefox` → `.output/firefox-mv3` | `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → pick `manifest.json` |

## Using it

| You type | What happens |
|---|---|
| `:` | The grid opens with your most used emoji. Enter and Tab still do their usual job until you move with the arrow keys. |
| `:thu` | Matching emoji, best first. The highlighted one's name is shown in the header (also when you hover a cell). |
| ← → ↑ ↓ | Move around the grid. Ctrl+N and Ctrl+P also work. |
| Tab or Enter | Insert the highlighted emoji and a space. Shift+Enter still makes a new line. |
| Esc | Close the grid for this word. |
| `:tada:` (with the closing colon) | Turned straight into 🎉. |

The colon only counts at the start of a word, so `12:30`, `https://` and `Re:` never open the grid. Password fields
and code editors (Monaco, CodeMirror, Ace) are skipped. It works in plain inputs and textareas, and in rich
editors including Lexical, ProseMirror, Quill and React-controlled fields.

Shortcodes follow Slack's names (`:+1:`, `:joy:`, `:flag-pl:`). GitHub's names (`:thumbsup:`, `:poland:`) and the
Unicode names (`:grinning_face:`) work as aliases. Keywords match too: `:lol` finds 😆, 😂 and 🤣. Emoji your
system font can't draw are left out.

## Settings

Open them from the toolbar popup (**Settings**). You can choose:

- **When the grid opens:** right on `:`, or after 1 or 2 letters.
- **Enter inserts the emoji:** turn this off if you want Enter to always send, so only Tab inserts.
- **Swap finished shortcodes:** typing `:smile:` turns it into 😄.
- **Grid size and skin tone.**
- **Sites:** turn it off on a site, use it anyway on a built-in site, or forget a detected one.
- **Most used:** your picks rise to the top. You can clear this.

There's also a **Try it** box at the top of the settings page.

## Layout

```
src/
  entrypoints/
    content.ts              runs in every page and frame; passive until ":" is typed
    background.ts           greys out the toolbar icon on sites where it's off
    popup/                  toolbar popup (React): this site's status and the button to flip it
    options/                settings page (React)
  autocomplete/
    engine.ts               keys, opening and closing, inserting, converting :codes:
    fields.ts               reads ":query" before the caret; replaces it in inputs and rich editors
    native.ts               notices a site's own emoji list
    view.ts, view-style.ts  the in-page grid (shadow DOM, popover top layer)
  lib/
    emoji.ts                search and ranking, skin tones, font support
    sites.ts                built-in list and the on/off decision per site
    store.ts, types.ts      storage
scripts/
  build-emoji-data.mjs      emojibase-data → src/generated/emoji-data.ts
  make_icons.py             toolbar icons (needs Pillow)
```

Design records: `PRODUCT.md` (product facts) and `DESIGN.md` (the visual system: the standard emoji-helper look, with Slack as the bar).
