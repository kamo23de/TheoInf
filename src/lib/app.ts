/**
 * Web-App (iPhone/iPad/Android): Erkennung des App-Modus, Offline-Paket und Übertragen des Lernstands.
 *
 * Offline-Paket: lädt alle Seiten einer Sprache plus CSS/JS/Schriften und den Suchindex in den Browser-Speicher
 * (Cache API, dieselben Speicher, die der Service Worker aus src/pwa/sw.js benutzt). Die Liste kommt aus
 * dist/offline.json, die src/pwa/integration.mjs beim Build schreibt.
 *
 * Lernstand: alles in localStorage, was mit „ti-“ beginnt (Lernkarten, Abgaben, Einstellungen), plus Hell/Dunkel.
 * Auf iPhone/iPad hat die App vom Home-Bildschirm einen eigenen Speicher, getrennt von Safari – deshalb kann man
 * den Lernstand als Text kopieren und in der App (oder auf einem anderen Gerät) wieder einfügen.
 */
const BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/?$/, '/');
const SEITEN = 'ti-seiten';
const DATEIEN = 'ti-dateien';
const STAND = 'ti-offline-v1';

export const istApp = () =>
  matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || (navigator as any).standalone === true;

export const istIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const kannOffline = () => typeof caches !== 'undefined' && 'serviceWorker' in navigator;

export interface OfflineListe { version: string; seiten: { de: string[]; en: string[] }; assets: string[]; suche: string[]; app: string[] }
export interface OfflineStand { version: string; sprachen: ('de' | 'en')[]; zeit: number; anzahl: number }

export function offlineStand(): OfflineStand | null {
  try { return JSON.parse(localStorage.getItem(STAND) || 'null'); } catch { return null; }
}

export async function offlineListe(): Promise<OfflineListe> {
  const a = await fetch(BASE + 'offline.json', { cache: 'no-store' });
  if (!a.ok) throw new Error('offline.json fehlt');
  return a.json();
}

/** Lädt alle Seiten der gewählten Sprachen und alle nötigen Dateien. fortschritt(fertig, gesamt) wird laufend aufgerufen. */
export async function offlineSpeichern(sprachen: ('de' | 'en')[], fortschritt: (fertig: number, gesamt: number) => void, abbruch?: AbortSignal) {
  const liste = await offlineListe();
  const seiten = sprachen.flatMap((s) => liste.seiten[s]);
  const dateien = [...liste.app, ...liste.assets, ...liste.suche];
  const auftraege: [string, string][] = [...dateien.map((u) => [DATEIEN, u] as [string, string]), ...seiten.map((u) => [SEITEN, u] as [string, string])];
  const speicher = { [SEITEN]: await caches.open(SEITEN), [DATEIEN]: await caches.open(DATEIEN) };
  let fertig = 0, fehler = 0;
  fortschritt(0, auftraege.length);
  const schlange = [...auftraege];
  async function arbeiter() {
    while (schlange.length) {
      if (abbruch?.aborted) return;
      const [name, pfad] = schlange.shift()!;
      const url = new URL(pfad, location.origin).href;
      try {
        // Unveränderliche Dateien (Name mit Hash) nicht erneut laden
        if (name === DATEIEN && pfad.includes('/_astro/') && (await speicher[name].match(url))) { /* schon da */ }
        else {
          const a = await fetch(url, { cache: 'no-cache' });
          if (!a.ok) throw new Error(String(a.status));
          await speicher[name].put(url, a.redirected ? new Response(await a.blob(), { headers: a.headers }) : a);
        }
      } catch { fehler++; }
      fortschritt(++fertig, auftraege.length);
    }
  }
  await Promise.all(Array.from({ length: 6 }, arbeiter));
  if (abbruch?.aborted) return { fehler, abgebrochen: true };
  // Alte CSS/JS-Dateien früherer Versionen aufräumen: alle Seiten verweisen jetzt auf die aktuellen
  const aktuell = new Set([...liste.assets].map((p) => new URL(p, location.origin).href));
  for (const r of await speicher[DATEIEN].keys()) if (r.url.includes('/_astro/') && !aktuell.has(r.url)) await speicher[DATEIEN].delete(r);
  const stand: OfflineStand = { version: liste.version, sprachen, zeit: Date.now(), anzahl: seiten.length };
  try { localStorage.setItem(STAND, JSON.stringify(stand)); } catch { /* ignorieren */ }
  return { fehler, abgebrochen: false };
}

/** Löscht alle gespeicherten Seiten und Dateien (nicht den Lernstand). */
export async function offlineLoeschen() {
  await caches.delete(SEITEN);
  await caches.delete(DATEIEN);
  try { localStorage.removeItem(STAND); } catch { /* ignorieren */ }
}

/** Ist das Offline-Paket älter als die Seite im Netz? Dann im Hintergrund neu laden (nur mit WLAN-ähnlicher Verbindung). */
export async function offlineAuffrischen() {
  const stand = offlineStand();
  if (!stand || !navigator.onLine || !kannOffline()) return;
  const verb = (navigator as any).connection;
  if (verb?.saveData) return;
  try {
    const liste = await offlineListe();
    if (liste.version === stand.version) return;
    await offlineSpeichern(stand.sprachen, () => {});
  } catch { /* nächstes Mal */ }
}

export async function speicherBelegt(): Promise<{ belegt: number; frei: number } | null> {
  try {
    const s = await navigator.storage?.estimate?.();
    return s ? { belegt: s.usage ?? 0, frei: s.quota ?? 0 } : null;
  } catch { return null; }
}

// Der KI-Zugang mit dem API-Key (src/lib/ki.ts) heißt absichtlich nicht „ti-…“ und bleibt damit draußen.
const LERNSTAND = (k: string) => (k.startsWith('ti-') && k !== STAND) || k === 'starlight-theme';

// Reisetagebuch der Lernreise: persönlich, deshalb ohne „ti-“ und nur auf ausdrücklichen Wunsch im Export
export const TAGEBUCH = 'reise-tagebuch-v1';

/** Lernstand als kurzer Text (Base64 von JSON), zum Kopieren in die App oder auf ein anderes Gerät. */
export function lernstandExport(mitTagebuch = false): { text: string; anzahl: number } {
  const daten: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (LERNSTAND(k) || (mitTagebuch && k === TAGEBUCH)) daten[k] = localStorage.getItem(k)!;
  }
  const json = JSON.stringify({ ti: 1, zeit: new Date().toISOString(), daten });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const text = 'TI1:' + btoa(bin);
  return { text, anzahl: Object.keys(daten).length };
}

/** Liest einen exportierten Lernstand ein. Vorhandene Einträge mit demselben Namen werden ersetzt. */
export function lernstandImport(text: string): number {
  const roh = text.trim().replace(/^TI1:/, '').replace(/\s+/g, '');
  const bytes = Uint8Array.from(atob(roh), (c) => c.charCodeAt(0));
  const obj = JSON.parse(new TextDecoder().decode(bytes));
  if (obj?.ti !== 1 || typeof obj.daten !== 'object') throw new Error('kein Lernstand');
  let n = 0;
  for (const [k, v] of Object.entries(obj.daten)) if ((LERNSTAND(k) || k === TAGEBUCH) && typeof v === 'string') { localStorage.setItem(k, v); n++; }
  return n;
}
