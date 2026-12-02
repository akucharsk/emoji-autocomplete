---
name: Emoji Autocomplete
description: Slack-style emoji shortcodes in every text box, in the category standard set beside Slack.
colors:
  selection-blue: "#1264a3"
  selection-tint: "#e8f5fa"
  action-green: "#007a5a"
  canvas: "#ffffff"
  ink: "#1d1c1d"
  ink-mute: "#616061"
  subtle-surface: "#f8f8f8"
  border: "#dddddd"
  input-stroke: "#bbbabb"
  hairline: "rgba(29, 28, 29, 0.13)"
  destructive: "#e01e5a"
  night-canvas: "#1a1d21"
  night-card: "#222529"
  night-ink: "#d1d2d3"
  night-mute: "#ababad"
  night-border: "#35373b"
  night-input-stroke: "#565856"
  night-blue: "#1d9bd1"
  night-tint: "#1c2d38"
  night-destructive: "#e8577f"
typography:
  headline:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.33
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.46
  body-strong:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.46
  note:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.38
  label:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.38
  key:
    fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.55
  emoji:
    fontFamily: "Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, Twemoji Mozilla, sans-serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1
rounded:
  key: "3px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  full: "9999px"
spacing:
  hair: "2px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  row: "14px"
  lg: "16px"
  section: "36px"
components:
  button-primary:
    backgroundColor: "{colors.action-green}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  button-outline:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  button-outline-hover:
    backgroundColor: "{colors.selection-tint}"
    textColor: "{colors.selection-blue}"
  link-action:
    textColor: "{colors.selection-blue}"
    typography: "{typography.label}"
  switch-on:
    backgroundColor: "{colors.action-green}"
    rounded: "{rounded.full}"
    width: "32px"
    height: "18px"
  switch-off:
    backgroundColor: "{colors.input-stroke}"
    rounded: "{rounded.full}"
    width: "32px"
    height: "18px"
  input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
  segment:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  segment-selected:
    backgroundColor: "{colors.selection-tint}"
    textColor: "{colors.selection-blue}"
  badge-on:
    backgroundColor: "{colors.selection-tint}"
    textColor: "{colors.selection-blue}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  badge-off:
    backgroundColor: "{colors.subtle-surface}"
    textColor: "{colors.ink-mute}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  key-chip:
    textColor: "{colors.ink}"
    typography: "{typography.key}"
    rounded: "{rounded.key}"
    padding: "0 4px"
    height: "17px"
  site-card:
    backgroundColor: "{colors.canvas}"
    rounded: "{rounded.lg}"
    padding: "14px"
  suggestion-panel:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.note}"
    rounded: "{rounded.lg}"
    width: "334px"
  suggestion-panel-night:
    backgroundColor: "{colors.night-card}"
    textColor: "{colors.night-ink}"
  emoji-cell:
    rounded: "{rounded.md}"
    size: "38px"
  emoji-cell-selected:
    backgroundColor: "{colors.selection-blue}"
  preview-bar:
    backgroundColor: "{colors.subtle-surface}"
    textColor: "{colors.ink}"
    padding: "6px 12px"
    height: "40px"
---

# Design System: Emoji Autocomplete

## Overview

**Creative North Star: "The Familiar Colon"**

The emoji helper every chat user already knows, executed at the finish of the app it sits beside. Typing ":" opens what Slack users expect to see: a white card headed "Emoji matching :thu", a grid of emoji with the chosen one on a solid blue square, and a footer that shows that emoji large with its :name:. Nothing has to be learned, and nothing is invented for its own sake. This is the category standard, executed straight, with Slack as the quality bar. It shares Slack's idiom (ink, greys, blue selection, green switches, hairlines, 8px cards) and never its branding: no logo, no wordmark, no trade dress beyond the convention.

The system is flat, white and quiet. Surfaces are white (dark grey at night), text is near-black ink with one grey for everything secondary, borders are light hairlines, and there are exactly two colours with jobs: blue means "this one is selected or this is a link", green means "this is on" or "this is the action". Density is a preferences pane: single column, labelled rows divided by hairlines, a control at the right of each row.

Two surfaces share one world under different constraints. The toolbar popup and options page are React with shadcn components on the theme tokens, following the system's light or dark setting. The in-page grid lives in a closed shadow root on other people's websites, uses system fonts only, and carries its own literal light and dark tokens, chosen from the background behind the text box rather than from the browser theme.

**Key Characteristics:**
- White cards, ink text, one grey, hairline borders; flat everywhere except the floating in-page card.
- Blue (#1264a3 family) for selection, selected segments, On badges and link actions; its pale tint for selected and hover fills.
- Green for switches in the on state and for the primary action.
- System sans throughout; colour emoji fonts only for emoji.
- The in-page grid: 8 columns of 38px cells, header with the query, footer preview with the active emoji and its :name:.
- Key chips for anything you type, drawn the same way in the grid, popup and options.

## Colors

A neutral white-and-ink palette with two working accents, blue for selection and green for on/action, each used only for its job.

### Primary
- **Selection Blue** (selection-blue): the selected emoji cell in the grid (solid fill, light and dark pages alike), the selected segment's border, On badges' text, link actions (Reset, Forget, Show all), focus rings, and the toolbar icon's ground. At night the app surfaces use the lighter Night Blue (night-blue) for text, borders and rings, while the in-page selected cell stays Selection Blue.
- **Selection Tint** (selection-tint): the fill behind a selected segment, an On badge, a selected skin tone and an outline button on hover. Night Tint (night-tint) is its dark counterpart.

### Secondary
- **Action Green** (action-green): the track of every switch in the on state, and the default (filled) button variant. Same value in light and dark.

### Tertiary
- **Alert Raspberry** (destructive; night-destructive at night): invalid fields and destructive variants only. No shipped surface currently shows it at rest.

### Neutral
- **Canvas** (canvas) / **Night Canvas** (night-canvas): page background of the popup and options page.
- **Night Card** (night-card): cards, popovers and the in-page panel on dark pages.
- **Ink** (ink) / **Night Ink** (night-ink): all primary text, titles, emoji names.
- **Ink Mute** (ink-mute) / **Night Mute** (night-mute): notes under row labels, status sentences, group labels, the grid header and key-hint text.
- **Subtle Surface** (subtle-surface): the in-page footer preview bar, Off badges and frequently-used tiles. On dark pages the in-page footer drops to Night Canvas, one step darker than the card.
- **Border** (border) / **Night Border** (night-border): row dividers, card outlines, the options header rule.
- **Input Stroke** (input-stroke) / **Night Input Stroke** (night-input-stroke): text field and outline-control strokes, and the switch track when off.
- **Hairline** (hairline): the in-page panel's 1px ring and footer rule; the night version is the same alpha on a light grey (rgba(232, 232, 232, 0.13)).

### Named Rules
**The Two Jobs Rule.** Blue means selected or link; green means on or act. Neither colour appears as decoration, a heading colour or a background wash.

**The Blue Square Rule.** The keyboard-selected emoji cell is a solid Selection Blue square on both light and dark pages; hover is only a faint ink wash (6% light, 8% dark) so the two never compete.

## Typography

**Body Font:** system-ui (with -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial)
**Emoji Font:** Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, Twemoji Mozilla
**Mono:** ui-monospace stack is defined but no shipped surface depends on it.

**Character:** The platform's own sans, set the way a chat app's preferences pane sets it: bold titles, semibold labels, regular grey notes. There is no display face.

### Hierarchy
- **Headline** (700, 22px): the options page title only.
- **Title** (700, 18px; 15px in the popup): section titles (Try it, Typing, Sites, Frequently used) and the popup title.
- **Body** (400, 15px, 1.46): the base for the popup and options page; site hosts at 14px.
- **Body Strong** (600, 15px; 14px for a site host): row labels and the host in the popup's site card.
- **Note** (400, 13px, 1.38; 14px for section notes): grey explanation under labels, status sentences; also the whole in-page panel's base size.
- **Label** (600, 12-13px, grey): group headings such as "Your choices" and "Frequently used"; sentence case, never uppercase or tracked.
- **Key** (600, 11px in-page, 12px in the apps): key chips.
- **Emoji** (400, 22px grid and preview, 20px popup and skin tones): emoji glyphs only.

### Named Rules
**The System Face Rule.** Every surface uses the system sans. The in-page grid in particular injects no web fonts into other sites.

**The Typed-Part Rule.** In an emoji's :name:, the part that matches what was typed is bold (700); the rest stays regular. The grid header bolds the query the same way ("Emoji matching **:thu**").

## Layout

- **Options page:** one centred column, max 720px, 24px side padding, 40px top. A header row (title and tagline left, On/Off label and master switch right) above a hairline. Sections are 36px apart, each a bold title, an optional grey note and a list of rows. A row is label and note on the left (min 220px), control on the right, 14px vertical padding, hairline between rows; rows wrap the control below on narrow widths.
- **Popup:** 16px padding, 16px gap: title and master switch; a bordered site card (host, status sentence, site switch); Frequently used; a full-width outline Settings button.
- **Site lists:** bordered 8px cards of rows (host and optional app name left, On/Off badge, then a 64px column for a right-aligned blue link action). The long built-in list is collapsed to a sentence with a "Show all N sites" link.
- **In-page grid:** exactly 8 columns of 38px cells with 2px gaps and 8px side padding (334px wide, capped to the viewport minus 16px), up to 5 rows visible before it scrolls. Header 10px/12px padding, footer preview at least 40px tall. It opens below the caret 6px from the line, or above when there is not room, with its first cell lined up under the colon. A long name takes the select hint's room and wraps rather than widening the card.

## Elevation & Depth

Flat by default. The popup and options page have no shadows beyond shadcn's barely-there shadow-xs on outline controls; depth is hairline borders and the subtle grey surface. The one lifted object is the in-page panel, because it genuinely floats over someone else's page.

### Shadow Vocabulary
- **Floating card** (`box-shadow: 0 0 0 1px rgba(29, 28, 29, .13), 0 4px 12px rgba(0, 0, 0, .12)`; dark: `0 0 0 1px rgba(232, 232, 232, .13), 0 4px 12px rgba(0, 0, 0, .5)`): the in-page suggestion panel only. The 1px ring is its border.

### Named Rules
**The One Floating Thing Rule.** Only the in-page panel casts a shadow. Cards inside the popup and options page are outlined, never lifted.

## Shapes

Gently rounded, never pill-shaped except where the control is a pill by convention. Cards and the in-page panel use 8px; buttons, inputs, segments, emoji cells and emoji tiles use 6px; key chips use 3px; switches and badges are fully round. Segmented controls join into one outlined bar with only the outer corners rounded. The toolbar icon is a rounded square (22% corner) carrying a white drawn ":)" on Selection Blue, with a grey (#868686) set when suggestions are off for the site.

## Components

### Buttons
Plain and quiet; most actions in this product are outline buttons or blue text links.
- **Shape:** gently curved (6px), 36px tall, 16px side padding, 14px medium text.
- **Primary:** Action Green fill, white text, 90% fill on hover. Available as the default variant; no shipped surface currently uses a filled button.
- **Outline:** the workhorse (Settings, Turn off, Clear history): canvas fill, border stroke, ink text; hover fills with Selection Tint and turns the text blue. Disabled keeps its stroke and greys the text at full opacity rather than fading the whole control.
- **Focus:** a 3px ring in the ring colour at 50%, plus a 2px solid outline on focus-visible from the base layer.

### Link Actions
- **Style:** Selection Blue text, 14px medium, no underline at rest, underline on hover (2px offset). Used for row actions (Reset, Forget) and disclosure (Show all 17 sites).

### Switches
- **Style:** 32 by 18px pill; Action Green track when on, Input Stroke track when off, white thumb (ink thumb when off at night). Every on/off setting is a switch, including the master switch, which carries an "On"/"Off" text label beside it on the options page.

### Segmented Choices
- **Style:** outline toggle group, 32px tall, 13px medium labels, joined. The selected segment takes a Selection Blue border, Selection Tint fill and blue text. The skin-tone picker uses 36px emoji toggles; the selected one gets the tint and a 2px blue ring.

### Badges (On/Off)
- **On:** Selection Tint fill, blue text. **Off:** Subtle Surface fill, grey text. 12px medium, fully round, 2px by 8px. A note can follow in regular weight after a middle dot ("Off · Nov 28, 2026").

### Inputs / Fields
- **Style:** 36px, 6px radius, Input Stroke border, transparent fill, 12px side padding.
- **Focus:** border turns to the ring colour with a 3px ring at 50%. The Try it textarea uses 8px radius and a softer focus (border to ink at 40%).

### Key Chips
- **Style:** anything you type (":", ":thu", Tab, Enter, esc, the drawn return key) is a small chip: ink at 7% fill (10% at night), 3px radius, 600 weight, ink text. The return key is drawn as an 11px stroked icon, never a glyph.

### Site Card (popup)
- **Style:** 8px bordered card, 14px padding: host in semibold (truncated), one grey status sentence that says whether suggestions are on and why, and the site switch top-right. Pages an extension cannot reach get a plain "Not available on this page" title and reason.

### Suggestion Grid (signature, in-page)
The category's own ":" suggestions, done straight.
- **Header:** "Emoji matching :q" in grey with the query bold in ink, left; "esc to dismiss" with a key chip, right; "Frequently used" when nothing is typed.
- **Grid:** 8 columns of 38px cells, 6px radius, 22px emoji. Hover is a faint ink wash; the selected cell is solid Selection Blue.
- **Footer preview:** Subtle Surface bar under a hairline, showing the active (hovered or keyboard-selected) emoji at 22px, its :name: with the typed part bold, a grey "· keyword" when the match came through a keyword, and a right-aligned "↵ to select" (or "tab to select") hint.
- **Theme:** light or dark from the background behind the text box, not the browser theme.
- **Motion:** arrives in 90ms (cubic-bezier(.16, 1, .3, 1)) from 50% opacity, a 3px rise toward the caret and 98.5% scale; a pick scales the cell from 85% to 100% in 140ms (cubic-bezier(.2, .8, .3, 1)). Both are removed under reduced motion.
- **Behaviour:** never takes focus; presses inside it are swallowed so the caret stays in the page's text box.

## Do's and Don'ts

### Do:
- **Do** keep the selected emoji cell a solid Selection Blue square on light and dark pages, with hover as a faint ink wash only.
- **Do** show the active emoji and its :name: (typed part bold) in the grid's footer preview; it is how a grid of emoji gets its names.
- **Do** use green only for switches in the on state and the primary action, and blue only for selection, selected segments, On badges, links and focus.
- **Do** set everything in the system sans, and keep the in-page grid on system fonts with its own literal tokens.
- **Do** lay settings out as labelled rows with a grey note and the control at the right, divided by hairlines.
- **Do** draw anything the user types as a key chip, and draw the return key as an icon.
- **Do** keep the in-page grid at exactly 8 columns of 38px cells and let a long name wrap instead of widening the card.

### Don't:
- **Don't** show a Slack logo, wordmark or name as branding; the product shares the idiom, not the identity.
- **Don't** inject web fonts or page-level styles into other sites; the grid lives in its shadow root.
- **Don't** add shadows to cards in the popup or options page; only the floating in-page panel is lifted.
- **Don't** add eyebrows, uppercase tracked labels or decorative flourishes; group labels are sentence case, grey and semibold.
- **Don't** use green for links or blue for switches; the two accents never trade jobs.
