/* Offline shell only. Live feeds (NOAA GOES, etc.) are not cached. */
const CACHE = "agcompass-shell-v10";
const SHELL = [
  "./",
  "./index.html",
  "./setup.html",
  "./gila.html",
  "./css/styles.css",
  "./css/gila.css",
  "./js/app.js",
  "./js/data.js",
  "./js/year-chart.js",
  "./js/year-chart-data.js",
  "./js/az-map.js",
  "./js/plant.js",
  "./js/goes.js",
  "./js/plant-data.js",
  "./js/report.js",
  "./js/demo.js",
  "./js/gila.js",
  "./js/gila-data.js",
  "./vendor/leaflet/leaflet.js",
  "./vendor/leaflet/leaflet.css",
  "./data/gric-reservation.geojson",
  "./data/gric-districts.geojson",
  "./data/gric-river-locator.geojson",
  "./data/pmip-approximate.geojson",
  "./data/grf-enterprise-approximate.geojson",
  "./data/sample-lease-blocks.geojson",
  "./assets/ag_compass_logo_copper.png",
  "./assets/goes-az-sonora-fallback.jpg",
  "./assets/gila/gila-river-farms-logo.jpg",
  "./assets/gila/sacaton-alfalfa-fields.jpg",
  "./assets/gila/olberg-bridge-gila-river.jpg",
  "./assets/gila/santan-canal-bridge.jpg",
  "./manifest.webmanifest",
  "./favicon.ico",
  "./apple-touch-icon.png",
  "./assets/ag_compass_logo.png",
  "./assets/mailer-qr.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // don't cache GOES or fonts
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
  );
});
