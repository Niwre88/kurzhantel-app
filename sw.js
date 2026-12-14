// Offline-Speicher der App. Mit Internet kommt immer die neueste Version, ohne Internet die gespeicherte.
const CACHE = "kurzhantel-v27";
const FILES = ["./", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./anim3d.js", "./figure.glb", "./body_base.jpg", "./body_normal.jpg", "./eye.jpg"];
const WAIT_MS = 3000; // bei schlechtem Netz nicht lange warten, wenn eine gespeicherte Version da ist

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (ev) => {
  const req = ev.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  /* nur die App selbst als Startseite speichern; andere Seiten (etwa die Rezeptseiten für Bring!) normal laden */
  const appPage = req.mode === "navigate" && /\/(index\.html)?$/.test(url.pathname);
  if (req.mode === "navigate" && !appPage) return;
  const key = appPage ? "./" : req;
  const net = fetch(req).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      ev.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)));
    }
    return res;
  });
  ev.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return net;
    const timeout = new Promise((resolve) => setTimeout(() => resolve(saved), WAIT_MS));
    return Promise.race([net.catch(() => saved), timeout]);
  })());
});
