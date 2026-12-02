// Your own shortcodes. Each maps a name to an existing shortcode (or straight to an emoji)
// and overrides any built-in meaning of that name. They search, highlight and convert
// (":kanton:" -> 🐻) exactly like the built-in ones.
export const CUSTOM_ALIASES: Record<string, string> = {
  kanton: 'bear', // 🐻
};
