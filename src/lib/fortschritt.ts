/**
 * Lernfortschritt der aktuellen Sitzung.
 *
 * Alles bleibt im Browser (sessionStorage): nichts wird übertragen, und der Stand
 * verschwindet, sobald der Browser-Tab geschlossen wird. Jede Sitzung beginnt bei 0.
 *
 * Zwei Werte (je 0–100 %):
 *  - Lernfortschritt: geöffnete und durchgescrollte Seiten plus die Bewertung der Übungen.
 *  - Vertieftes Lernen: bearbeitete Übungen, aufgeklappte Beweise, Interaktion mit
 *    interaktiven Elementen und Animationen, aufgeklappte Erklärungen und Videos.
 *
 * Was automatisch mitzählt (src/components/Fortschritt.astro, auf jeder Seite):
 *  - Seite geöffnet / bis zum Ende gescrollt,
 *  - <details class="ti-beweis"> aufgeklappt (Komponente Beweis),
 *  - andere <details> im Inhalt aufgeklappt (Einfach erklärt, Video …),
 *  - jeder Klick und jede Eingabe in einem Element mit class="ti-card" oder "ti-algo".
 *
 * Was ein Baustein selbst melden muss: ein bewertetes Ergebnis, also immer dann,
 * wenn er eine Antwort prüft oder sich jemand selbst bewertet:
 *     import { meldeErgebnis } from '../lib/fortschritt';
 *     meldeErgebnis('abgabe', 'A3.5', 0.75);   // Quelle, eindeutige ID, Wert 0..1
 * Pro ID zählt der beste Wert der Sitzung.
 */

export type Stand = {
  start: number;
  /** Pfad → 1 = geöffnet, 2 = durchgescrollt */
  seiten: Record<string, 1 | 2>;
  /** "quelle:id" → bester Wert 0..1 */
  ergebnisse: Record<string, number>;
  /** "pfad#n" aufgeklappte Beweise */
  beweise: Record<string, 1>;
  /** "pfad#n" aufgeklappte Erklärungen/Videos */
  aufgeklappt: Record<string, 1>;
  /** "pfad#n" interaktives Element → Zahl der Aktionen */
  elemente: Record<string, number>;
};

const KEY = 'ti-fortschritt-v1';
export const EREIGNIS = 'ti-fortschritt';

function leer(): Stand {
  return { start: Date.now(), seiten: {}, ergebnisse: {}, beweise: {}, aufgeklappt: {}, elemente: {} };
}

export function lese(): Stand {
  if (notfall) return notfall;
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (s && typeof s === 'object' && s.seiten) return { ...leer(), ...s };
  } catch { /* privates Fenster o. Ä. */ }
  return leer();
}

// Ohne sessionStorage (z. B. gesperrt) zählt wenigstens die aktuelle Seite.
let notfall: Stand | null = null;

function schreibe(s: Stand) {
  try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { notfall = s; }
  window.dispatchEvent(new CustomEvent(EREIGNIS));
}

/** Stand ändern; die Funktion gibt false zurück, wenn sich nichts geändert hat. */
export function aendere(f: (s: Stand) => boolean | void) {
  const s = notfall ?? lese(); // immer frisch lesen: andere Seiten desselben Tabs schreiben auch
  if (f(s) === false) return;
  schreibe(s);
}

export function zuruecksetzen() {
  schreibe(leer());
}

/** Ergebnis einer Übung, Selbstbewertung oder Prüfung melden (wert zwischen 0 und 1). */
export function meldeErgebnis(quelle: string, id: string, wert: number) {
  if (!Number.isFinite(wert)) return;
  const w = Math.min(1, Math.max(0, wert));
  const k = `${quelle}:${id}`;
  // Jedes Ergebnis, auch ein schlechteres: die Lernreise hält fest, wie es heute lief
  window.dispatchEvent(new CustomEvent('ti-ergebnis', { detail: { quelle, id, wert: w } }));
  aendere((s) => {
    if (s.ergebnisse[k] !== undefined && s.ergebnisse[k] >= w) return false;
    s.ergebnisse[k] = w;
  });
}

/** Punkte → Prozent. Wächst anfangs schnell und nähert sich 100 % an. */
const kurve = (p: number, k: number) => Math.round(100 * (1 - Math.exp(-p / k)));

/** Höchstens so viele Aktionen zählen pro Element (sonst lohnt Dauerklicken). */
const MAX_AKTIONEN = 15;

export function auswertung(s: Stand) {
  const seiten = Object.values(s.seiten);
  const geoeffnet = seiten.length;
  const durch = seiten.filter((x) => x === 2).length;
  const werte = Object.values(s.ergebnisse);
  const uebungen = werte.length;
  const summe = werte.reduce((a, b) => a + b, 0);
  const quote = uebungen ? summe / uebungen : 0;
  const beweise = Object.keys(s.beweise).length;
  const aufgeklappt = Object.keys(s.aufgeklappt).length;
  const elemente = Object.keys(s.elemente).length;
  const aktionen = Object.values(s.elemente).reduce((a, b) => a + Math.min(b, MAX_AKTIONEN), 0);

  // Lernfortschritt: Seite öffnen 1, ganz lesen +2, Übung bis zu 3 Punkte je nach Ergebnis.
  const pLern = geoeffnet + 2 * durch + 3 * summe;
  // Vertieftes Lernen: Übung bearbeiten 4, Beweis 3, neues Element 2, jede Aktion 0,25, Erklärung 1.
  const pTief = 4 * uebungen + 3 * beweise + 2 * elemente + 0.25 * aktionen + aufgeklappt;

  return {
    lern: kurve(pLern, 40),
    tief: kurve(pTief, 40),
    geoeffnet, durch, uebungen, quote, beweise, aufgeklappt, elemente, aktionen,
    minuten: Math.max(0, Math.round((Date.now() - s.start) / 60000)),
  };
}

export function stufe(p: number, sprache: 'de' | 'en' = 'de') {
  const t = sprache === 'en'
    ? ['nothing yet', 'getting started', 'well under way', 'very active', 'excellent']
    : ['noch nichts', 'Einstieg', 'gut dabei', 'sehr aktiv', 'hervorragend'];
  if (p === 0) return t[0];
  if (p < 25) return t[1];
  if (p < 50) return t[2];
  if (p < 75) return t[3];
  return t[4];
}
