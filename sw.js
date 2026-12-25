// Offline cache so NeuroVoice works without internet once opened (GitHub Pages / any https host).
const CACHE = "neurovoice-v13";
const FILES = ["./", "./index.html", "./vocab.js", "./lm.js", "./board.js", "./app.js", "./manifest.json", "./icon.svg", "./privacy.html", "./atkinson-400.woff2", "./atkinson-700.woff2"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))));
self.addEventListener("fetch", (e) => e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))));
