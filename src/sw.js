// Cache the public editor shell only. Never cache API requests, private assets or login redirects.
const cacheName = "img-maker-shell-v2";
const shell = [
  "/",
  "/index.html",
  "/style.css",
  "/icons.js",
  "/core.js",
  "/app.js",
  "/library.js",
  "/projects.js",
  "/issue-panel.js",
  "/cloud.js",
  "/dialogs.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(shell))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    url.origin !== location.origin ||
    (!shell.includes(url.pathname) && !url.pathname.startsWith("/fonts/"))
  )
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(e.request);
        if (response.ok && response.type === "basic") await cache.put(e.request, response.clone());
        return response;
      } catch {
        return (await cache.match(e.request)) || Response.error();
      }
    })(),
  );
});
