// Ndaygu : garde la page de lecture sur le téléphone pour qu'elle s'ouvre même sans Internet.
// Toujours la version en ligne d'abord ; la copie gardée sert seulement si le réseau ne répond pas.
const CACHE = "ndaygu-lecture-v1";
const FICHIERS = ["lire.html", "config.js", "manifest.webmanifest", "assets/ndaygu-plateau.css", "assets/ndaygu-anim.js",
  "assets/ndaygu-qualite.js", "assets/logo-ndaygu.png", "assets/favicon-32.png", "assets/icon-192.png",
  "assets/apple-touch-icon.png"];
const BASE = new URL("./", self.location).pathname;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FICHIERS.map((f) => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k.startsWith("ndaygu-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function gere(url) {
  if (url.origin === self.location.origin) {
    if (!url.pathname.startsWith(BASE)) return false;
    const chemin = url.pathname.slice(BASE.length);
    return FICHIERS.includes(chemin);
  }
  return url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!gere(url)) return;
  // Clé sans le « ?c=… » : une seule copie de la page pour tous les liens
  const cle = url.origin === self.location.origin ? url.origin + url.pathname : req.url;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const reseau = fetch(req).then((r) => {
      if (r && (r.ok || r.type === "opaque")) cache.put(cle, r.clone()).catch(() => {});
      return r;
    });
    // Connexion lente : après 5 secondes, on montre la copie gardée (la version en ligne se met à jour derrière).
    const delai = new Promise((res) => setTimeout(res, 5000));
    try {
      const r = await Promise.race([reseau, delai.then(() => cache.match(cle).then((c) => c || reseau))]);
      if (r) return r;
    } catch (err) { /* hors ligne */ }
    const garde = await cache.match(cle);
    if (garde) return garde;
    return reseau;
  })());
});
