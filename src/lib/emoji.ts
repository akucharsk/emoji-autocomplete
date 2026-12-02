// Emoji lookup by shortcode: parsing the bundled data, ranking matches, skin tones,
// and hiding emoji this computer's font cannot draw.
import { EMOJI_JSON } from '@/generated/emoji-data';
import { CUSTOM_ALIASES } from './aliases';
import type { SkinTone, Usage } from './types';

type Row = [emoji: string, codes: string[], tags: string[], version: number, group: number, skins?: string[]];

export interface Emoji {
  emoji: string;
  /** Slack's name first, then aliases. */
  codes: string[];
  tags: string[];
  version: number;
  group: number;
  /** Variants light -> dark, when the emoji takes a skin tone. */
  skins?: string[];
  /** Position in the Unicode order, used to break ties. */
  order: number;
}

export interface Match {
  item: Emoji;
  /** The emoji to insert, skin tone applied. */
  emoji: string;
  /** The name shown: the alias that matched, else Slack's name. */
  code: string;
  /** [start, end) of the typed text inside `code`, for highlighting; null when matched by keyword. */
  hit: [number, number] | null;
  /** Keyword that matched when no shortcode did. */
  viaTag?: string;
  score: number;
}

let all: Emoji[] | null = null;
let byCode: Map<string, Emoji> | null = null;
let byEmoji: Map<string, Emoji> | null = null;

export function emojiList(): Emoji[] {
  if (!all) {
    const rows = JSON.parse(EMOJI_JSON) as Row[];
    all = rows.map(([emoji, codes, tags, version, group, skins], order) => ({ emoji, codes, tags, version, group, skins, order }));
    byCode = new Map();
    byEmoji = new Map();
    for (const e of all) {
      for (const c of e.codes) if (!byCode.has(c)) byCode.set(c, e);
      byEmoji.set(e.emoji, e);
      e.skins?.forEach((s) => byEmoji!.set(s, e));
    }
    applyCustomAliases(all, byCode, byEmoji);
  }
  return all;
}

/** Custom aliases win: the name is taken off whatever emoji had it and added to the target's names. */
function applyCustomAliases(list: Emoji[], codes: Map<string, Emoji>, emojis: Map<string, Emoji>) {
  for (const [raw, to] of Object.entries(CUSTOM_ALIASES)) {
    const alias = raw.toLowerCase().replace(/^:|:$/g, '');
    const target = codes.get(to.toLowerCase().replace(/^:|:$/g, '')) ?? emojis.get(to);
    if (!alias || !target) continue;
    for (const e of list) if (e !== target && e.codes.includes(alias)) e.codes = e.codes.filter((c) => c !== alias);
    if (!target.codes.includes(alias)) target.codes = [...target.codes, alias];
    codes.set(alias, target);
  }
}

export function findByCode(code: string): Emoji | undefined {
  emojiList();
  return byCode!.get(code.toLowerCase());
}

export function findByEmoji(emoji: string): Emoji | undefined {
  emojiList();
  return byEmoji!.get(emoji);
}

export function withTone(e: Emoji, tone: SkinTone): string {
  return tone > 0 && e.skins ? (e.skins[tone - 1] ?? e.emoji) : e.emoji;
}

/** Shown on a bare ":" before anything has been picked. */
const STARTERS = ['+1', 'joy', 'heart', 'smile', 'pray', 'tada', 'fire', 'eyes', 'white_check_mark', 'thinking_face', 'wave', 'sob'];

export function search(rawQuery: string, opts: { limit: number; tone: SkinTone; usage: Record<string, Usage> }): Match[] {
  const q = rawQuery.toLowerCase();
  const list = emojiList();
  const usageBonus = (e: Emoji) => {
    const u = opts.usage[e.emoji];
    return u ? Math.min(160, 45 * Math.log2(1 + u.n)) : 0;
  };

  if (!q) {
    // Bare colon: what you use most, topped up with common picks.
    const used = Object.entries(opts.usage)
      .sort((a, b) => b[1].n - a[1].n || b[1].t - a[1].t)
      .map(([emoji]) => findByEmoji(emoji))
      .filter((e): e is Emoji => !!e);
    const seen = new Set<Emoji>();
    const picks: Emoji[] = [];
    for (const e of [...used, ...STARTERS.map(findByCode).filter((e): e is Emoji => !!e)]) {
      if (seen.has(e) || !canDraw(e.emoji)) continue;
      seen.add(e);
      picks.push(e);
      if (picks.length >= opts.limit) break;
    }
    return picks.map((e) => ({ item: e, emoji: withTone(e, opts.tone), code: e.codes[0] ?? '', hit: null, score: 0 }));
  }

  const out: Match[] = [];
  for (const e of list) {
    let best = 0;
    let code = e.codes[0] ?? '';
    let hit: [number, number] | null = null;
    let viaTag: string | undefined;
    e.codes.forEach((c, i) => {
      let s = 0;
      let at = -1;
      // Shorter names first: ":thu" means :thumbsup: long before :thunder_cloud_and_rain:.
      // A single letter says too little for that; Unicode order (faces first) breaks those ties.
      const len = q.length > 1 ? 3 * Math.min(c.length, 40) : 0;
      if (c === q) (s = 1000), (at = 0);
      else if (c.startsWith(q)) (s = 800 - len), (at = 0);
      else {
        const w = wordStart(c, q);
        if (w > 0) (s = 600 - len), (at = w);
        else if (q.length >= 2 && (at = c.indexOf(q)) > 0) s = 380 - len;
      }
      if (s && i === 0) s += 6; // Slack's own name reads best
      if (s > best) (best = s), (code = c), (hit = [at, at + q.length]), (viaTag = undefined);
    });
    if (best < 500) {
      for (const t of e.tags) {
        let s = 0;
        if (t === q) s = 520;
        else if (q.length >= 2 && t.startsWith(q)) s = 330 - 3 * Math.min(t.length, 40);
        if (s > best) (best = s), (code = e.codes[0] ?? ''), (hit = null), (viaTag = t);
      }
    }
    if (best > 0) out.push({ item: e, emoji: withTone(e, opts.tone), code, hit, viaTag, score: best + usageBonus(e) });
  }
  out.sort((a, b) => b.score - a.score || a.item.order - b.item.order);
  // Skip what the font can't draw; checked lazily, only as far down as the grid needs.
  const shown: Match[] = [];
  for (const m of out) {
    if (shown.length >= opts.limit) break;
    if (canDraw(m.emoji)) shown.push(m);
  }
  return shown;
}

/** Index where q starts a later word of c (after "_" or "-"), else -1. */
function wordStart(c: string, q: string): number {
  let i = 0;
  while ((i = c.indexOf(q, i + 1)) > 0) if (c[i - 1] === '_' || c[i - 1] === '-') return i;
  return -1;
}

// ---- font support -------------------------------------------------------------------------

let probe: { ctx: CanvasRenderingContext2D; single: number } | null | undefined;
const drawableCache = new Map<string, boolean>();

/**
 * Can this computer's emoji font draw it? A missing emoji comes out as a monochrome box,
 * and a ZWJ sequence the font does not know falls apart into two or more glyphs side by side.
 */
export function canDraw(emoji: string): boolean {
  const hit = drawableCache.get(emoji);
  if (hit !== undefined) return hit;
  if (probe === undefined) {
    probe = null;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 24;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.font = '18px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
        ctx.textBaseline = 'top';
        probe = { ctx, single: ctx.measureText('😀').width };
        // No colour emoji font at all (or a canvas that lies): don't hide anything.
        if (!colored(probe.ctx, '😀')) probe = null;
      }
    } catch {
      probe = null;
    }
  }
  let ok = true;
  if (probe) {
    const parts = [...emoji.replace(/\uFE0F/g, '')].length;
    ok = colored(probe.ctx, emoji) && (parts < 2 || probe.ctx.measureText(emoji).width < probe.single * 1.45);
  }
  drawableCache.set(emoji, ok);
  return ok;
}

function colored(ctx: CanvasRenderingContext2D, s: string): boolean {
  ctx.clearRect(0, 0, 24, 24);
  ctx.fillText(s, 0, 2);
  const d = ctx.getImageData(0, 0, 24, 24).data;
  for (let i = 0; i < d.length; i += 4) {
    const [r = 0, g = 0, b = 0, a = 0] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
    if (a > 40 && (Math.abs(r - g) > 24 || Math.abs(g - b) > 24)) return true;
  }
  return false;
}
