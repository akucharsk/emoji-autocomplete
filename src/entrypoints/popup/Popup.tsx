import { Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { Key } from '@/components/key';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useStore, useSystemTheme } from '@/hooks/use-store';
import { autoStatus, flipSite, statusLine } from '@/lib/site-copy';
import { normalizeHost, siteStatus } from '@/lib/sites';
import { saveSettings } from '@/lib/store';

type Tab = { host: string; ok: boolean } | null;

function useActiveTab(): Tab | undefined {
  const [tab, setTab] = useState<Tab | undefined>(undefined);
  useEffect(() => {
    browser.tabs.query({ active: true, currentWindow: true }).then(
      ([t]) => {
        try {
          const u = new URL(t?.url ?? '');
          setTab({ host: normalizeHost(u.hostname), ok: /^(https?|file):$/.test(u.protocol) && !!u.hostname });
        } catch {
          setTab(null);
        }
      },
      () => setTab(null),
    );
  }, []);
  return tab;
}

export function Popup() {
  useSystemTheme();
  const store = useStore();
  const tab = useActiveTab();
  const [busy, setBusy] = useState(false);

  if (!store || tab === undefined) return <div className="h-48" />;

  const status = tab?.ok ? siteStatus([tab.host], store.settings, store.sites, store.detected) : null;
  const auto = tab?.ok ? autoStatus(tab.host, store) : null;
  const used = Object.entries(store.usage)
    .sort((a, b) => b[1].n - a[1].n || b[1].t - a[1].t)
    .slice(0, 8)
    .map(([e]) => e);

  const flip = async () => {
    if (!tab?.ok) return;
    setBusy(true);
    await flipSite(tab.host, store);
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-4 p-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[15px] font-bold">Emoji Autocomplete</h1>
        <Switch checked={store.settings.enabled} onCheckedChange={(v) => void saveSettings({ enabled: v })} aria-label="Suggestions on every site" />
      </header>

      <section className="flex items-start gap-3 rounded-lg border p-3.5">
        {tab?.ok && status && auto ? (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold" title={tab.host}>
                {tab.host}
              </p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {status.on && status.reason === 'default' ? (
                  <>
                    Suggestions are on. Type <Key>:</Key> and a name, like <Key>:thu</Key>
                  </>
                ) : (
                  statusLine(status, auto)
                )}
              </p>
            </div>
            <Switch
              className="mt-0.5"
              checked={status.on}
              disabled={busy || status.reason === 'disabled'}
              onCheckedChange={() => void flip()}
              aria-label={`Suggestions on ${tab.host}`}
            />
          </>
        ) : (
          <div>
            <p className="text-[14px] font-semibold">Not available on this page</p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">Browsers keep extensions out of their own pages and stores. It works on ordinary websites.</p>
          </div>
        )}
      </section>

      {used.length > 0 && (
        <section>
          <h2 className="mb-1.5 text-[12px] font-semibold text-muted-foreground">Frequently used</h2>
          <div className="flex gap-1.5">
            {used.map((e) => (
              <span key={e} className="font-emoji text-[20px] leading-none">
                {e}
              </span>
            ))}
          </div>
        </section>
      )}

      <Button variant="outline" onClick={() => void browser.runtime.openOptionsPage().then(() => window.close())}>
        <Settings />
        Settings
      </Button>
    </div>
  );
}
