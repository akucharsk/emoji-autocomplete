// Text fields: finding the one being typed in, reading the ":query" before the caret,
// locating it on screen, and replacing it with an emoji in a way rich editors accept.

export type Field =
  | { kind: 'text'; el: HTMLInputElement | HTMLTextAreaElement }
  | { kind: 'rich'; el: HTMLElement; root: Document | ShadowRoot };

export interface Token {
  field: Field;
  /** Letters typed after the colon (lowercase as typed; matching lowercases). */
  query: string;
  /** The whole ":query" (or ":code:" when closed) is [start, end) in `value` (text) or in `node` (rich). */
  start: number;
  end: number;
  node?: Text;
  /** Ends in a second colon: a finished :shortcode:. */
  closed: boolean;
  /** The token's text as read, to confirm it is still there before replacing it. */
  text: string;
}

const TEXT_INPUT_TYPES = new Set(['text', 'search']);
/** Code editors keep their own text model; ":" is everywhere in code. */
const CODE_EDITORS = '.monaco-editor, .cm-editor, .CodeMirror, .ace_editor, [data-emoji-autocomplete="off"]';

// A colon opens a token only at the start of the text or after a space or opening bracket/quote,
// so "12:30", "http://" and "re:" never do.
const OPEN = /(?:^|[\s([{"'“‘«])(:[a-z0-9_+-]*)$/i;
const CLOSED = /(?:^|[\s([{"'“‘«])(:[a-z0-9_+-]+:)$/i;
const LOOKBEHIND = 80;

/** The focused element, looking inside open shadow roots. */
export function deepActiveElement(): Element | null {
  let el: Element | null = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

export function activeField(): Field | null {
  const el = deepActiveElement();
  if (!el || !(el instanceof HTMLElement)) return null;
  if (el.closest(CODE_EDITORS)) return null;
  if (el instanceof HTMLTextAreaElement) return el.readOnly || el.disabled ? null : { kind: 'text', el };
  if (el instanceof HTMLInputElement) {
    if (!TEXT_INPUT_TYPES.has(el.type)) return null;
    return el.readOnly || el.disabled ? null : { kind: 'text', el };
  }
  if (el.isContentEditable) {
    let host = el;
    while (host.parentElement?.isContentEditable) host = host.parentElement;
    const root = el.getRootNode() as Document | ShadowRoot;
    return { kind: 'rich', el: host, root };
  }
  return null;
}

function selectionOf(root: Document | ShadowRoot): Selection | null {
  const r = root as ShadowRoot & { getSelection?: () => Selection | null };
  return (r instanceof ShadowRoot && r.getSelection?.()) || document.getSelection();
}

/** The ":query" ending at the caret, if the caret sits right after one. */
export function readToken(field: Field): Token | null {
  if (field.kind === 'text') {
    const { el } = field;
    const caret = el.selectionStart;
    if (caret == null || caret !== el.selectionEnd) return null;
    const before = el.value.slice(Math.max(0, caret - LOOKBEHIND), caret);
    return match(before, caret, (start, end, query, closed, text) => ({ field, query, start, end, closed, text }));
  }
  const sel = selectionOf(field.root);
  if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return null;
  let node = sel.focusNode;
  let offset = sel.focusOffset;
  // Caret between nodes: use the end of the text node just before it.
  if (node && node.nodeType === Node.ELEMENT_NODE && offset > 0) {
    const prev = node.childNodes[offset - 1];
    if (prev?.nodeType === Node.TEXT_NODE) (node = prev), (offset = (prev as Text).data.length);
  }
  if (!node || node.nodeType !== Node.TEXT_NODE || !field.el.contains(node)) return null;
  const text = node as Text;
  const before = text.data.slice(Math.max(0, offset - LOOKBEHIND), offset);
  return match(before, offset, (start, end, query, closed, tokText) => ({ field, query, start, end, closed, text: tokText, node: text }));
}

type Make = (start: number, end: number, query: string, closed: boolean, text: string) => Token;

function match(before: string, caret: number, make: Make): Token | null {
  const closed = CLOSED.exec(before);
  if (closed?.[1]) {
    const tok = closed[1];
    return make(caret - tok.length, caret, tok.slice(1, -1), true, tok);
  }
  const open = OPEN.exec(before);
  const tok = open?.[1];
  if (!tok) return null;
  return make(caret - tok.length, caret, tok.slice(1), false, tok);
}

/** Two tokens are the same if they start at the same place in the same field. */
export function sameToken(a: Token | null, b: Token | null): boolean {
  return !!a && !!b && a.field.el === b.field.el && a.start === b.start && a.node === b.node;
}

/** Text right after the token (to decide whether to add a space). */
function charAfter(tok: Token): string {
  if (tok.field.kind === 'text') return tok.field.el.value.charAt(tok.end);
  return tok.node?.data.charAt(tok.end) ?? '';
}

// ---- where the token is on screen ----------------------------------------------------------

export interface Anchor {
  left: number;
  top: number;
  bottom: number;
}

const MIRROR_PROPS = [
  'direction', 'boxSizing', 'width', 'height', 'overflowX', 'overflowY',
  'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderStyle',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'fontStyle', 'fontVariant', 'fontWeight', 'fontStretch', 'fontSize', 'fontSizeAdjust', 'lineHeight', 'fontFamily',
  'textAlign', 'textTransform', 'textIndent', 'textDecoration', 'letterSpacing', 'wordSpacing', 'tabSize',
  'whiteSpace', 'wordBreak', 'overflowWrap',
] as const;

/**
 * Screen position of the token's colon. Text fields are measured with an invisible copy
 * ("mirror") of the field laid out inside `scratch`, which belongs to the extension's shadow root.
 */
export function tokenAnchor(tok: Token, scratch: HTMLElement): Anchor | null {
  if (tok.field.kind === 'rich') {
    if (!tok.node?.isConnected) return null;
    const r = document.createRange();
    r.setStart(tok.node, tok.start);
    r.setEnd(tok.node, Math.min(tok.start + 1, tok.node.data.length));
    const rect = r.getClientRects()[0] ?? r.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      const box = tok.field.el.getBoundingClientRect();
      return { left: box.left, top: box.top, bottom: box.bottom };
    }
    return { left: rect.left, top: rect.top, bottom: rect.bottom };
  }

  const el = tok.field.el;
  const cs = getComputedStyle(el);
  const isInput = el instanceof HTMLInputElement;
  const mirror = document.createElement('div');
  const s = mirror.style;
  for (const p of MIRROR_PROPS) s[p] = cs[p];
  s.position = 'absolute';
  s.visibility = 'hidden';
  s.left = '0';
  s.top = '0';
  s.overflow = 'hidden';
  s.whiteSpace = isInput ? 'pre' : 'pre-wrap';
  if (!isInput) s.overflowWrap = 'break-word';
  if (isInput) s.height = 'auto';
  mirror.textContent = el.value.slice(0, tok.start);
  const mark = document.createElement('span');
  mark.textContent = el.value.slice(tok.start, tok.end) || ':';
  mirror.appendChild(mark);
  scratch.appendChild(mirror);
  const lineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25;
  const offTop = mark.offsetTop;
  const offLeft = mark.offsetLeft;
  scratch.removeChild(mirror);

  const box = el.getBoundingClientRect();
  let top: number;
  if (isInput) {
    // Single line: vertically the text sits in the middle of the box.
    top = box.top + (box.height - lineHeight) / 2;
  } else {
    top = box.top + offTop - el.scrollTop;
  }
  const left = box.left + offLeft - el.scrollLeft;
  const clampedLeft = Math.min(Math.max(left, box.left), box.right);
  const clampedTop = Math.min(Math.max(top, box.top), box.bottom - lineHeight);
  return { left: clampedLeft, top: clampedTop, bottom: clampedTop + lineHeight };
}

// ---- replacing the token -------------------------------------------------------------------

const tick = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));

function countOf(hay: string, needle: string): number {
  let n = 0;
  let i = 0;
  while ((i = hay.indexOf(needle, i)) !== -1) (n += 1), (i += needle.length);
  return n;
}

/**
 * Replace the token with `emoji` (plus a space when the next character is not already one).
 * Goes through the browser's own editing command so undo works and frameworks see a normal
 * text input; falls back to a synthetic paste, then to editing the DOM directly.
 */
export async function replaceToken(tok: Token, emoji: string, opts: { space: boolean }): Promise<boolean> {
  const next = charAfter(tok);
  const text = emoji + (opts.space && !/^\s$/.test(next) ? ' ' : '');
  return tok.field.kind === 'text' ? replaceInTextField(tok, text) : replaceInRich(tok, text);
}

function replaceInTextField(tok: Token, text: string): boolean {
  const el = (tok.field as Extract<Field, { kind: 'text' }>).el;
  if (el.value.slice(tok.start, tok.end) !== tok.text) return false;
  el.focus();
  el.setSelectionRange(tok.start, tok.end);
  let ok = false;
  try {
    ok = document.execCommand('insertText', false, text);
  } catch {
    ok = false;
  }
  if (ok && el.value.slice(tok.start, tok.start + text.length) === text) return true;
  // Fallback: write the value directly and announce it like typing would.
  if (el.value.slice(tok.start, tok.end) === tok.text) el.setRangeText(text, tok.start, tok.end, 'end');
  else return false;
  el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
  return true;
}

async function replaceInRich(tok: Token, text: string): Promise<boolean> {
  const field = tok.field as Extract<Field, { kind: 'rich' }>;
  const node = tok.node;
  if (!node?.isConnected) return false;
  const expected = tok.text;
  if (node.data.slice(tok.start, tok.end) !== expected) return false;
  const host = field.el;
  const before = countOf(host.textContent ?? '', text.trim());

  const select = () => {
    const sel = selectionOf(field.root);
    if (!sel) return false;
    const range = document.createRange();
    range.setStart(node, tok.start);
    range.setEnd(node, tok.end);
    sel.removeAllRanges();
    sel.addRange(range);
    return true;
  };
  if (host !== deepActiveElement() && !host.contains(deepActiveElement())) host.focus();
  if (!select()) return false;
  // Editors such as Lexical sync their model from "selectionchange"; let it arrive first.
  await tick();
  if (!node.isConnected || node.data.slice(tok.start, tok.end) !== expected) return false;
  select();

  let handled = false;
  try {
    handled = document.execCommand('insertText', false, text);
  } catch {
    handled = false;
  }
  await tick(20);
  if (handled && countOf(host.textContent ?? '', text.trim()) > before) return true;
  // The editor changed something, even if it normalised the emoji: don't insert a second copy.
  const untouched = () => node.isConnected && node.data.slice(tok.start, tok.end) === expected;
  if (handled && !untouched()) return true;

  // Second try: hand the editor a paste, which every rich editor implements.
  if (untouched()) {
    select();
    const dt = new DataTransfer();
    dt.setData('text/plain', text);
    const paste = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    host.dispatchEvent(paste);
    await tick(20);
    if (countOf(host.textContent ?? '', text.trim()) > before || !untouched()) return true;
  }

  // Last resort: edit the text node and tell the page.
  if (untouched()) {
    node.replaceData(tok.start, tok.end - tok.start, text);
    const sel = selectionOf(field.root);
    if (sel) {
      const caret = document.createRange();
      caret.setStart(node, tok.start + text.length);
      caret.collapse(true);
      sel.removeAllRanges();
      sel.addRange(caret);
    }
    host.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    return true;
  }
  return false;
}
