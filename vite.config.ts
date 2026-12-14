import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { transformSync } from 'esbuild';

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, 'prototype', 'app');
const V2_DIR = path.join(ROOT, 'prototype', 'v2-showcase');
const ASSETS_DIR = path.join(ROOT, 'prototype', 'assets');

const SKIP_LEGACY_JPG = new Set([
  'dunhuang_art.jpg',
  'iceland_art.jpg',
  'moganshan_art.jpg',
  'tokyo_art.jpg',
  'tokyo_chroma_sakura.jpg'
]);

const BOOT_CSS = [
  'prototype/app/vendor/leaflet.min.css',
  'prototype/v2-showcase/cards.css',
  'prototype/v2-showcase/planner.css',
  'prototype/app/app.css',
  'prototype/app/ui-art.css',
  'prototype/app/fonts.css',
  'prototype/app/mobile.css'
];

const BOOT_JS = [
  'prototype/app/vendor/leaflet.min.js',
  'prototype/app/db.js',
  'prototype/v2-showcase/ornaments.js',
  'prototype/v2-showcase/bleed.js',
  'prototype/app/art-synth.js',
  'prototype/app/region-adapter.js',
  'prototype/app/modal-manager.js',
  'prototype/app/storage.js',
  'prototype/app/engine.js',
  'prototype/app/modals.js',
  'prototype/app/lazy-loader.js',
  'prototype/app/ontrip.js',
  'prototype/app/profile-modals.js',
  'prototype/app/ui-art.js',
  'prototype/app/map-bg.js',
  'prototype/app/awaken-fx.js',
  'prototype/app/chroma-fx.js',
  'prototype/app/card-view.js',
  'prototype/app/cast-ceremony.js',
  'prototype/app/companion.js',
  // [BETA-ONLY] 打包原生 App 时移除此行即可 0 残留精简内测反馈入口
  'prototype/app/beta-feedback.js',
  'prototype/app/app.js'
];

const WORKSPACE_JS = [
  'prototype/app/itinerary.js',
  'prototype/app/route-map.js',
  'prototype/app/ai-planner.js',
  'prototype/app/guide-export.js',
  'prototype/app/workspace.js'
];

function rewritePaths(txt: string): string {
  return txt
    .replaceAll('../assets/', './assets/')
    .replaceAll('../v2-showcase/', './v2-showcase/');
}

function shortHash(buf: string | Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
}

function copyDirRecursive(srcDir: string, dstDir: string, skipRootSet?: Set<string>) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (skipRootSet && (ent.name.startsWith('map_region_') || ent.name.startsWith('ui_btn_') || skipRootSet.has(ent.name))) {
      continue;
    }
    const s = path.join(srcDir, ent.name);
    const d = path.join(dstDir, ent.name);
    if (ent.isDirectory()) copyDirRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

function zhutuBundlePlugin(): Plugin {
  let coreCssName = '';
  let coreJsName = '';
  let wsCssName = '';
  let wsJsName = '';
  let coreCssMin = '';
  let coreJsMin = '';
  let wsCssMin = '';
  let wsJsMin = '';

  function buildClassicBundles() {
    if (coreJsMin) return;
    const rawCoreCss = BOOT_CSS.map(f => fs.readFileSync(path.join(ROOT, f), 'utf-8')).join('\n');
    coreCssMin = transformSync(rawCoreCss, { loader: 'css', minify: true }).code;
    coreCssName = `bundle/core-${shortHash(coreCssMin)}.css`;

    const rawCoreJs = BOOT_JS.map(f => `/* ${f} */\n${rewritePaths(fs.readFileSync(path.join(ROOT, f), 'utf-8'))}`).join(';\n');
    coreJsMin = transformSync(rawCoreJs, { loader: 'js', minify: true, target: 'es2020' }).code;
    coreJsName = `bundle/core-${shortHash(coreJsMin)}.js`;

    const rawWsCss = fs.readFileSync(path.join(APP_DIR, 'workspace.css'), 'utf-8');
    wsCssMin = transformSync(rawWsCss, { loader: 'css', minify: true }).code;
    wsCssName = `bundle/workspace-${shortHash(wsCssMin)}.css`;

    const rawWsJs = WORKSPACE_JS.map(f => `/* ${f} */\n${rewritePaths(fs.readFileSync(path.join(ROOT, f), 'utf-8'))}`).join(';\n');
    wsJsMin = transformSync(rawWsJs, { loader: 'js', minify: true, target: 'es2020' }).code;
    wsJsName = `bundle/workspace-${shortHash(wsJsMin)}.js`;
  }

  return {
    name: 'zhutu-classic-esbuild-bundle',
    buildStart() {
      buildClassicBundles();
    },
    transformIndexHtml(viteHtml) {
      buildClassicBundles();
      // 提取 Vite 注入的现代 Preact+Signals+TS 模块脚本标签
      const modTagMatch = viteHtml.match(/<script type="module"[^>]*><\/script>/g) || [];
      let srcHtml = rewritePaths(fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf-8'));

      // 1. 将 7 个独立阻塞 CSS 合并为 1 个压缩带哈希核心 CSS
      srcHtml = srcHtml.replace(
        /\s*<link rel="stylesheet" href="\.\/vendor\/leaflet\.min\.css" \/>[\s\S]*?<link rel="stylesheet" href="\.\/mobile\.css" \/>/,
        `\n  <link rel="stylesheet" href="./${coreCssName}" />`
      );

      // 2. 将 21 个同步阻塞 JS 合并为 1 个压缩带哈希核心 JS + 注入懒加载分包映射表 + Preact 模块
      const chunkMapScript = `<script>window.__ZHUTU_CHUNKS__=${JSON.stringify({
        workspaceCss: `./${wsCssName}`,
        workspaceJs: `./${wsJsName}`
      })};</script>`;
      srcHtml = srcHtml.replace(
        /\s*<script src="\.\/vendor\/leaflet\.min\.js"><\/script>[\s\S]*?<script src="\.\/app\.js"><\/script>/,
        `\n  ${chunkMapScript}\n  <script src="./${coreJsName}"></script>\n  ${modTagMatch.join('\n  ')}`
      );

      // 3. 移除手工 sw.js 注册（改由 vite-plugin-pwa Workbox 自动接管注册）
      srcHtml = srcHtml.replace(
        /\s*<script>\s*if \('serviceWorker' in navigator[\s\S]*?<\/script>/,
        ''
      );
      return srcHtml;
    },
    writeBundle(options) {
      const outDir = options.dir ? path.resolve(options.dir) : path.join(ROOT, 'dist');
      fs.mkdirSync(path.join(outDir, 'bundle'), { recursive: true });
      fs.writeFileSync(path.join(outDir, coreCssName), coreCssMin, 'utf-8');
      fs.writeFileSync(path.join(outDir, coreJsName), coreJsMin, 'utf-8');
      fs.writeFileSync(path.join(outDir, wsCssName), wsCssMin, 'utf-8');
      fs.writeFileSync(path.join(outDir, wsJsName), wsJsMin, 'utf-8');

      // 复制其余按需加载小模块（压缩输出）
      const extraLazy = ['poster-studio.js', 'showcase-binder.js', 'custom-footprint.js', 'tutorial.js', 'route-map.js', 'ai-planner.js'];
      for (const fn of extraLazy) {
        const raw = rewritePaths(fs.readFileSync(path.join(APP_DIR, fn), 'utf-8'));
        const min = transformSync(raw, { loader: 'js', minify: true, target: 'es2020' }).code;
        fs.writeFileSync(path.join(outDir, fn), min, 'utf-8');
      }

      // 复制 manifest、icons、vendor（含 driver.js/driver.css）、assets（排除遗留 .jpg）
      fs.copyFileSync(path.join(APP_DIR, 'manifest.webmanifest'), path.join(outDir, 'manifest.webmanifest'));
      copyDirRecursive(path.join(APP_DIR, 'icons'), path.join(outDir, 'icons'));
      copyDirRecursive(path.join(APP_DIR, 'vendor'), path.join(outDir, 'vendor'));
      copyDirRecursive(ASSETS_DIR, path.join(outDir, 'assets'), SKIP_LEGACY_JPG);
      // 保留 v2-showcase 供兼容引用
      fs.mkdirSync(path.join(outDir, 'v2-showcase'), { recursive: true });
      for (const fn of ['cards.css', 'planner.css', 'ornaments.js', 'bleed.js']) {
        fs.writeFileSync(path.join(outDir, 'v2-showcase', fn), rewritePaths(fs.readFileSync(path.join(V2_DIR, fn), 'utf-8')), 'utf-8');
      }

      // 按城拆分 269KB place-pools.js 为 147 个 ~1.8KB JSON 分片
      const poolRaw = fs.readFileSync(path.join(APP_DIR, 'place-pools.js'), 'utf-8');
      const marker = 'window.ATLAS_PLACE_POOLS = ';
      const idx = poolRaw.indexOf(marker);
      if (idx >= 0) {
        const jsonTxt = poolRaw.slice(idx + marker.length).trim().replace(/;$/, '').trim();
        const poolMap = JSON.parse(jsonTxt) as Record<string, unknown[]>;
        const shardDir = path.join(outDir, 'packs', 'cities');
        fs.mkdirSync(shardDir, { recursive: true });
        for (const [cid, list] of Object.entries(poolMap)) {
          if (Array.isArray(list)) {
            fs.writeFileSync(path.join(shardDir, `${cid}.json`), JSON.stringify(list), 'utf-8');
          }
        }
      }

      // 写入 Cloudflare Pages 永久缓存头
      fs.writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf-8');
      fs.writeFileSync(
        path.join(outDir, '_headers'),
        [
          '/bundle/*',
          '  Cache-Control: public, max-age=31536000, immutable',
          '/assets/*',
          '  Cache-Control: public, max-age=2592000, immutable',
          '/vendor/*',
          '  Cache-Control: public, max-age=2592000, immutable',
          '/packs/cities/*',
          '  Cache-Control: public, max-age=604800',
          '/sw.js',
          '  Cache-Control: no-cache'
        ].join('\n') + '\n',
        'utf-8'
      );
    }
  };
}

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    target: 'es2020',
    assetsDir: 'bundle',
    sourcemap: false
  },
  plugins: [
    zhutuBundlePlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'inline',
      filename: 'sw.js',
      manifest: false,
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        globPatterns: ['index.html', 'bundle/*.{js,css}', 'manifest.webmanifest'],
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/') || url.hostname.includes('nominatim.openstreetmap.org') || url.hostname.includes('open-meteo.com'),
            handler: 'NetworkOnly'
          },
          {
            urlPattern: ({ url, request }) =>
              (url.hostname.includes('arcgisonline.com') && url.pathname.includes('/tile/')) ||
              url.hostname.includes('autonavi.com') ||
              request.destination === 'image' ||
              /\.(?:webp|png|jpe?g|woff2?)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'zhutu-media-v1',
              expiration: { maxEntries: 1200, maxAgeSeconds: 60 * 60 * 24 * 60 },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/packs/cities/') || /\.(?:js|css)$/i.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'zhutu-chunks-v1',
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 }
            }
          }
        ]
      }
    })
  ]
});
