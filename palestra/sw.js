// Service worker dell'app Palestra (scope /palestra/).
// - Precarica l'app al primo avvio: funziona offline da subito.
// - Una versione nuova resta "in attesa" finché l'app non chiede di attivarla
//   (pulsante "Aggiorna"), così non cambia sotto le mani durante una seduta.
// - Non tocca le richieste a Supabase: sincronizzazione e notifiche vanno sempre in rete.
const VERSION = "palestra-v8";
const RUNTIME = "palestra-runtime";
const SHELL = [
  "./", "./index.html", "./app.css?v=8", "./data.js?v=8", "./app.js?v=8", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png",
  "./fonts/barlow-condensed-latin-600-normal.woff2", "./fonts/barlow-condensed-latin-700-normal.woff2",
  "./fonts/source-sans-3-latin-400-normal.woff2", "./fonts/source-sans-3-latin-600-normal.woff2",
  "./fonts/source-sans-3-latin-700-normal.woff2",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))));
});
self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("palestra-") && k !== VERSION && k !== RUNTIME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith(".supabase.co")) return;              // sempre in rete
  if (url.origin === self.location.origin) {
    if (req.mode === "navigate") {                                // la pagina: dalla versione attiva
      e.respondWith(caches.match("./index.html", { cacheName: VERSION }).then(r => r || fetch(req)));
      return;
    }
    e.respondWith(caches.match(req, { cacheName: VERSION }).then(r => r || fetch(req)));
    return;
  }
  if (url.hostname === "cdn.jsdelivr.net") {                       // libreria di sincronizzazione
    e.respondWith(caches.open(RUNTIME).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});

// ----------------------------- notifiche push (Supabase, funzione "palestra") ---------------
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { corpo: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titolo || "Palestra", {
    body: d.corpo || "",
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    tag: d.tag || "palestra",
    data: { url: d.url || "./" },
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const dest = new URL(e.notification.data?.url || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(wins => {
    const w = wins.find(x => x.url.startsWith(self.registration.scope));
    if (w) return w.focus().then(() => (w.navigate ? w.navigate(dest).catch(() => null) : null));
    return self.clients.openWindow(dest);
  }));
});
