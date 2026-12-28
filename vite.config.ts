import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Downlevel CSS Media Queries Level 4 range syntax (`(width >= 64rem)`, `(width <= 40rem)`)
 * produced by Tailwind CSS v4 to classic Level 3 `(min-width: ...)` / `(max-width: ...)`,
 * ensuring responsive Desktop breakpoints (`sm:`, `md:`, `lg:`, `xl:`) work properly on
 * older macOS Safari versions (< 16.4) as well as all modern browsers.
 */
function downlevelMediaRangeSyntax(css: string): string {
  return css
    .replace(/\(\s*width\s*>=\s*([^)]+?)\s*\)/g, '(min-width: $1)')
    .replace(/\(\s*width\s*<=\s*([^)]+?)\s*\)/g, '(max-width: $1)')
    .replace(/@media\s*\(\s*width\s*<(?!=)\s*([^)]+?)\s*\)/g, '@media not all and (min-width: $1)')
    .replace(/@media\s*\(\s*width\s*>(?!=)\s*([^)]+?)\s*\)/g, '@media not all and (max-width: $1)');
}

function safariMediaCompatPlugin(): Plugin {
  return {
    name: 'safari-media-compat',
    enforce: 'post',
    transform(code, id) {
      if (id.split('?')[0].endsWith('.css') && /\(\s*width\s*(?:>=|<=|>|<)/.test(code)) {
        return {
          code: downlevelMediaRangeSyntax(code),
          map: null,
        };
      }
      return null;
    },
    generateBundle(_options, bundle) {
      for (const asset of Object.values(bundle)) {
        if (asset.type === 'asset' && asset.fileName.endsWith('.css') && typeof asset.source === 'string') {
          asset.source = downlevelMediaRangeSyntax(asset.source);
        }
      }
    },
  };
}

function renameAdminHtmlPlugin(): Plugin {
  return {
    name: 'rename-admin-html',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const adminAsset = bundle['admin.html'];
      if (adminAsset && adminAsset.type === 'asset') {
        adminAsset.fileName = 'index.html';
      }
    },
  };
}

function copyAdminPwaAssetsPlugin(): Plugin {
  const files = [
    'pwa-192x192.png',
    'pwa-512x512.png',
    'pwa-maskable-512x512.png',
    'apple-touch-icon.png',
    'icon.svg',
    '_headers',
  ];
  return {
    name: 'copy-admin-pwa-assets',
    apply: 'build',
    closeBundle() {
      const srcDir = path.resolve(import.meta.dirname, 'admin-pwa');
      const outDir = path.resolve(import.meta.dirname, 'dist-admin');
      if (!fs.existsSync(outDir)) return;
      for (const file of files) {
        const src = path.join(srcDir, file);
        const dest = path.join(outDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, dest);
        }
      }
      const indexPath = path.join(outDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        let html = fs.readFileSync(indexPath, 'utf8');
        let seen = false;
        html = html.replace(/<link\s+rel=["']manifest["'][^>]*\/?>/gi, (match) => {
          if (seen) return '';
          seen = true;
          return match;
        });
        fs.writeFileSync(indexPath, html, 'utf8');
      }
    },
  };
}

export default defineConfig(() => {
  const target = process.env.BUILD_TARGET;
  const isAdminBuild = target === 'admin';
  const isPublicBuild = target === 'public';

  const input: Record<string, string> = isAdminBuild
    ? { index: path.resolve(import.meta.dirname, 'admin.html') }
    : isPublicBuild
    ? { index: path.resolve(import.meta.dirname, 'index.html') }
    : {
        index: path.resolve(import.meta.dirname, 'index.html'),
        admin: path.resolve(import.meta.dirname, 'admin.html'),
      };

  const outDir = isAdminBuild ? 'dist-admin' : isPublicBuild ? 'dist-public' : 'dist';

  return {
    base: isAdminBuild ? './' : '/',
    plugins: [
      react(),
      tailwindcss(),
      safariMediaCompatPlugin(),
      ...(isAdminBuild
        ? [
            renameAdminHtmlPlugin(),
            copyAdminPwaAssetsPlugin(),
            VitePWA({
              registerType: 'autoUpdate',
              injectRegister: false,
              filename: 'sw.js',
              manifestFilename: 'manifest.webmanifest',
              manifest: {
                id: './',
                name: 'PR - SAI Thailand Admin',
                short_name: 'SAI Admin',
                description:
                  'ระบบบริหารจัดการข้อมูลข่าวสารและคลังสื่อสำหรับผู้ดูแลระบบ PR - SAI Thailand',
                lang: 'th',
                start_url: './',
                scope: './',
                display: 'standalone',
                display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
                orientation: 'any',
                theme_color: '#09244F',
                background_color: '#09244F',
                categories: ['business', 'productivity'],
                icons: [
                  {
                    src: './pwa-192x192.png',
                    sizes: '192x192',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: './pwa-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: './pwa-maskable-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'maskable',
                  },
                ],
              },
              workbox: {
                navigateFallback: 'index.html',
                navigateFallbackDenylist: [/^\/api\//, /^\/__/],
                globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
                globIgnores: ['aistudio/**', 'uploads/**', 'images/**'],
                maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
                runtimeCaching: [
                  {
                    urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
                    handler: 'CacheFirst',
                    options: {
                      cacheName: 'google-fonts-cache',
                      expiration: {
                        maxEntries: 10,
                        maxAgeSeconds: 60 * 60 * 24 * 365,
                      },
                      cacheableResponse: {
                        statuses: [0, 200],
                      },
                    },
                  },
                  {
                    urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
                    handler: 'CacheFirst',
                    options: {
                      cacheName: 'gstatic-fonts-cache',
                      expiration: {
                        maxEntries: 10,
                        maxAgeSeconds: 60 * 60 * 24 * 365,
                      },
                      cacheableResponse: {
                        statuses: [0, 200],
                      },
                    },
                  },
                ],
              },
              devOptions: {
                enabled: false,
              },
            }),
          ]
        : []),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      outDir,
      emptyOutDir: true,
      cssTarget: ['safari15', 'chrome98'],
      sourcemap: false,
      rollupOptions: {
        input,
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
