// What to say about a site's status, and how to flip it. Shared by the popup and options.
import { siteStatus } from './sites';
import { setSiteChoice } from './store';
import type { SiteStatus, StoreShape } from './types';

export function shortDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** One sentence: on or off here, and why. */
export function statusLine(s: SiteStatus, auto: SiteStatus): string {
  if (s.reason === 'disabled') return 'Suggestions are off on every site.';
  if (s.on && s.reason === 'choice' && !auto.on) {
    return auto.reason === 'builtin'
      ? `On, because you turned it on. ${auto.app} also has its own emoji suggestions.`
      : 'On, because you turned it on. This site also showed its own emoji list.';
  }
  if (s.on) return 'Suggestions are on. Type : and a name, like :thu';
  if (s.reason === 'choice') return 'Off. You turned it off on this site.';
  if (s.reason === 'builtin') return `Off. ${s.app} has its own emoji suggestions.`;
  if (s.reason === 'detected') return `Off. This site showed its own emoji list (${shortDate(s.detectedAt ?? Date.now())}).`;
  return '';
}

/** The status with your own choice ignored: what the site would be left to itself. */
export function autoStatus(host: string, store: StoreShape): SiteStatus {
  return siteStatus([host], store.settings, {}, store.detected);
}

/** Flip the site. When the flip lands on what it would be anyway, forget your choice instead of storing it. */
export async function flipSite(host: string, store: StoreShape) {
  const now = siteStatus([host], store.settings, store.sites, store.detected);
  const auto = autoStatus(host, store);
  const want = !now.on;
  const key = now.reason === 'choice' ? now.host : host;
  if (auto.on === want) await setSiteChoice(key, null);
  else await setSiteChoice(host, want ? 'on' : 'off');
}
