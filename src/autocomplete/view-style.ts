// The in-page grid, in the category standard: Slack's own emoji suggestions. A white card
// (Slack's dark grey on dark pages), "Emoji matching :thu", the chosen emoji on Slack blue,
// and the hovered or chosen emoji with its name in the footer, as Slack's picker shows it.
// System fonts only: nothing is injected into other sites.
export const VIEW_CSS = `
  :host { all: initial !important; }
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }

  .panel {
    --bg: #ffffff; --fg: #1d1c1d; --mute: #616061; --line: rgba(29, 28, 29, .13); --foot: #f8f8f8;
    --pick: #1264a3; --hover: rgba(29, 28, 29, .06); --key: rgba(29, 28, 29, .07);
    --shadow: 0 0 0 1px rgba(29, 28, 29, .13), 0 4px 12px rgba(0, 0, 0, .12);
    position: fixed; z-index: 2147483647; display: none;
    /* exactly the grid's width (8 cells + gaps + padding), so long names wrap instead of stretching it */
    width: calc(8 * 38px + 7 * 2px + 16px); max-width: calc(100vw - 16px);
    background: var(--bg); color: var(--fg);
    border-radius: 8px; box-shadow: var(--shadow); overflow: hidden;
    font: 400 13px/1.38 system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    -webkit-font-smoothing: antialiased; text-align: left; letter-spacing: normal;
    user-select: none; -webkit-user-select: none; cursor: default;
  }
  .panel[data-theme="dark"] {
    --bg: #222529; --fg: #d1d2d3; --mute: #ababad; --line: rgba(232, 232, 232, .13); --foot: #1a1d21;
    --pick: #1264a3; --hover: rgba(232, 232, 232, .08); --key: rgba(232, 232, 232, .1);
    --shadow: 0 0 0 1px rgba(232, 232, 232, .13), 0 4px 12px rgba(0, 0, 0, .5);
  }
  .panel.open { display: block; animation: arrive 90ms cubic-bezier(.16, 1, .3, 1) both; }
  @keyframes arrive { from { opacity: .5; transform: translateY(var(--rise, 3px)) scale(.985); } }
  .panel[data-side="above"] { --rise: 3px; }
  .panel[data-side="below"] { --rise: -3px; }

  .head {
    display: flex; align-items: baseline; justify-content: space-between; gap: 12px;
    padding: 10px 12px 4px; color: var(--mute);
  }
  .title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .title b { color: var(--fg); font-weight: 700; }
  .hint { flex: none; font-size: 12px; color: var(--mute); white-space: nowrap; }

  .grid {
    display: grid; grid-template-columns: repeat(8, 38px); gap: 2px;
    padding: 4px 8px 8px; max-height: calc(38px * 5 + 2px * 4 + 12px); overflow-y: auto; overscroll-behavior: contain;
    scrollbar-width: thin; scrollbar-color: var(--line) transparent;
  }
  .cell { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 6px; }
  .cell:hover { background: var(--hover); }
  .glyph {
    font: 400 22px/1 "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif;
    pointer-events: none;
  }
  .cell[aria-selected="true"] { background: var(--pick); }
  .cell.picked { animation: picked 140ms cubic-bezier(.2, .8, .3, 1) both; }
  @keyframes picked { from { transform: scale(.85); } to { transform: scale(1); } }

  .preview {
    display: flex; align-items: center; gap: 8px; min-height: 40px;
    padding: 6px 12px; background: var(--foot); border-top: 1px solid var(--line);
  }
  .big { flex: none; font: 400 22px/1 "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif; }
  .name { flex: 1; min-width: 0; font-weight: 400; color: var(--fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .name b { font-weight: 700; }
  .via { margin-left: 6px; color: var(--mute); }
  .via::before { content: "· "; }
  .panel.long .select { display: none; }
  .panel.long .name { white-space: normal; overflow-wrap: anywhere; text-overflow: clip; }

  kbd {
    display: inline-flex; align-items: center; justify-content: center; vertical-align: 1px;
    min-width: 18px; height: 17px; padding: 0 4px; border-radius: 3px;
    background: var(--key); color: var(--fg); text-align: center;
    font: 600 11px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif;
  }

  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  @media (prefers-reduced-motion: reduce) { .cell.picked, .panel.open { animation: none; } }
`;
