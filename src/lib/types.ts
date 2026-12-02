/** 0 = the default yellow, 1-5 = light -> dark (Fitzpatrick 1-2 ... 6). */
export type SkinTone = 0 | 1 | 2 | 3 | 4 | 5;

export interface Settings {
  /** Master switch. */
  enabled: boolean;
  /** Letters to type after ":" before the list opens. 0 = right on the colon. */
  openAfter: 0 | 1 | 2;
  /** Enter picks the highlighted emoji (Tab always does). Off = Enter keeps sending the message. */
  enterSelects: boolean;
  /** Typing a whole :shortcode: with its closing colon swaps it for the emoji. */
  convertTyped: boolean;
  /** Emoji in the grid (8 per row). */
  maxResults: number;
  skinTone: SkinTone;
  /** Watch for a site's own emoji list and step aside on that site when one shows up. */
  autoDetect: boolean;
}

/** Your own choice for a site, which beats the built-in list and auto-detection. */
export type SiteChoice = 'on' | 'off';

export interface DetectedSite {
  /** When the site's own emoji list was first seen. */
  at: number;
}

export interface Usage {
  /** Times picked. */
  n: number;
  /** Last picked (ms). */
  t: number;
}

export interface StoreShape {
  settings: Settings;
  sites: Record<string, SiteChoice>;
  detected: Record<string, DetectedSite>;
  usage: Record<string, Usage>;
}

export type SiteReason = 'disabled' | 'choice' | 'builtin' | 'detected' | 'default';

export interface SiteStatus {
  on: boolean;
  reason: SiteReason;
  /** The host the deciding rule was written for (may be a parent domain). */
  host: string;
  /** Name of the app on the built-in list, e.g. "Slack". */
  app?: string;
  detectedAt?: number;
}

export type Message =
  | { type: 'status'; status: SiteStatus }
  | { type: 'openOptions'; hash?: string };
