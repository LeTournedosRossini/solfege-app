// Service worker de l'application Solfège. Le numéro de version et la liste des fichiers sont ajoutés par tools/build-app.mjs.
//  - le code, la feuille de style, les polices et l'icône sont pré-chargés : l'application s'ouvre sans réseau ;
//  - les SoundFonts (hébergées sur GitHub) sont gardées dans un cache à part, conservé d'une version à l'autre : après le premier ▶, le son riche marche aussi hors-ligne.
const VERSION = '95a2a4b1';
const CACHE = `solfege-${VERSION}`;
const SONS = 'solfege-sons';
const PRECACHE = ["./","./index.html","./main.js?v=95a2a4b1","./app.css?v=95a2a4b1","./manifest.json","./icon.svg","./fonts/Inter-Variable-latin.woff2","./fonts/Fraunces-wght-normal.woff2","./fonts/Fraunces-wght-italic.woff2","./chunks/chant-WPCPOEK7.js","./chunks/chunk-BV3CVE6Z.js","./chunks/chunk-FQJHJAIO.js","./chunks/chunk-FUKKZXJD.js","./chunks/chunk-IGARKBRQ.js","./chunks/chunk-IZUYVIPG.js","./chunks/chunk-LGOCV7H4.js","./chunks/chunk-NW6M44EB.js","./chunks/chunk-OTSVKPX5.js","./chunks/chunk-S7SXRT7E.js","./chunks/chunk-SJCM2YVB.js","./chunks/chunk-VAF2JZIH.js","./chunks/chunk-WL5TCO2S.js","./chunks/chunk-XPMNKDFC.js","./chunks/chunk-Y7VIYMBP.js","./chunks/chunk-YJQ6NHC5.js","./chunks/controle-FE2JVQR6.js","./chunks/dictee-JY25B2VS.js","./chunks/donnees-5NTHQV5B.js","./chunks/editeur-phrase-IFAWLETA.js","./chunks/grid-dom-ABSQ5JWI.js","./chunks/jeux-EZONGH2X.js","./chunks/lecon-AMAXW55T.js","./chunks/oreille-AG4ZWQ45.js","./chunks/outils-3P7HPLY3.js","./chunks/player-CN5N6XBC.js","./chunks/progression-URUYCXZ4.js","./chunks/sound-ABYNXUDR.js"];

self.addEventListener('install', (event) => {
  // `cache: 'reload'` : chaque fichier est demandé au serveur, jamais lu dans le cache HTTP du navigateur (sinon une nouvelle version pourrait se retrouver avec d'anciens fichiers)
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRECACHE.map((u) => c.add(new Request(u, { cache: 'reload' }))))));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('solfege-') && k !== CACHE && k !== SONS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // SoundFonts : cache d'abord, puis réseau (et on garde la copie). Elles sont sur le même domaine que le site (autre dépôt GitHub Pages) : on les reconnaît à leur extension,
  // pas à leur origine ; hors-ligne et jamais téléchargées, la requête échoue franchement (le lecteur bascule alors sur le moteur léger) au lieu de recevoir la page d'accueil.
  if (/\.sf[23]$/i.test(url.pathname)) {
    event.respondWith(caches.open(SONS).then(async (c) => {
      const hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/api/')) return;   // mode portail : les réponses du serveur de l'école ne sont jamais mises en cache
  event.respondWith(caches.match(req, { ignoreSearch: false }).then((hit) => hit || caches.match(req, { ignoreSearch: true })).then((hit) => hit || fetch(req)).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
