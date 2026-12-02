// Which sites get suggestions.
//
// Order of precedence, first match wins:
//   1. the master switch is off                  -> off everywhere
//   2. your own choice for the site (on / off)   -> that
//   3. the built-in list of apps that already have ":" emoji suggestions -> off
//   4. auto-detected: the site showed its own emoji list while you typed -> off
//   5. otherwise                                 -> on
import type { DetectedSite, Settings, SiteChoice, SiteStatus } from './types';

/** Apps known to have their own ":" emoji suggestions. Matching covers subdomains. */
export const BUILTIN_NATIVE: { app: string; hosts: string[] }[] = [
  { app: 'Slack', hosts: ['slack.com'] },
  { app: 'Discord', hosts: ['discord.com'] },
  { app: 'GitHub', hosts: ['github.com'] },
  { app: 'GitLab', hosts: ['gitlab.com'] },
  { app: 'Microsoft Teams', hosts: ['teams.microsoft.com', 'teams.live.com', 'teams.cloud.microsoft'] },
  { app: 'Google Chat', hosts: ['chat.google.com'] },
  { app: 'Google Docs', hosts: ['docs.google.com'] },
  { app: 'WhatsApp', hosts: ['web.whatsapp.com'] },
  { app: 'Telegram', hosts: ['web.telegram.org'] },
  { app: 'Notion', hosts: ['notion.so', 'notion.site'] },
  { app: 'Linear', hosts: ['linear.app'] },
  { app: 'Jira / Confluence', hosts: ['atlassian.net'] },
  { app: 'Trello', hosts: ['trello.com'] },
  { app: 'ClickUp', hosts: ['clickup.com'] },
  { app: 'Element', hosts: ['element.io'] },
  { app: 'Zulip', hosts: ['zulipchat.com', 'zulip.com'] },
  { app: 'Twitch', hosts: ['twitch.tv'] },
];

/** Lowercase, no leading "www.", no trailing dot. */
export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
}

/** host itself, then each parent domain: a.b.example.com -> [a.b.example.com, b.example.com, example.com]. */
export function hostChain(host: string): string[] {
  const parts = normalizeHost(host).split('.');
  const out: string[] = [];
  for (let i = 0; i < parts.length - 1; i++) out.push(parts.slice(i).join('.'));
  return out.length ? out : [normalizeHost(host)];
}

export function builtinFor(host: string): { app: string; host: string } | null {
  for (const h of hostChain(host)) {
    for (const entry of BUILTIN_NATIVE) if (entry.hosts.includes(h)) return { app: entry.app, host: h };
  }
  return null;
}

function lookup<T>(map: Record<string, T>, host: string): { host: string; value: T } | null {
  for (const h of hostChain(host)) if (map[h] !== undefined) return { host: h, value: map[h] };
  return null;
}

/**
 * Decide for a page. `hosts` lists the frame's own host first and then the tab's top-level host
 * (they differ inside iframes); a rule for either one applies.
 */
export function siteStatus(
  hosts: string[],
  settings: Settings,
  sites: Record<string, SiteChoice>,
  detected: Record<string, DetectedSite>,
): SiteStatus {
  const list = [...new Set(hosts.filter(Boolean).map(normalizeHost))];
  const first = list[0] ?? '';
  if (!settings.enabled) return { on: false, reason: 'disabled', host: first };
  // Your choice for the tab you are looking at (the last host) wins over one for an embedded frame.
  for (const h of [...list].reverse()) {
    const c = lookup(sites, h);
    if (c) return { on: c.value === 'on', reason: 'choice', host: c.host };
  }
  for (const h of list) {
    const b = builtinFor(h);
    if (b) return { on: false, reason: 'builtin', host: b.host, app: b.app };
  }
  if (settings.autoDetect) {
    for (const h of list) {
      const d = lookup(detected, h);
      if (d) return { on: false, reason: 'detected', host: d.host, detectedAt: d.value.at };
    }
  }
  return { on: true, reason: 'default', host: first };
}
