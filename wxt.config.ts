import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

// One codebase, several browsers:
//   npm run build:chrome | build:edge | build:opera  -> Chromium MV3
//   npm run build:firefox                            -> Firefox MV3 (128+)
//   npm run build:safari                             -> needs Xcode's safari-web-extension-converter on macOS
export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: ({ browser }) => ({
    name: 'Emoji Autocomplete',
    short_name: 'Emoji :)',
    description: 'Type ":" in any text box for Slack-style emoji suggestions (:smile:, :+1:, :tada:). Stays out of the way on sites that already have their own.',
    permissions: ['storage', 'activeTab'],
    host_permissions: ['<all_urls>'],
    icons: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png', 128: 'icons/icon-128.png' },
    action: {
      default_title: 'Emoji Autocomplete',
      default_icon: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png' },
    },
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'emoji-autocomplete@akucharsk.local',
          strict_min_version: '128.0',
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
});
