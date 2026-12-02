// Keeps the toolbar icon honest per tab: full colour where suggestions are on,
// greyed out where they are off (the content script of each tab's top frame reports in).
import { browser } from 'wxt/browser';
import type { Message, SiteStatus } from '@/lib/types';

const ON = { 16: '/icons/icon-16.png', 32: '/icons/icon-32.png' };
const OFF = { 16: '/icons/off-16.png', 32: '/icons/off-32.png' };

function titleFor(s: SiteStatus): string {
  if (s.on) return 'Emoji Autocomplete: on here. Type : and a name.';
  switch (s.reason) {
    case 'disabled':
      return 'Emoji Autocomplete: switched off everywhere';
    case 'choice':
      return `Emoji Autocomplete: you turned it off on ${s.host}`;
    case 'builtin':
      return `Emoji Autocomplete: off, ${s.app} has its own emoji suggestions`;
    case 'detected':
      return `Emoji Autocomplete: off, ${s.host} showed its own emoji suggestions`;
    default:
      return 'Emoji Autocomplete';
  }
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((raw, sender) => {
    const msg = raw as Message;
    if (msg?.type === 'status') {
      const tabId = sender.tab?.id;
      if (tabId == null || sender.frameId !== 0) return;
      void browser.action.setIcon({ tabId, path: msg.status.on ? ON : OFF }).catch(() => {});
      void browser.action.setTitle({ tabId, title: titleFor(msg.status) }).catch(() => {});
    } else if (msg?.type === 'openOptions') {
      void browser.runtime.openOptionsPage();
    }
  });
});
