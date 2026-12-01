/* Gyaan Labs service worker: offline app shell, cache-first for static assets and notes media,
   network-first for pages so content stays fresh. Never caches auth or admin. */
const VERSION = "gyaan-v2";
const NOTES = ["/notes", "/notes/gs", "/notes/epw", "/notes/science"];
const SHELL = ["/", "/syllabus", "/practice", "/mock", "/affairs", "/saved", "/offline", ...NOTES, "/manifest.webmanifest", "/icons/icon-192.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/^\/(admin|account|auth|login|api)/.test(url.pathname)) return;
  /* Videos are streamed with range requests, which the cache cannot answer, so they always go to the network */
  if (url.pathname.endsWith(".mp4")) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/media/") || url.pathname.startsWith("/_next/image")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; })));
    return;
  }
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/offline"))),
    );
  }
});
