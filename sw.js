/**
 * COSYlanguages hub service worker.
 *
 * - Pre-caches the hub shell so the home, courses and language pages open offline.
 * - Fonts are left to the media cache: pre-caching every script subset would make
 *   every install heavier than the CSS and JS it is meant to protect.
 * - Pre-caching is best-effort: one missing file can no longer abort the whole install
 *   (the previous cache.addAll() call did exactly that).
 * - Pages and scripts are network-first, so visitors always get fresh code.
 * - Images, fonts and audio are cache-first with a background refresh.
 * - Only same-origin GET requests are handled. Sibling sites (COSYmagazine, COSYpractice, ...)
 *   run their own service workers.
 */
const CACHE_NAME = 'cosy-hub-v14';

const SHELL = [
  './',
  './index.html',
  './placement-quiz.html',
  './login.html',
  './privacy.html',
  './404.html',
  './about/index.html',
  './about/method.html',
  './about/teachers.html',
  './about/clubs.html',
  './about/teens.html',
  './courses/index.html',
  './courses/general.html',
  './courses/spoken.html',
  './courses/exam-preparation.html',
  './courses/travelling.html',
  './courses/professional.html',
  './courses/relocation.html',
  './comparative/index.html',
  './print-studio/index.html',
  './print-studio/print-cards.html',
  './print-studio/print-zine.html',
  './print-studio/print-box.html',
  './print-studio/print-boardgame.html',
  './languages/en/index.html',
  './languages/fr/index.html',
  './languages/it/index.html',
  './languages/ru/index.html',
  './languages/el/index.html',
  './css/tokens.css',
  './css/base.css',
  './css/components.css',
  './css/layout.css',
  './css/home.css',
  './css/mobile.css',
  './css/shared-nav.css',
  './css/audience.css',
  './css/fonts.css',
  './css/lang-accents.css',
  './css/lang-pages.css',
  './css/home-modern.css',
  './css/modern.css',
  './css/cosy-icons.css',
  './css/daily-directory.css',
  './js/core/config.js',
  './js/core/engine.js',
  './js/core/login-redirect.js',
  './js/core/auth-sso.js',
  './js/core/i18n.js',
  './js/core/ui.js',
  './js/core/audience.js',
  './js/data/languages.js',
  './js/daily-strip.js',
  './js/daily-directory.js',
  './js/daily-language-picker.js',
  './js/exam-themes.js',
  './js/comparative-3d.js',
  './js/placement/adaptive-engine.js',
  './js/placement/scoring-model.js',
  './js/placement/bank-loader.js',
  './js/placement/prompts-multilingual.js',
  './js/placement/prompts-and-rubrics.js',
  './js/placement/writing-evaluator.js',
  './js/placement/audio-recorder.js',
  './js/placement/report.js',
  './js/placement/strings.js',
  './js/placement/ui.js',
  './css/placement.css',
  './css/daily-strip.css',
  './shared/js/cosy-theme.js',
  './images/logos/cosylanguages-192.png',
  './manifest.json'
];

async function openCache() {
  try {
    return self.caches ? await caches.open(CACHE_NAME) : null;
  } catch (err) {
    console.warn('[SW] Cache unavailable:', err);
    return null;
  }
}

/**
 * Cache the CSS and JS a shell page links to without naming product files here.
 * sw.js must not reach into product internals (products.test.js), and a page that
 * is deleted should only leave broken navigation, not a hard cache dependency.
 */
async function cachePageAssets(cache, pageUrl) {
  const pageResponse = await cache.match(pageUrl);
  if (!pageResponse) return;
  const html = await pageResponse.text();
  const page = new URL(pageUrl, self.registration.scope);
  const assets = new Set();
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const raw = match[1];
    if (!raw || /^(?:https?:|data:|mailto:|tel:|#)/i.test(raw)) continue;
    const url = new URL(raw.split(/[?#]/)[0], page);
    if (url.origin !== self.location.origin) continue;
    if (!/\.(?:css|js)$/i.test(url.pathname)) continue;
    assets.add(url.href);
  }
  await Promise.allSettled([...assets].map((url) => cache.add(url)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await openCache();
      if (cache) {
        const results = await Promise.allSettled(SHELL.map((url) => cache.add(url)));
        const failed = results.filter((r) => r.status === 'rejected').length;
        if (failed) console.warn('[SW] ' + failed + ' shell file(s) could not be pre-cached');
        await Promise.all(SHELL.filter((url) => url.endsWith('.html')).map((url) => cachePageAssets(cache, url).catch(() => {})));
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        if (self.caches) {
          const keys = await caches.keys();
          await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
        }
      } catch (err) {
        console.warn('[SW] Cleanup failed:', err);
      }
      await self.clients.claim();
    })()
  );
});

async function put(request, response) {
  const cache = await openCache();
  if (cache) await cache.put(request, response).catch(() => {});
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isCode =
    request.mode === 'navigate' ||
    /\.(html|js|css|json)$/.test(url.pathname);

  if (isCode) {
    // Network-first, fall back to cache when offline.
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) put(request, res.clone());
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          if (request.mode === 'navigate') return caches.match('./404.html');
          return Response.error();
        })
    );
    return;
  }

  // Cache-first with background refresh for media.
  event.respondWith(
    caches.match(request).then((cached) => {
      const refresh = fetch(request)
        .then((res) => {
          if (res.ok) put(request, res.clone());
          return res;
        })
        .catch(() => null);
      return cached || refresh;
    })
  );
});
