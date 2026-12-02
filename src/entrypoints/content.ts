// Runs in every page and frame. Passive until a ":" is typed in a text box.
import { browser } from 'wxt/browser';
import { createAutocomplete } from '@/autocomplete/engine';
import { createListView } from '@/autocomplete/view';
import { normalizeHost, siteStatus } from '@/lib/sites';
import { DEFAULT_SETTINGS, loadStore, markDetected, recordUse } from '@/lib/store';
import type { Message, StoreShape } from '@/lib/types';

/** The tab's own host, even from inside an iframe. */
function topHost(): string {
  if (window.top === window) return location.hostname;
  try {
    return window.top!.location.hostname;
  } catch {
    /* cross-origin */
  }
  const ancestors = (location as Location & { ancestorOrigins?: DOMStringList }).ancestorOrigins;
  if (ancestors?.length) {
    try {
      return new URL(ancestors[ancestors.length - 1] ?? '').hostname;
    } catch {
      /* ignore */
    }
  }
  try {
    return new URL(document.referrer).hostname;
  } catch {
    return '';
  }
}

/** about:blank and srcdoc frames have no host of their own; use the parent's. */
function frameHost(): string {
  if (location.hostname) return location.hostname;
  try {
    return window.parent.location.hostname;
  } catch {
    return '';
  }
}

export default defineContentScript({
  matches: ['<all_urls>'],
  allFrames: true,
  matchAboutBlank: true,
  runAt: 'document_start',
  main(ctx) {
    const w = window as unknown as { __emojiAutocomplete?: boolean };
    if (w.__emojiAutocomplete) return;
    w.__emojiAutocomplete = true;

    const hosts = [frameHost(), topHost()];
    let store: StoreShape = { settings: DEFAULT_SETTINGS, sites: {}, detected: {}, usage: {} };
    let ready = false;
    const status = () => siteStatus(hosts, store.settings, store.sites, store.detected);

    const send = (msg: Message) => {
      if (ctx.isInvalid) return;
      try {
        void browser.runtime.sendMessage(msg).catch(() => {});
      } catch {
        /* extension reloaded; this copy is orphaned */
      }
    };
    const report = () => window.top === window && send({ type: 'status', status: status() });

    const engine = createAutocomplete({
      settings: () => store.settings,
      usage: () => store.usage,
      enabledHere: () => ready && status().on,
      // Only learn a site while it is on by default; your own "on" for a site is final.
      detectNative: () => ready && store.settings.autoDetect && status().reason === 'default',
      makeView: (events) => createListView(events),
      onPicked: (emoji) => {
        if (!ctx.isInvalid) void recordUse(emoji).catch(() => {});
      },
      onNativeDetected: () => {
        const host = normalizeHost(hosts[0] || hosts[1] || '');
        if (host && !ctx.isInvalid) void markDetected(host).catch(() => {});
      },
    });

    loadStore().then(
      (s) => {
        store = s;
        ready = true;
        report();
        engine.refresh();
      },
      () => {},
    );
    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || ctx.isInvalid) return;
      loadStore().then(
        (s) => {
          const wasOn = status().on;
          store = s;
          if (status().on !== wasOn || 'sites' in changes || 'detected' in changes || 'settings' in changes) report();
          engine.refresh();
        },
        () => {},
      );
    });
    // Back/forward cache restores the page without re-running the script.
    window.addEventListener('pageshow', (e) => e.persisted && report());
    ctx.onInvalidated(() => engine.destroy());
  },
});
