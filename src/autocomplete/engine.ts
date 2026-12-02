// The autocomplete controller: watches typing, opens the list on ":", handles the keys,
// inserts the pick, converts finished :shortcodes:, and steps aside for a site's own list.
// Framework-free so it can run in every page and frame without weight.
import { findByCode, search, withTone, type Match } from '@/lib/emoji';
import type { Settings, Usage } from '@/lib/types';
import { activeField, readToken, replaceToken, sameToken, tokenAnchor, type Anchor, type Token } from './fields';
import { NativeWatcher } from './native';

export type Theme = 'light' | 'dark';

export interface ViewState {
  query: string;
  matches: Match[];
  active: number;
  anchor: Anchor;
  theme: Theme;
  /** Enter inserts (otherwise only Tab does); shown in the key hints. */
  enterSelects: boolean;
}

export interface ListView {
  /** True for the extension's own elements, which must never pass for the site's list. */
  owns(el: EventTarget): boolean;
  /** A place inside the extension's shadow root to measure text fields. */
  readonly scratch: HTMLElement;
  readonly open: boolean;
  /** Cells per row in the grid, for Up/Down. */
  readonly columns: number;
  show(state: ViewState): void;
  setActive(i: number): void;
  hide(): void;
  /** Mark the picked row; the list then closes itself after a brief beat (hide() waits for it). */
  confirm(i: number): void;
  destroy(): void;
}

export interface ViewEvents {
  pick(i: number): void;
  hover(i: number): void;
}

export interface EngineDeps {
  settings(): Settings;
  usage(): Record<string, Usage>;
  /** False when the extension is off for this site. */
  enabledHere(): boolean;
  /** Watch for the site's own emoji list. */
  detectNative(): boolean;
  makeView(events: ViewEvents): ListView;
  onPicked(emoji: string): void;
  onNativeDetected(): void;
}

type Trigger = 'input' | 'other';

export function createAutocomplete(deps: EngineDeps) {
  let token: Token | null = null;
  let matches: Match[] = [];
  let active = 0;
  let navigated = false;
  let dismissed: Token | null = null;
  let colonAt = -1e9;
  let composing = false;
  let busy = false;
  let steppedAside = false;
  let swallowKeyUp: string | null = null;
  let frame = 0;
  let pending: Trigger | null = null;
  let rechecks: number[] = [];
  let theme: { token: Token; value: 'light' | 'dark' } | null = null;
  let anchor: Anchor | null = null;

  const view = deps.makeView({
    pick: (i) => void pick(i),
    hover: (i) => {
      if (i === active) return;
      active = i;
      navigated = true;
      view.setActive(i);
    },
  });
  const watcher = new NativeWatcher((el) => view.owns(el));

  function clearRechecks() {
    rechecks.forEach((t) => clearTimeout(t));
    rechecks = [];
  }

  function closeAll() {
    view.hide();
    token = null;
    matches = [];
    anchor = null;
    clearRechecks();
    watcher.disarm();
  }

  function schedule(trigger: Trigger) {
    pending = pending === 'input' || trigger === 'input' ? 'input' : 'other';
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const t = pending ?? 'other';
      pending = null;
      evaluate(t);
    });
  }

  function nativeShowing(tok: Token): boolean {
    if (!deps.detectNative()) return false;
    const a = anchor ?? tokenAnchor(tok, view.scratch);
    const caret = a ? new DOMRect(a.left, a.top, 1, a.bottom - a.top) : null;
    if (!watcher.check(tok.field.el, tok.query, caret)) return false;
    steppedAside = true;
    closeAll();
    deps.onNativeDetected();
    return true;
  }

  function evaluate(trigger: Trigger) {
    if (busy || composing) return;
    if (steppedAside || !deps.enabledHere()) return closeAll();
    const field = activeField();
    if (!field) return closeAll();
    const tok = readToken(field);
    if (!tok) {
      dismissed = null;
      return closeAll();
    }
    const s = deps.settings();

    if (tok.closed) {
      // ":smile:" just finished with its closing colon: swap it for the emoji.
      if (trigger === 'input' && s.convertTyped && performance.now() - colonAt < 1500) {
        const e = findByCode(tok.query);
        if (e) {
          closeAll();
          void insert(tok, withTone(e, s.skinTone), false);
          return;
        }
      }
      return closeAll();
    }

    if (dismissed && sameToken(dismissed, tok)) {
      view.hide();
      return;
    }
    dismissed = null;

    const sameSpot = sameToken(token, tok);
    token = tok;
    if (deps.detectNative()) {
      watcher.arm();
      if (nativeShowing(tok)) return;
      // Sites often draw their list a moment after the keystroke.
      clearRechecks();
      for (const ms of [120, 350, 800]) {
        rechecks.push(window.setTimeout(() => token && sameToken(token, tok) && !steppedAside && nativeShowing(token), ms));
      }
    }

    if (tok.query.length < s.openAfter) {
      view.hide();
      return;
    }
    const found = search(tok.query, { limit: s.maxResults, tone: s.skinTone, usage: deps.usage() });
    if (!found.length) {
      view.hide();
      return;
    }
    const sameList = sameSpot && view.open && matches.length === found.length && matches.every((m, i) => m.emoji === found[i]?.emoji);
    if (!sameList) {
      active = 0;
      if (!sameSpot) navigated = false;
    }
    matches = found;
    anchor = tokenAnchor(tok, view.scratch);
    if (!anchor) return closeAll();
    if (!theme || !sameToken(theme.token, tok)) theme = { token: tok, value: themeFor(tok.field.el) };
    view.show({ query: tok.query, matches, active, anchor, theme: theme.value, enterSelects: s.enterSelects });
  }

  async function insert(tok: Token, emoji: string, space: boolean) {
    busy = true;
    try {
      const ok = await replaceToken(tok, emoji, { space });
      if (ok) deps.onPicked(emoji);
    } finally {
      busy = false;
    }
  }

  async function pick(i: number) {
    const m = matches[i];
    const tok = token;
    if (!m || !tok || busy) return;
    view.confirm(i);
    closeAll();
    await insert(tok, m.emoji, true);
  }

  /** Left/Right step through the grid; Up/Down jump a row, staying in the same column when they can. */
  function move(dir: 'left' | 'right' | 'up' | 'down') {
    const n = matches.length;
    if (!n) return;
    const cols = Math.max(1, view.columns);
    if (dir === 'left') active = (active - 1 + n) % n;
    else if (dir === 'right') active = (active + 1) % n;
    else {
      const rows = Math.ceil(n / cols);
      const col = active % cols;
      let row = Math.floor(active / cols) + (dir === 'down' ? 1 : -1);
      row = (row + rows) % rows;
      active = Math.min(row * cols + col, n - 1);
    }
    navigated = true;
    view.setActive(active);
  }

  function dismiss() {
    dismissed = token;
    view.hide();
  }

  // ---- events ----------------------------------------------------------------------------

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === ':') colonAt = performance.now();
    if (!view.open || e.isComposing || busy) return;
    const s = deps.settings();
    const plain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
    // A bare ":" with nothing chosen yet lets Enter and Tab do their usual job.
    const pickable = (token?.query.length ?? 0) > 0 || navigated;
    let handled = true;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (!e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) move(e.key === 'ArrowDown' ? 'down' : 'up');
        else handled = false;
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
        // On a bare ":" the arrows still move the caret; once there is a query they walk the grid.
        if (plain && pickable) move(e.key === 'ArrowLeft' ? 'left' : 'right');
        else handled = false;
        break;
      case 'n':
      case 'p':
        if (e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) move(e.key === 'n' ? 'right' : 'left');
        else handled = false;
        break;
      case 'Enter':
        if (plain && s.enterSelects && pickable) void pick(active);
        else handled = false;
        break;
      case 'Tab':
        if (plain && pickable) void pick(active);
        else handled = false;
        break;
      case 'Escape':
        dismiss();
        break;
      default:
        handled = false;
    }
    if (handled) {
      e.preventDefault();
      e.stopImmediatePropagation();
      swallowKeyUp = e.key;
    }
  }

  function onKeyUp(e: KeyboardEvent) {
    if (swallowKeyUp && e.key === swallowKeyUp) {
      swallowKeyUp = null;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }

  const onInput = () => schedule('input');
  const onOther = () => schedule('other');
  const onViewport = () => view.open && schedule('other');
  const onCompositionStart = () => (composing = true);
  const onCompositionEnd = () => {
    composing = false;
    schedule('input');
  };
  const onMouseDown = (e: MouseEvent) => {
    if (view.open && !e.composedPath().some((t) => view.owns(t))) dismiss();
  };

  const opts = { capture: true } as const;
  window.addEventListener('keydown', onKeyDown, opts);
  window.addEventListener('keyup', onKeyUp, opts);
  document.addEventListener('input', onInput, opts);
  document.addEventListener('selectionchange', onOther);
  document.addEventListener('focusin', onOther, opts);
  document.addEventListener('focusout', onOther, opts);
  document.addEventListener('compositionstart', onCompositionStart, opts);
  document.addEventListener('compositionend', onCompositionEnd, opts);
  document.addEventListener('mousedown', onMouseDown, opts);
  window.addEventListener('scroll', onViewport, { capture: true, passive: true });
  window.addEventListener('resize', onViewport, { passive: true });

  return {
    /** Re-read settings and site status (call after they change). */
    refresh() {
      if (deps.enabledHere()) steppedAside = false;
      schedule('other');
    },
    destroy() {
      closeAll();
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown, opts);
      window.removeEventListener('keyup', onKeyUp, opts);
      document.removeEventListener('input', onInput, opts);
      document.removeEventListener('selectionchange', onOther);
      document.removeEventListener('focusin', onOther, opts);
      document.removeEventListener('focusout', onOther, opts);
      document.removeEventListener('compositionstart', onCompositionStart, opts);
      document.removeEventListener('compositionend', onCompositionEnd, opts);
      document.removeEventListener('mousedown', onMouseDown, opts);
      window.removeEventListener('scroll', onViewport, opts);
      window.removeEventListener('resize', onViewport);
      view.destroy();
    },
  };
}

/** Light or dark list, matching the background behind the field. */
function themeFor(el: Element): Theme {
  let cur: Element | null = el;
  while (cur) {
    const m = getComputedStyle(cur).backgroundColor.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const [r = 0, g = 0, b = 0, a = 1] = (m[1] ?? '').split(/[\s,/]+/).filter(Boolean).map(Number);
      if (a > 0.5) return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.45 ? 'dark' : 'light';
    }
    cur = cur.parentElement ?? ((cur.getRootNode() as ShadowRoot).host || null);
  }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
