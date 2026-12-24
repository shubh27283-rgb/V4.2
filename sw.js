/* ============================================================
   Chronicle & Quill — service worker (v4.1.0)
   Strategy
   • App shell: network-first, cache fallback when offline. A deploy can
     never serve a stale index.html / app.js pair over a fresh one.
   • Cross-origin requests (Google Fonts, Firebase, OAuth) are never
     intercepted — the browser handles them directly.
   • Install caches each asset independently, so one missing file can no
     longer abort the whole install.
   ============================================================ */
const VERSION = "4.1.2";
const CACHE = "cq-shell-" + VERSION;
const SHELL = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./css/styles-revamp.css",
  "./js/season.js",
  "./js/penguin.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon-1024.png",
  "./icons/maker-avatar.png",
  "./icons/og-preview.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-64.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: "reload" }));
        if (res && res.ok && res.type === "basic") await cache.put(url, res);
      } catch (err) {
        /* One unreachable asset must not block the service worker. */
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k.startsWith("cq-") && k !== CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

/* A page can ask a waiting worker to activate immediately after a deploy. */
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function isCacheable(res) {
  return !!res && res.ok && res.type === "basic" && res.status === 200;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (req.headers.has("range")) return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  const isNavigate = req.mode === "navigate";

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cacheKey = isNavigate ? "./index.html" : req;
    try {
      const res = await fetch(req);
      if (isCacheable(res)) {
        cache.put(cacheKey, res.clone()).catch(() => {});
      }
      // Navigations must not receive a redirected Response from respondWith().
      if (isNavigate && res.redirected) {
        return new Response(res.body, {
          status: res.status,
          statusText: res.statusText,
          headers: res.headers
        });
      }
      return res;
    } catch (err) {
      const hit =
        (await cache.match(req, { ignoreSearch: true })) ||
        (isNavigate ? await cache.match("./index.html") : null) ||
        (await cache.match("./"));
      if (hit) return hit;
      return new Response(
        '<!doctype html><meta charset="utf-8"><title>Offline — Chronicle & Quill</title>' +
        '<p style="font:16px/1.6 system-ui,sans-serif;padding:2rem">You are offline and this page ' +
        'has not been cached yet. Reconnect, then reload.</p>',
        { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }
  })());
});
