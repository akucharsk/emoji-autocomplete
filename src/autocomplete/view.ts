// The in-page suggestion grid. Lives in a shadow root inside a popover so page styles cannot
// reach it and it sits above the page's own dialogs. It never takes focus: the caret stays in
// the text box and the engine forwards the keys.
import type { Match } from '@/lib/emoji';
import type { ListView, ViewEvents, ViewState } from './engine';
import { VIEW_CSS } from './view-style';

export const COLUMNS = 8;
/** Return key, drawn (lucide "corner-down-left"), so it reads at key-cap size. */
const RETURN_ICON =
  '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4v7a4 4 0 0 1-4 4H4"/><path d="m9 10-5 5 5 5"/></svg>';
const GAP = 6;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** ":thumbsup:" with the typed part in bold; keyword matches add "· lol". */
function nameHtml(m: Match): string {
  const c = m.code;
  let code = `:${escapeHtml(c)}:`;
  if (m.hit) {
    const [a, b] = m.hit;
    code = `:${escapeHtml(c.slice(0, a))}<b>${escapeHtml(c.slice(a, b))}</b>${escapeHtml(c.slice(b))}:`;
  }
  return m.viaTag ? `${code}<span class="via">${escapeHtml(m.viaTag)}</span>` : code;
}

function makeHost(id: string, css: string) {
  const host = document.createElement('emoji-autocomplete');
  host.id = id;
  host.setAttribute('style', 'all: initial !important;');
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>${css}</style>`;
  return { host, root };
}

export function createListView(events: ViewEvents): ListView {
  const canPopover = typeof HTMLElement.prototype.showPopover === 'function';

  // The grid itself.
  const { host, root } = makeHost('emoji-autocomplete-list', VIEW_CSS);
  if (canPopover) host.popover = 'manual';
  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.innerHTML = `
    <header class="head" aria-hidden="true"><span class="title"></span><span class="hint"><kbd>esc</kbd> to dismiss</span></header>
    <div class="grid" role="listbox"></div>
    <footer class="preview" aria-hidden="true"><span class="big"></span><span class="name"></span><span class="hint select"></span></footer>
    <div class="sr" aria-live="polite"></div>`;
  root.appendChild(panel);
  const $ = <T extends Element>(sel: string) => panel.querySelector(sel) as T;
  const title = $<HTMLSpanElement>('.title');
  const grid = $<HTMLDivElement>('.grid');
  const big = $<HTMLSpanElement>('.big');
  const name = $<HTMLSpanElement>('.name');
  const selectHint = $<HTMLSpanElement>('.select');
  const sr = $<HTMLDivElement>('.sr');

  // Text-field measuring happens in a second, always-rendered host off screen.
  const { host: scratchHost, root: scratchRoot } = makeHost(
    'emoji-autocomplete-measure',
    ':host{position:fixed!important;left:-10000px!important;top:0!important;visibility:hidden!important;pointer-events:none!important}',
  );
  const scratch = document.createElement('div');
  scratchRoot.appendChild(scratch);

  let open = false;
  let state: ViewState | null = null;
  let closing = 0;
  let lastAnnounced = '';

  function attach() {
    const parent = document.documentElement;
    if (!host.isConnected) parent.appendChild(host);
    if (!scratchHost.isConnected) parent.appendChild(scratchHost);
  }

  // Keep focus in the page's text box: never let a press inside the grid move it.
  panel.addEventListener('mousedown', (e) => e.preventDefault());
  grid.addEventListener('pointermove', (e) => {
    const cell = (e.target as Element).closest?.('.cell') as HTMLElement | null;
    if (cell) events.hover(Number(cell.dataset.i));
  });
  grid.addEventListener('click', (e) => {
    const cell = (e.target as Element).closest?.('.cell') as HTMLElement | null;
    if (cell) events.pick(Number(cell.dataset.i));
  });

  function renderCells(s: ViewState) {
    grid.setAttribute('aria-label', s.query ? `Emoji matching :${s.query}` : 'Frequently used emoji');
    grid.innerHTML = s.matches
      .map(
        (m, i) =>
          `<div class="cell" role="option" data-i="${i}" aria-label=":${escapeHtml(m.code)}:" aria-selected="${i === s.active}"><span class="glyph">${m.emoji}</span></div>`,
      )
      .join('');
  }

  /** The hovered or chosen emoji, large, with its name, in the footer (as Slack's picker does). */
  function showName(i: number) {
    const m = state?.matches[i];
    big.textContent = m ? m.emoji : '';
    name.innerHTML = m ? nameHtml(m) : '';
    // A long name takes the hint's room, and wraps rather than losing its end.
    panel.classList.remove('long');
    if (name.scrollWidth > name.clientWidth + 1) panel.classList.add('long');
  }

  function position(s: ViewState) {
    const vw = document.documentElement.clientWidth || innerWidth;
    const vh = innerHeight;
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    const roomBelow = vh - s.anchor.bottom - GAP - 8;
    const roomAbove = s.anchor.top - GAP - 8;
    const below = roomBelow >= h || (roomBelow > roomAbove && roomAbove < h);
    const top = below ? s.anchor.bottom + GAP : s.anchor.top - GAP - h;
    // Line the grid's first cell up under the colon.
    const left = Math.min(Math.max(s.anchor.left - 12, 8), Math.max(8, vw - w - 8));
    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(Math.max(8, Math.min(top, vh - h - 8)))}px`;
    panel.dataset.side = below ? 'below' : 'above';
  }

  function setActive(i: number) {
    if (!state) return;
    state.active = i;
    for (const el of Array.from(grid.children)) el.setAttribute('aria-selected', String(Number((el as HTMLElement).dataset.i) === i));
    const cell = grid.children[i] as HTMLElement | undefined;
    cell?.scrollIntoView({ block: 'nearest' });
    showName(i);
    // A wrapped name changes the panel's height; keep it clear of the line being typed.
    position(state);
    const m = state.matches[i];
    const line = m ? `${m.emoji} ${m.code.replace(/_/g, ' ')}, ${i + 1} of ${state.matches.length}` : '';
    if (line !== lastAnnounced) sr.textContent = lastAnnounced = line;
  }

  function show(s: ViewState) {
    if (closing) {
      clearTimeout(closing);
      closing = 0;
      panel.classList.remove('closing');
    }
    attach();
    const fresh = !open;
    const changed =
      !state ||
      state.matches.length !== s.matches.length ||
      state.matches.some((m, i) => m.emoji !== s.matches[i]?.emoji || m.code !== s.matches[i]?.code);
    state = { ...s };
    panel.dataset.theme = s.theme;
    title.innerHTML = s.query ? `Emoji matching <b>:${escapeHtml(s.query)}</b>` : 'Frequently used';
    selectHint.innerHTML = `<kbd>${s.enterSelects ? RETURN_ICON : 'tab'}</kbd> to select`;
    if (changed || fresh) renderCells(s);
    if (fresh) {
      if (canPopover) {
        try {
          host.showPopover();
        } catch {
          /* already open or detached */
        }
      }
      panel.classList.add('open');
      open = true;
    }
    setActive(s.active);
  }

  function reallyHide() {
    closing = 0;
    panel.classList.remove('open', 'closing', 'long');
    grid.querySelector('.picked')?.classList.remove('picked');
    if (canPopover && host.isConnected) {
      try {
        host.hidePopover();
      } catch {
        /* not open */
      }
    }
    open = false;
    state = null;
    lastAnnounced = '';
    sr.textContent = '';
  }

  return {
    owns: (el) =>
      el === host || el === scratchHost || el === panel || (el instanceof Node && (panel.contains(el) || host.contains(el))),
    scratch,
    get open() {
      return open && !closing;
    },
    columns: COLUMNS,
    show,
    setActive,
    hide() {
      if (!open || closing) return;
      reallyHide();
    },
    confirm(i: number) {
      if (!open) return;
      const cell = grid.children[i] as HTMLElement | undefined;
      cell?.classList.add('picked');
      panel.classList.add('closing');
      const quick = matchMedia('(prefers-reduced-motion: reduce)').matches;
      closing = window.setTimeout(reallyHide, quick ? 0 : 140);
    },
    destroy() {
      reallyHide();
      host.remove();
      scratchHost.remove();
    },
  };
}
