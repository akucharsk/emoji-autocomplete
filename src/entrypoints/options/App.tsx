import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createAutocomplete } from '@/autocomplete/engine';
import { createListView } from '@/autocomplete/view';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useStore, useSystemTheme } from '@/hooks/use-store';
import { Key } from '@/components/key';
import { shortDate } from '@/lib/site-copy';
import { BUILTIN_NATIVE, normalizeHost } from '@/lib/sites';
import { clearUsage, forgetDetected, recordUse, saveSettings, setSiteChoice } from '@/lib/store';
import type { Settings, SkinTone, StoreShape } from '@/lib/types';

const TONES: { tone: SkinTone; emoji: string; label: string }[] = [
  { tone: 0, emoji: '✋', label: 'Default' },
  { tone: 1, emoji: '✋🏻', label: 'Light' },
  { tone: 2, emoji: '✋🏼', label: 'Medium-light' },
  { tone: 3, emoji: '✋🏽', label: 'Medium' },
  { tone: 4, emoji: '✋🏾', label: 'Medium-dark' },
  { tone: 5, emoji: '✋🏿', label: 'Dark' },
];

/** A segmented control in the standard idiom: the selected segment takes the blue tint. */
const segment =
  'h-8 px-3 text-[13px] font-medium data-[state=on]:border-blue data-[state=on]:bg-accent data-[state=on]:text-accent-foreground';

export function App() {
  useSystemTheme();
  const store = useStore();
  if (!store) return <div className="min-h-screen" />;
  const s = store.settings;
  const set = (patch: Partial<Settings>) => void saveSettings(patch);

  return (
    <div className="mx-auto max-w-[720px] px-6 pt-10 pb-16">
      <header className="flex items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-[22px] font-bold">Emoji Autocomplete</h1>
          <p className="text-[14px] text-muted-foreground">Slack-style :shortcodes: in every text box.</p>
        </div>
        <label className="flex items-center gap-3 text-[14px] font-medium">
          {s.enabled ? 'On' : 'Off'}
          <Switch checked={s.enabled} onCheckedChange={(v) => set({ enabled: v })} aria-label="Suggestions on every site" />
        </label>
      </header>

      <Section
        title="Try it"
        note={
          <>
            Type <Key>:</Key> and a few letters. Arrows choose, <Key>Tab</Key> or <Key>Enter</Key> inserts, <Key>Esc</Key> closes.
          </>
        }
      >
        <TryIt store={store} />
      </Section>

      <Section title="Typing">
        <Row label="Show suggestions" note="How many letters to type after the colon before the grid opens.">
          <ToggleGroup type="single" variant="outline" value={String(s.openAfter)} onValueChange={(v) => v && set({ openAfter: Number(v) as Settings['openAfter'] })}>
            <ToggleGroupItem value="0" className={segment}>Right away</ToggleGroupItem>
            <ToggleGroupItem value="1" className={segment}>After 1 letter</ToggleGroupItem>
            <ToggleGroupItem value="2" className={segment}>After 2</ToggleGroupItem>
          </ToggleGroup>
        </Row>
        <Row label="Enter inserts the emoji" note="When off, only Tab inserts and Enter always sends your message.">
          <Switch checked={s.enterSelects} onCheckedChange={(v) => set({ enterSelects: v })} aria-label="Enter inserts the emoji" />
        </Row>
        <Row label="Convert typed shortcodes" note="Typing :smile: with the closing colon turns it into 😄.">
          <Switch checked={s.convertTyped} onCheckedChange={(v) => set({ convertTyped: v })} aria-label="Convert typed shortcodes" />
        </Row>
        <Row label="Number of suggestions" note="Shown eight to a row.">
          <ToggleGroup type="single" variant="outline" value={String(s.maxResults)} onValueChange={(v) => v && set({ maxResults: Number(v) })}>
            {[16, 24, 40].map((n) => (
              <ToggleGroupItem key={n} value={String(n)} className={`${segment} tabular-nums`}>
                {n}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Row>
        <Row label="Skin tone" note="Used for every emoji that comes in skin tones.">
          <ToggleGroup type="single" value={String(s.skinTone)} onValueChange={(v) => v && set({ skinTone: Number(v) as SkinTone })} spacing={1}>
            {TONES.map((t) => (
              <ToggleGroupItem
                key={t.tone}
                value={String(t.tone)}
                aria-label={t.label}
                title={t.label}
                className="size-9 rounded-md p-0 data-[state=on]:bg-accent data-[state=on]:ring-2 data-[state=on]:ring-blue"
              >
                <span className="font-emoji text-[20px] leading-none">{t.emoji}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Row>
      </Section>

      <Sites store={store} />

      <MostUsed store={store} />

      <p className="mt-12 text-[13px] text-muted-foreground">
        Everything stays in this browser. Shortcodes follow Slack’s names, with GitHub’s and the Unicode names as aliases.
      </p>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="text-[18px] font-bold">{title}</h2>
      {note && <p className="mt-0.5 text-[14px] text-muted-foreground">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Row({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b py-3.5 last:border-b-0">
      <div className="min-w-[220px] flex-1">
        <p className="font-semibold">{label}</p>
        {note && <p className="text-[13px] text-muted-foreground">{note}</p>}
      </div>
      {children}
    </div>
  );
}

/** A text box with the real autocomplete running on this page. */
function TryIt({ store }: { store: StoreShape }) {
  const ref = useRef(store);
  ref.current = store;
  useEffect(() => {
    const engine = createAutocomplete({
      settings: () => ref.current.settings,
      usage: () => ref.current.usage,
      enabledHere: () => ref.current.settings.enabled,
      detectNative: () => false,
      makeView: (events) => createListView(events),
      onPicked: (emoji) => void recordUse(emoji),
      onNativeDetected: () => {},
    });
    return () => engine.destroy();
  }, []);
  return (
    <textarea
      rows={3}
      placeholder="Message #general"
      aria-label="Try it"
      className="w-full resize-y rounded-lg border border-input bg-card px-3 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:border-foreground/40 focus-visible:outline-none"
    />
  );
}

function OnOff({ on, note }: { on: boolean; note?: string }) {
  return (
    <Badge variant="secondary" className={on ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}>
      {on ? 'On' : 'Off'}
      {note && <span className="font-normal">· {note}</span>}
    </Badge>
  );
}

function Sites({ store }: { store: StoreShape }) {
  const [draft, setDraft] = useState('');
  const [showAll, setShowAll] = useState(false);
  const builtinHosts = new Set(BUILTIN_NATIVE.flatMap((b) => b.hosts));
  const choices = Object.entries(store.sites)
    .filter(([h]) => !builtinHosts.has(h))
    .sort(([a], [b]) => a.localeCompare(b));
  const detected = Object.entries(store.detected).sort((a, b) => b[1].at - a[1].at);

  const add = () => {
    let host = draft.trim();
    try {
      host = new URL(host.includes('://') ? host : `https://${host}`).hostname;
    } catch {
      return;
    }
    host = normalizeHost(host);
    if (!host) return;
    void setSiteChoice(host, 'off');
    setDraft('');
  };

  return (
    <Section title="Sites" note="Suggestions stay off where a site already has its own. Your choice for a site always wins.">
      <Row label="Detect sites with their own emoji list" note="When a site shows its own emoji suggestions as you type, turn off there from then on.">
        <Switch checked={store.settings.autoDetect} onCheckedChange={(v) => void saveSettings({ autoDetect: v })} aria-label="Detect sites with their own emoji list" />
      </Row>

      <form
        className="flex flex-wrap gap-2 py-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="example.com"
          aria-label="Site to turn off"
          data-emoji-autocomplete="off"
          className="h-9 max-w-[320px]"
        />
        <Button
          type="submit"
          variant="outline"
          disabled={!draft.trim()}
          className="disabled:border-input disabled:text-muted-foreground disabled:opacity-100"
        >
          Turn off
        </Button>
      </form>

      {choices.length > 0 && (
        <SiteGroup title="Your choices">
          {choices.map(([host, choice]) => (
            <SiteRow key={host} host={host} badge={<OnOff on={choice === 'on'} />}>
              <LinkButton onClick={() => void setSiteChoice(host, null)}>Reset</LinkButton>
            </SiteRow>
          ))}
        </SiteGroup>
      )}

      {detected.length > 0 && (
        <SiteGroup title="Detected with their own emoji list">
          {detected.map(([host, d]) => (
            <SiteRow key={host} host={host} badge={<OnOff on={false} note={shortDate(d.at)} />}>
              <LinkButton onClick={() => void forgetDetected(host)}>Forget</LinkButton>
            </SiteRow>
          ))}
        </SiteGroup>
      )}

      <SiteGroup title="Known to have their own">
        {BUILTIN_NATIVE.filter(({ hosts }) => showAll || hosts.some((h) => store.sites[h])).map(({ app, hosts }) => {
          const forced = hosts.find((h) => store.sites[h]);
          const on = forced ? store.sites[forced] === 'on' : false;
          return (
            <SiteRow key={app} host={hosts.join(', ')} app={app} badge={<OnOff on={on} />}>
              {forced ? (
                <LinkButton onClick={() => void setSiteChoice(forced, null)}>Reset</LinkButton>
              ) : (
                <LinkButton onClick={() => void setSiteChoice(hosts[0] ?? '', 'on')}>Turn on</LinkButton>
              )}
            </SiteRow>
          );
        })}
        <li className="px-3.5 py-2.5">
          {showAll ? (
            <LinkButton onClick={() => setShowAll(false)}>Show fewer</LinkButton>
          ) : (
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
              <span>Off on {listApps(BUILTIN_NATIVE.filter(({ hosts }) => !hosts.some((h) => store.sites[h])).map((b) => b.app))}.</span>
              <LinkButton onClick={() => setShowAll(true)}>Show all {BUILTIN_NATIVE.length} sites</LinkButton>
            </p>
          )}
        </li>
      </SiteGroup>
    </Section>
  );
}

/** "Slack, GitHub and Twitch" */
function listApps(apps: string[]): string {
  return apps.length < 2 ? (apps[0] ?? '') : `${apps.slice(0, -1).join(', ')} and ${apps[apps.length - 1]}`;
}

function LinkButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="rounded-sm text-[14px] font-medium text-blue hover:underline underline-offset-2">
      {children}
    </button>
  );
}

function SiteGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5">
      <h3 className="mb-1 text-[13px] font-semibold text-muted-foreground">{title}</h3>
      <ul className="rounded-lg border">{children}</ul>
    </div>
  );
}

function SiteRow({ host, app, badge, children }: { host: string; app?: string; badge: ReactNode; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[1fr_auto_64px] items-center gap-4 border-b px-3.5 py-2.5 last:border-b-0">
      <div className="min-w-0">
        {app && <p className="font-semibold">{app}</p>}
        <p className={app ? 'break-words text-[13px] text-muted-foreground' : 'break-all text-[14px]'}>{host}</p>
      </div>
      {badge}
      <div className="text-right">{children}</div>
    </li>
  );
}

function MostUsed({ store }: { store: StoreShape }) {
  const used = Object.entries(store.usage)
    .sort((a, b) => b[1].n - a[1].n || b[1].t - a[1].t)
    .slice(0, 40);
  return (
    <Section title="Frequently used" note="Your picks move up the grid, and a bare “:” opens with them.">
      {used.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">Nothing yet. Emoji you pick will collect here.</p>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <ul className="grid flex-1 grid-cols-[repeat(auto-fill,44px)] gap-1" aria-label="Frequently used emoji">
            {used.map(([emoji, u]) => (
              <li key={emoji} className="flex flex-col items-center rounded-md bg-muted py-1" title={`${u.n} ${u.n === 1 ? 'time' : 'times'}`}>
                <span className="font-emoji text-[22px] leading-tight">{emoji}</span>
                <span className="text-[11px] tabular-nums text-muted-foreground">{u.n}</span>
              </li>
            ))}
          </ul>
          <Button variant="outline" size="sm" onClick={() => void clearUsage()}>
            Clear history
          </Button>
        </div>
      )}
    </Section>
  );
}
