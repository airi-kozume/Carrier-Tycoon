const prefix = "carrier-" + self.registration.scope + "-",
  cacheName = prefix + "BUILD_ID";
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(ASSET_LIST))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (e.request.method === "GET")
    e.respondWith(
      caches
        .open(cacheName)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
});
