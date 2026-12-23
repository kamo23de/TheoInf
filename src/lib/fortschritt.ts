/**
 * Lernfortschritt der aktuellen Sitzung.
 *
 * Alles bleibt im Browser (sessionStorage): nichts wird übertragen, und der Stand
 * verschwindet, sobald der Browser-Tab geschlossen wird. Jede Sitzung beginnt bei 0.
 *
 * Zwei Werte (je 0–100 %):
 *  - Lernfortschritt: gelesene Seiten und Abschnitte plus die Bewertung der Übungen.
 *  - Vertieftes Lernen: bearbeitete Übungen, aufgeklappte Beweise, Interaktion mit
 *    interaktiven Elementen und Animationen, aufgeklappte Erklärungen und Videos.
 *
 * Was automatisch mitzählt (src/components/Fortschritt.astro, auf jeder Seite):
 *  - Seite mindestens 15 s angesehen / bis zum Ende gelesen (mit Mindestzeit je nach Länge),
 *  - Lernreise: aktive Zeit je Leseschritt (Leiste.astro); Planungsseiten unter /lernreise/ zählen nicht,
 *  - <details class="ti-beweis"> aufgeklappt (Komponente Beweis),
 *  - andere <details> im Inhalt aufgeklappt (Einfach erklärt, Video …),
 *  - jeder Klick und jede Eingabe in einem Element mit class="ti-card" oder "ti-algo".
 *
 * Was ein Baustein selbst melden muss: ein bewertetes Ergebnis, also immer dann,
 * wenn er eine Antwort prüft oder sich jemand selbst bewertet:
 *     import { meldeErgebnis } from '../lib/fortschritt';
 *     meldeErgebnis('abgabe', 'A3.5', 0.75);   // Quelle, eindeutige ID, Wert 0..1
 * Pro ID zählt der beste Wert der Sitzung. Kleinteilige Quellen (einzelne Karten, einzelne Fragen) stehen in GEWICHT.
 */

export type Stand = {
  start: number;
  /** Pfad → 1 = angesehen, 2 = bis zum Ende gelesen */
  seiten: Record<string, 1 | 2>;
  /** "quelle:id" → bester Wert 0..1 */
  ergebnisse: Record<string, number>;
  /** "pfad#n" aufgeklappte Beweise */
  beweise: Record<string, 1>;
  /** "pfad#n" aufgeklappte Erklärungen/Videos */
  aufgeklappt: Record<string, 1>;
  /** "pfad#n" interaktives Element → Zahl der Aktionen */
  elemente: Record<string, number>;
  /** Leseschritt der Lernreise → geschätzte Minuten, aktive Sekunden, Beweis? */
  schritte: Record<string, { min: number; sek: number; beweis?: boolean }>;
};

const KEY = 'ti-fortschritt-v1';
export const EREIGNIS = 'ti-fortschritt';

function leer(): Stand {
  return { start: Date.now(), seiten: {}, ergebnisse: {}, beweise: {}, aufgeklappt: {}, elemente: {}, schritte: {} };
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

/** Punkte → Prozent, nähert sich 100 % an. Zwei Stunden konzentriertes Lernen ergeben etwa ein Drittel. */
const kurve = (p: number) => Math.round(100 * (1 - Math.exp(-p / 60)));

/** Anteil einer ganzen Aufgabe, den ein Ergebnis dieser Quelle zählt (sonst 1). */
const GEWICHT: Record<string, number> = { lernkarten: 1 / 6, selbsttest: 1 / 3 };
const gewicht = (k: string) => GEWICHT[k.slice(0, k.indexOf(':'))] ?? 1;

/** Aktive Zeit für einen Leseschritt der Lernreise gutschreiben. */
export function meldeLesezeit(id: string, min: number, sek: number, beweis: boolean) {
  aendere((s) => { s.schritte[id] = { min, sek: (s.schritte[id]?.sek ?? 0) + sek, ...(beweis && { beweis }) }; });
}

/** Höchstens so viele Aktionen zählen pro Element (sonst lohnt Dauerklicken). */
const MAX_AKTIONEN = 10;

export function auswertung(s: Stand) {
  const seiten = Object.values(s.seiten);
  const geoeffnet = seiten.length;
  const durch = seiten.filter((x) => x === 2).length;
  const werte = Object.values(s.ergebnisse);
  const uebungen = werte.length;
  const summe = werte.reduce((a, b) => a + b, 0);
  const quote = uebungen ? summe / uebungen : 0;
  const punkte = Object.entries(s.ergebnisse).reduce((a, [k, w]) => a + gewicht(k) * w, 0);
  const bearbeitet = Object.keys(s.ergebnisse).reduce((a, k) => a + gewicht(k), 0);
  // Ein Leseschritt zählt voll, sobald die Hälfte der geschätzten Zeit gelesen wurde, vorher anteilig
  const schritte = Object.values(s.schritte).map((x) => ({ ...x, anteil: Math.min(1, x.sek / (x.min * 30)) }));
  const lesen = schritte.filter((x) => !x.beweis), nachvollzogen = schritte.filter((x) => x.beweis);
  const beweise = Object.keys(s.beweise).length + nachvollzogen.filter((x) => x.anteil === 1).length;
  const aufgeklappt = Object.keys(s.aufgeklappt).length;
  const elemente = Object.keys(s.elemente).length;
  const aktionen = Object.values(s.elemente).reduce((a, b) => a + Math.min(b, MAX_AKTIONEN), 0);

  // Lernfortschritt: Seite ansehen 0,5, ganz gelesen 3, Leseschritt der Lernreise 1 je 6 Minuten, Übung bis zu 3 je nach Ergebnis.
  const pLern = 0.5 * geoeffnet + 2.5 * durch + lesen.reduce((a, x) => a + (x.anteil * x.min) / 6, 0) + 3 * punkte;
  // Vertieftes Lernen: Übung bearbeiten 4, Beweis 3, neues Element 1, jede Aktion 0,2, Erklärung 1.
  const pTief = 4 * bearbeitet + 3 * (Object.keys(s.beweise).length + nachvollzogen.reduce((a, x) => a + x.anteil, 0)) + elemente + 0.2 * aktionen + aufgeklappt;

  return {
    lern: kurve(pLern),
    tief: kurve(pTief),
    geoeffnet, durch, abschnitte: lesen.filter((x) => x.anteil === 1).length, uebungen, quote, beweise, aufgeklappt, elemente, aktionen,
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
