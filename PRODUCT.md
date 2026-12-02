# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Same as the sibling YouTube Time Tracker (user's request, 2026-12-02: "like the youtube tracker"): WXT, TypeScript, React with shadcn/ui and lucide-react for the toolbar popup and the options page. The content script that runs on every website stays framework-free and renders into a shadow root. Manifest V3; one codebase builds Chrome, Edge, Opera and Firefox 128+.

## Users

One person: the owner, writing messages in web chats and text boxes in desktop Chrome. Not published; loaded unpacked. No store listing or onboarding needed (confirmed 2026-12-02).

## Product Purpose

Slack-style emoji shortcodes everywhere. Typing ":" in any text box opens a list of matching emoji (`:smile:`, `:+1:`, `:tada:`), narrowing as you type; Enter or Tab inserts the emoji character itself, so it works in chats that know nothing about shortcodes (confirmed 2026-12-02). Success: the owner types `:thu` + Enter in any chat and gets 👍 without reaching for an emoji picker.

## Positioning

It steps aside wherever the site already has its own ":" emoji suggestions: off on a built-in list of such apps (Slack, Discord, GitHub, Teams, WhatsApp, Notion and others), and off on any other site where it sees the page's own emoji list appear while typing. Every site can be overridden from the toolbar popup (confirmed 2026-12-02).

## Operating Context

- In-page suggestion list: appears at the caret inside someone else's website, mid-sentence, for a second or two. It must never steal focus, cover what is being typed, or send a message by accident.
- Toolbar popup: opened briefly to see whether suggestions are on for the current site and why, and to flip that.
- Options page: opened rarely, to change behaviour (when the list opens, Enter vs Tab, skin tone), review the sites it stays off on, and try it out.

## Capabilities and Constraints

- Emoji data from emojibase: Slack (iamcal) names first, GitHub and CLDR-style aliases and keywords also searchable. Emoji the system font cannot draw are hidden.
- Inserts into plain inputs, textareas and contenteditable rich editors; skips password fields and code editors.
- Data stored locally only (`storage.local`): settings, per-site choices, auto-detected sites, emoji usage counts for ranking. Nothing is sent anywhere.
- Runs on all sites and frames, so the content script must stay small and passive until ":" is typed.

## Brand Commitments

- Name: Emoji Autocomplete.
- Shortcode vocabulary follows Slack's.
- Look: the category standard, executed straight, with Slack as the quality bar (user's choice on the design round, 2026-12-02). No Slack logo or branding; only the shared idiom.
- The in-page suggestions are a grid of emoji with the hovered or selected emoji's name shown (user's request, 2026-12-02).

## Evidence on Hand

No real usage data. Screenshots and demos use made-up text.

## Product Principles

1. Never get in the way of typing: the list is a suggestion, Escape or moving on dismisses it, and Enter on a bare ":" still sends.
2. Defer to the site: a site's own emoji suggestions always win.
3. Explain every "off": the popup says why suggestions are off on a site and how to change it.
4. Local and private.
