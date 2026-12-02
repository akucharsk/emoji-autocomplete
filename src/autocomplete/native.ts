// Spotting a site's own ":" emoji suggestions.
//
// While a ":query" token is open, watch the page for elements that appear (or are revealed)
// near the caret. If one of them looks like an emoji list -- several emoji glyphs or emoji
// images, and either list/menu roles or the typed letters -- the site has its own feature
// and the extension steps aside.

const EMOJI = /\p{Extended_Pictographic}/gu;
const EMOJI_ONE = /\p{Extended_Pictographic}/u;
const SHORTCODE_ALT = /^:[\w+-]+:$/;
const ROLES = '[role="listbox"],[role="option"],[role="menu"],[role="menuitem"],[role="grid"],[role="gridcell"],[role="dialog"],[role="tooltip"]';
const POPUP_ROOT = '[role="listbox"],[role="menu"],[role="dialog"],[role="tooltip"],[popover],dialog';
/** How long a page change stays a candidate. */
const RECENT_MS = 1500;
const MAX_TRACKED = 300;

export class NativeWatcher {
  private observer: MutationObserver | null = null;
  private recent = new Map<Element, number>();

  constructor(private readonly isOurs: (el: Element) => boolean) {}

  /** Start watching (cheap to call repeatedly). */
  arm() {
    if (this.observer) return;
    this.observer = new MutationObserver((records) => {
      const now = performance.now();
      for (const r of records) {
        if (r.type === 'childList') {
          r.addedNodes.forEach((n) => n.nodeType === Node.ELEMENT_NODE && this.note(n as Element, now));
        } else if (r.target.nodeType === Node.ELEMENT_NODE) {
          this.note(r.target as Element, now);
        }
      }
    });
    this.observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden', 'aria-hidden', 'aria-expanded', 'open', 'data-state'],
    });
  }

  disarm() {
    this.observer?.disconnect();
    this.observer = null;
    this.recent.clear();
  }

  private note(el: Element, now: number) {
    if (this.isOurs(el)) return;
    this.recent.delete(el);
    this.recent.set(el, now);
    if (this.recent.size > MAX_TRACKED) {
      const oldest = this.recent.keys().next().value;
      if (oldest) this.recent.delete(oldest);
    }
  }

  /** Is the page showing its own emoji list for this token right now? */
  check(field: HTMLElement, query: string, caret: DOMRect | null): boolean {
    const now = performance.now();
    const candidates = new Set<Element>();

    // The field may point at its popup directly (ARIA combobox pattern).
    const root = field.getRootNode() as Document | ShadowRoot;
    for (const attr of ['aria-controls', 'aria-owns', 'aria-activedescendant']) {
      for (const id of (field.getAttribute(attr) || '').split(/\s+/).filter(Boolean)) {
        const el = root.getElementById?.(id) ?? document.getElementById(id);
        if (el) candidates.add(el);
      }
    }
    for (const [el, t] of this.recent) if (now - t < RECENT_MS) candidates.add(el);

    const seen = new Set<Element>();
    for (const el of candidates) {
      if (!el.isConnected || this.isOurs(el) || field.contains(el) || el.contains(field)) continue;
      const box = popupRoot(el, field);
      if (!box || seen.has(box)) continue;
      seen.add(box);
      if (looksLikeEmojiList(box, query, caret)) return true;
    }
    return false;
  }
}

/** Climb from a changed element to the popup that holds it, stopping before page-sized containers. */
function popupRoot(el: Element, field: HTMLElement): Element | null {
  const vw = innerWidth;
  const vh = innerHeight;
  let best: Element | null = null;
  let cur: Element | null = el;
  for (let i = 0; cur && cur !== document.body && cur !== document.documentElement && i < 8; i++) {
    if (cur.contains(field)) break;
    const r = cur.getBoundingClientRect();
    if (r.width * r.height > 0.45 * vw * vh) break;
    best = cur;
    if (cur.matches(POPUP_ROOT)) break;
    const pos = getComputedStyle(cur).position;
    if (pos === 'fixed' || pos === 'absolute') break;
    cur = cur.parentElement;
  }
  return best;
}

function looksLikeEmojiList(box: Element, query: string, caret: DOMRect | null): boolean {
  const r = box.getBoundingClientRect();
  if (r.width < 40 || r.height < 24) return false;
  const visible = (box as HTMLElement).checkVisibility?.({ opacityProperty: true, visibilityProperty: true } as CheckVisibilityOptions) ?? true;
  if (!visible) return false;
  if (caret) {
    // Must sit near what is being typed.
    const dx = Math.max(r.left - caret.right, caret.left - r.right, 0);
    const dy = Math.max(r.top - caret.bottom, caret.top - r.bottom, 0);
    if (dx > 600 || dy > 420) return false;
  }
  const text = (box.textContent || '').slice(0, 4000);
  if (text.length >= 4000) return false; // a message thread, not a popup

  let emoji = (text.match(EMOJI) || []).length;
  box.querySelectorAll('img').forEach((img) => {
    const alt = img.alt || '';
    if (EMOJI_ONE.test(alt) || SHORTCODE_ALT.test(alt) || /emoji/i.test(img.className + ' ' + img.src)) emoji += 1;
  });
  emoji += Math.min(box.querySelectorAll('[data-emoji],[data-emoji-name],[data-emoji-id]').length, 10);
  if (emoji < 2) return false;

  const roles = box.matches(ROLES) || !!box.querySelector(ROLES);
  const mentions = query.length > 0 && text.toLowerCase().includes(query.toLowerCase());
  return roles || mentions;
}
