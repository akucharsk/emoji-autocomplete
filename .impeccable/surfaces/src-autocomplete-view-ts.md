---
version: 1
slug: "src-autocomplete-view-ts"
primary_target: "src/autocomplete/view.ts"
related_targets: ["src/entrypoints/popup/Popup.tsx","src/entrypoints/options/App.tsx"]
---

# Emoji Autocomplete: in-page grid, toolbar popup, options

Scope: the in-page suggestion grid shown at the caret on any website (src/autocomplete/view.ts, view-style.ts), the toolbar popup, and the options page. Visitor mode: Operate.

Audience and job: the owner, mid-sentence in a web chat, wants `:thu` + Enter to become 👍 without leaving the keyboard; occasionally checks whether suggestions are on for a site and flips it.

Pinned by the user (2026-12-02): the suggestion "tip" is a grid of matching emoji with the name shown when hovered (and for the keyboard-selected cell).

Chosen by the user on the direction round (2026-12-02): the category standard, executed straight. Quality bar named by the user: Slack.

Constraints: the grid never takes focus, never covers the text being typed, and Enter on a bare ":" still sends. System fonts only in-page (no web fonts injected into arbitrary sites). Light or dark follows the background behind the text box; popup and options follow the system. No Slack logo, name in branding, or trade dress beyond the shared idiom.

## Direction contract

THESIS: The emoji helper every chat user already knows, executed at Slack's level of finish: the grid reads as Slack's own ":" suggestions, so nothing has to be learned. Refuses novelty for its own sake.

OWN-WORLD: White surfaces (#ffffff; Slack's dark #222529 / #1a1d21), Slack ink #1d1c1d and grey #616061, hairline borders rgba(29,28,29,.13), 8px card radius, 6px cell radius. Slack blue #1264a3 for the chosen emoji, links and selected segments (#e8f5fa tint); Slack green #007a5a for switches and primary actions. System sans throughout.

STORY: The owner types ":thu", sees "Emoji matching :thu" over a grid with 👍 highlighted in blue, reads its name in the footer, presses Enter; in the popup sees the host, one sentence on/off and why, and a switch to flip it.

FIRST VIEWPORT: In-page: 8-column grid card at the colon; header "Emoji matching :thu" left, "esc to dismiss" right; footer preview bar with the active emoji, its :name: (typed part bold) and "↵ to select". Popup: title + master switch; a bordered site row (host, status sentence, site switch); Frequently used; Settings button. Options: Slack-preferences single column: Try it, Typing, Sites (lists with On/Off badges and blue link actions), Frequently used.

FORM: the canon (category standard), chosen by the user on the decision page; seed:1ba921a1b511c28e. Signature: Slack's own conventions (blue highlight, footer preview with name), no invented flourish.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
