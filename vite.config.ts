import { rmSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const SEARCH =
  'BananaSpeak, a Korean-language app for practising spoken English. Thirty-two short lessons each teach one pattern with a picture-like explanation, say-it-aloud drills and a roleplay chat where Claude replies and corrects each sentence, plus timed A-or-B arenas, two-second transformation drills, a countable-noun quiz, boss rounds and a notebook of corrections. Similar to Speak or Duolingo.';

/** claude.ai에 올릴 때는 스크립트와 스타일을 index.html 한 파일에 담습니다. */
const singleFile: Plugin = {
  name: 'single-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const html = bundle['index.html'];
    if (html?.type !== 'asset') return;
    let page = String(html.source).replace(/\s*<link rel="(?:icon|apple-touch-icon)"[^>]*>/g, '');
    page = page.replace(/<\/title>/, () => `</title>\n    <meta name="claude:search" content="${SEARCH}" />`);
    for (const [name, file] of Object.entries(bundle)) {
      if (file.type === 'chunk') {
        const code = file.code.replace(/<\/script/gi, '<\\/script');
        page = page.replace(new RegExp(`<script[^>]*${name}[^>]*></script>`), () => `<script type="module">${code}</script>`);
      } else if (name.endsWith('.css')) {
        page = page.replace(new RegExp(`<link[^>]*${name}[^>]*>`), () => `<style>${file.source}</style>`);
      } else if (/earWorker|\.wasm$/.test(name)) {
        // 앱에 든 음성 인식은 웹에서만 씁니다. Claude 안에서는 Claude 받아쓰기를 씁니다.
      } else continue;
      delete bundle[name];
    }
    html.source = page;
  },
};

/** 아이폰 앱은 아이폰의 음성 인식을 직접 쓰므로, 웹용 음성 인식 파일(약 60MB)을 넣지 않습니다. */
const withoutEar: Plugin = {
  name: 'without-ear',
  enforce: 'post',
  generateBundle(_, bundle) {
    for (const name of Object.keys(bundle)) if (/earWorker|\.wasm$/.test(name)) delete bundle[name];
  },
  closeBundle: () => rmSync('dist-app/ear', { recursive: true, force: true }),
};

const pwa = VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'voice/*.mp3'],
  // 말 강의는 용량이 커서, 한 번 들은 것만 저장해 두고 오프라인에서 다시 틉니다.
  // 앱에 든 음성 인식(wasm, ear/)도 받겠다고 할 때만 earWorker가 따로 저장합니다.
  workbox: {
    globPatterns: ['**/*.{js,css,html}'],
    runtimeCaching: [{ urlPattern: ({ url }) => url.pathname.includes('/talk/'), handler: 'CacheFirst', options: { cacheName: 'talk', expiration: { maxEntries: 40 } } }],
  },
  manifest: {
    name: '바나나스픽 BananaSpeak',
    short_name: 'BananaSpeak',
    description: '문법 용어 없이 감각으로 익히는 영어 스피킹',
    lang: 'ko',
    start_url: '.',
    scope: '.',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#f8fafc',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
});

export default defineConfig(({ mode }) =>
  mode === 'artifact'
    ? { base: './', publicDir: false, build: { outDir: 'dist-claude' }, plugins: [react(), singleFile] }
    : mode === 'app'
      ? { base: './', build: { outDir: 'dist-app' }, plugins: [react(), withoutEar] }
    : // 상대 경로라서 하위 폴더(GitHub Pages 등)에 올려도 동작합니다.
      { base: './', plugins: [react(), pwa] },
);
