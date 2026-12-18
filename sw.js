/* menya finder: minimal service worker (makes the app installable and keeps the shell available offline) */
var V = "menya-finder-v1";
var SHELL = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/favicon.svg"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(V).then(function (c) {
      return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;          /* never touch iTunes, ipwho.is, Firebase… */

  if (r.mode === "navigate") {                        /* pages: network first, cached app shell if offline */
    e.respondWith(
      fetch(r).then(function (res) {
        var cp = res.clone();
        caches.open(V).then(function (c) { c.put("/", cp); });
        return res;
      }).catch(function () { return caches.match("/"); })
    );
    return;
  }
  e.respondWith(                                      /* icons, manifest: cache first */
    caches.match(r).then(function (hit) {
      return hit || fetch(r).then(function (res) {
        var cp = res.clone();
        caches.open(V).then(function (c) { c.put(r, cp); });
        return res;
      });
    })
  );
});
