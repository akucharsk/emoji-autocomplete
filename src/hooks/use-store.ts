import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { loadStore } from '@/lib/store';
import type { StoreShape } from '@/lib/types';

/** Everything in storage, kept live. `null` until the first read. */
export function useStore(): StoreShape | null {
  const [store, setStore] = useState<StoreShape | null>(null);
  useEffect(() => {
    let alive = true;
    const read = () => loadStore().then((s) => alive && setStore(s));
    void read();
    const onChange = (_: unknown, area: string) => area === 'local' && void read();
    browser.storage.onChanged.addListener(onChange);
    return () => {
      alive = false;
      browser.storage.onChanged.removeListener(onChange);
    };
  }, []);
  return store;
}

/** Follow the system light/dark setting. */
export function useSystemTheme() {
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('dark', mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);
}
