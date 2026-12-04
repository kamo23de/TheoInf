/* Service Worker der Lernseite (Vorlage: src/pwa/sw.js, wird beim Build nach dist/sw.js geschrieben).
 * Seiten: zuerst aus dem Netz, ohne Netz aus dem Speicher. CSS/JS/Schriften (Namen mit Hash): zuerst aus dem Speicher.
 * Lernstand (localStorage) berührt der Service Worker nicht. */
const VERSION = '__VERSION__';
const BASE = '__BASE__';
const VORAB = '__VORAB__';
const SEITEN = 'ti-seiten';
const DATEIEN = 'ti-dateien';

const istSeite = (u) => u.pathname.endsWith('/') || u.pathname.endsWith('.html');
const schluessel = (u) => u.origin + u.pathname;

// Safari liefert keine Antworten aus, die durch eine Umleitung entstanden sind: Kopie ohne Umleitungs-Kennzeichen
async function sauber(antwort) {
  if (!antwort.redirected) return antwort;
  const body = await antwort.blob();
  return new Response(body, { status: antwort.status, statusText: antwort.statusText, headers: antwort.headers });
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const seiten = await caches.open(SEITEN), dateien = await caches.open(DATEIEN);
    await Promise.all(VORAB.map(async (pfad) => {
      try {
        const u = new URL(pfad, location.origin);
        const a = await fetch(u, { cache: 'no-cache' });
        if (a.ok) await (istSeite(u) ? seiten : dateien).put(schluessel(u), await sauber(a));
      } catch { /* einzelne Datei fehlt: nicht schlimm */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const n of await caches.keys()) if (n !== SEITEN && n !== DATEIEN) await caches.delete(n);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'version') e.source?.postMessage({ typ: 'version', version: VERSION });
});

function offlineSeite(u) {
  const en = u.pathname.startsWith(BASE + 'en/');
  const t = en
    ? ['You are offline', 'This page has not been saved on this device yet. Pages you have opened before, and all pages after “Save for offline use”, work without internet.', 'To the start page']
    : ['Du bist offline', 'Diese Seite ist auf diesem Gerät noch nicht gespeichert. Seiten, die du schon einmal geöffnet hast, und nach „Offline speichern“ alle Seiten, funktionieren ohne Internet.', 'Zur Startseite'];
  const html = `<!doctype html><html lang="${en ? 'en' : 'de'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t[0]}</title>
<style>body{font:17px/1.5 -apple-system,system-ui,sans-serif;margin:0;min-height:100vh;display:grid;place-items:center;background:#17181c;color:#eee;padding:1.5rem;box-sizing:border-box}main{max-width:26rem;text-align:center}img{width:96px;height:96px;border-radius:22px}a{color:#a5b4fc}</style>
<main><img src="${BASE}icons/icon-192.png" alt=""><h1>${t[0]}</h1><p>${t[1]}</p><p><a href="${BASE}${en ? 'en/' : ''}">${t[2]}</a></p></main></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function netzZuerst(req, u, e) {
  const speicher = await caches.open(SEITEN);
  const k = schluessel(u);
  const gespeichert = (await speicher.match(k)) || (await caches.match(k, { ignoreSearch: true }));
  const netz = fetch(req).then(async (a) => {
    if (!a.ok) return a;
    const s = await sauber(a);
    await speicher.put(k, s.clone());
    return s;
  });
  try {
    if (!gespeichert) return await netz;
    // Bei sehr langsamem Netz nach 4 s die gespeicherte Fassung zeigen; die neue landet trotzdem im Speicher
    const a = await Promise.race([netz, new Promise((r) => setTimeout(() => r(null), 4000))]);
    if (a) return a;
    e.waitUntil(netz.catch(() => {}));
    return gespeichert;
  } catch {
    return gespeichert || offlineSeite(u);
  }
}

async function speicherZuerst(req, u) {
  const da = await caches.match(schluessel(u));
  if (da) return da;
  const a = await fetch(req);
  if (a.ok) (await caches.open(DATEIEN)).put(schluessel(u), (await sauber(a)).clone());
  return a;
}

async function speicherUndAuffrischen(req, u, e) {
  const da = await caches.match(schluessel(u));
  const neu = fetch(req).then(async (a) => {
    if (a.ok) await (await caches.open(DATEIEN)).put(schluessel(u), (await sauber(a)).clone());
    return a;
  });
  if (da) { e.waitUntil(neu.catch(() => {})); return da; }
  return neu;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;
  if (u.pathname === BASE + 'offline.json' || u.pathname === BASE + 'sw.js') return; // immer frisch aus dem Netz
  if (req.mode === 'navigate' || istSeite(u)) e.respondWith(netzZuerst(req, u, e));
  else if (u.pathname.startsWith(BASE + '_astro/')) e.respondWith(speicherZuerst(req, u));
  else e.respondWith(speicherUndAuffrischen(req, u, e));
});
