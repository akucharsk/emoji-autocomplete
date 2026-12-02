import { browser } from 'wxt/browser';
import type { DetectedSite, Settings, SiteChoice, StoreShape, Usage } from './types';

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  openAfter: 0,
  enterSelects: true,
  convertTyped: true,
  maxResults: 24,
  skinTone: 0,
  autoDetect: true,
};

/** Usage history is trimmed to the most recent picks so storage stays small. */
const USAGE_KEEP = 200;

export async function loadStore(): Promise<StoreShape> {
  const r = (await browser.storage.local.get(['settings', 'sites', 'detected', 'usage'])) as Partial<StoreShape>;
  return {
    settings: { ...DEFAULT_SETTINGS, ...(r.settings || {}) },
    sites: r.sites || {},
    detected: r.detected || {},
    usage: r.usage || {},
  };
}

export async function saveSettings(patch: Partial<Settings>) {
  const { settings } = await loadStore();
  await browser.storage.local.set({ settings: { ...settings, ...patch } });
}

/** `null` clears your choice so the site goes back to automatic. */
export async function setSiteChoice(host: string, choice: SiteChoice | null) {
  const { sites } = await loadStore();
  if (choice) sites[host] = choice;
  else delete sites[host];
  await browser.storage.local.set({ sites });
}

export async function markDetected(host: string) {
  const { detected } = await loadStore();
  if (detected[host]) return;
  detected[host] = { at: Date.now() } satisfies DetectedSite;
  await browser.storage.local.set({ detected });
}

export async function forgetDetected(host: string) {
  const { detected } = await loadStore();
  delete detected[host];
  await browser.storage.local.set({ detected });
}

export async function recordUse(emoji: string) {
  const { usage } = await loadStore();
  const prev = usage[emoji];
  usage[emoji] = { n: (prev?.n ?? 0) + 1, t: Date.now() };
  let entries = Object.entries(usage);
  if (entries.length > USAGE_KEEP) {
    entries = entries.sort((a, b) => b[1].t - a[1].t).slice(0, USAGE_KEEP);
  }
  await browser.storage.local.set({ usage: Object.fromEntries(entries) as Record<string, Usage> });
}

export async function clearUsage() {
  await browser.storage.local.set({ usage: {} });
}
