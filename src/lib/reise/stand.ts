/**
 * Lernreise: Plan, Fortschritt und Tagebuch. Alles nur in localStorage, nichts wird übertragen.
 *
 * ti-lernreise-v1        Plan und Fortschritt; wandert mit dem Lernstand-Export (Präfix „ti-“) auf andere Geräte.
 * ti-lernreise-aktiv-v1  die gerade laufende Einheit, damit die Schrittleiste auf jeder Seite weiß, wie es weitergeht.
 * reise-tagebuch-v1      Reflexionen. Absichtlich OHNE „ti-“: persönlich, wird nur auf ausdrücklichen Wunsch exportiert (app.ts).
 */
import type { ReiseSchritt } from './aufloesen';
import { TAGEBUCH } from '../app';
import { heute, planeReise, plusTage, type Einheit, type Tage } from './planer';

export interface Stand {
  start: string; tage: Tage; einheiten: Einheit[];
  /** Schritt → Zeitpunkt */
  erledigt: Record<string, number>;
  /** Schritt → aktive Sekunden */
  zeit: Record<string, number>;
  /** Schritt → Ergebnis-ID → 0..1 */
  erg: Record<string, Record<string, number>>;
  /** Wochen, die auf den Kern gekürzt sind */
  kern?: number[];
  /** Tag der mündlichen Prüfung, für die Prüfungsphase */
  pruefung?: string;
}
export interface Eintrag {
  /** Einheit „e5“ oder Wochenrückblick „r3“ (dann nr 0) */
  e: string; w: number; nr: number; t: number;
  /** 1–5: könnte ich es erklären? */
  sicher?: number;
  frage?: string; antwort?: string; vorsatz?: string;
  /** hat der Vorsatz der vorigen Einheit geklappt? 0 nein · 1 teils · 2 ja */
  geklappt?: number;
  /** Wochenrückblick: wie es weitergeht */
  weiter?: 'so' | 'zeiten' | 'wiederholen';
}
export interface AktivSchritt extends ReiseSchritt { wdh?: boolean; /** Karten: höchstens so viele, schwache zuerst */ anzahl?: number }
/** e leer: einzelne Schritte außerhalb einer Einheit, `titel` nennt sie in der Schrittleiste */
export interface Aktiv { titel?: string; e: string; w: number; nr: number; url: string; schritte: AktivSchritt[] }

const KEY = 'ti-lernreise-v1', AKTIV = 'ti-lernreise-aktiv-v1';
const lies = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
/** false, wenn der Browser nicht speichern kann (privates Fenster, voll) */
const schreib = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export function lese(): Stand | null {
  const s = lies(KEY);
  return s && typeof s === 'object' && Array.isArray(s.einheiten) ? { start: s.start, tage: s.tage ?? {}, einheiten: s.einheiten, erledigt: s.erledigt ?? {}, zeit: s.zeit ?? {}, erg: s.erg ?? {}, kern: s.kern, pruefung: s.pruefung } : null;
}
export const schreibe = (s: Stand) => schreib(KEY, s);
export function aendere(f: (s: Stand) => void) { const s = lese(); if (!s) return; f(s); schreibe(s); }

export const leseAktiv = (): Aktiv | null => { const a = lies(AKTIV); return a && Array.isArray(a.schritte) ? a : null; };
export const schreibeAktiv = (a: Aktiv | null) => { if (a) schreib(AKTIV, a); else try { localStorage.removeItem(AKTIV); } catch { /* egal */ } };

export const leseTagebuch = (): Eintrag[] => { const t = lies(TAGEBUCH); return Array.isArray(t) ? t : []; };
export const schreibeTagebuch = (t: Eintrag[]) => schreib(TAGEBUCH, t);
export const loescheTagebuch = () => { try { localStorage.removeItem(TAGEBUCH); } catch { /* egal */ } };
export function loescheReise() { try { localStorage.removeItem(KEY); localStorage.removeItem(AKTIV); } catch { /* egal */ } }

/** Schritte je Woche für den Planer */
export const nachWochen = (l: ReiseSchritt[]) => [...new Set(l.map((x) => x.w))].map((w) => ({ w, s: l.filter((x) => x.w === w) }));

/** Plan anlegen oder ändern; Erledigtes bleibt erledigt. */
export function plane(l: ReiseSchritt[], start: string, tage: Tage, kern = lese()?.kern): Stand {
  const alt = lese();
  const s: Stand = alt ? { ...alt, start, tage, kern } : { start, tage, einheiten: [], erledigt: {}, zeit: {}, erg: {} };
  s.einheiten = planeReise(nachWochen(l.filter((x) => x.rang < 2 || !kern?.includes(x.w))), start, tage, heute(), alt?.einheiten ?? [], s.erledigt);
  return s;
}

/** Pläne aus der Pilotzeit kennen nur die Wochen 1 bis 3: neue Wochen hinten anhängen, Bestehendes nicht anfassen. */
export function ergaenze(l: ReiseSchritt[]): Stand | null {
  const s = lese();
  if (!s?.einheiten.length) return s;
  const bis = Math.max(...s.einheiten.map((e) => e.w));
  const neu = nachWochen(l).filter((x) => x.w > bis);
  if (!neu.length) return s;
  // am gleichen Wochentag wie bisher, frühestens nach der letzten Einheit
  let start = s.start;
  const letzter = s.einheiten.reduce((a, e) => (e.d > a ? e.d : a), '');
  while (start <= letzter) start = plusTage(start, 7);
  const alt = new Set(s.einheiten.map((e) => e.id));
  s.einheiten.push(...planeReise(neu, start, s.tage, heute(), s.einheiten, s.erledigt).filter((e) => !alt.has(e.id)));
  schreibe(s);
  return s;
}

/** Nummer der Einheit innerhalb ihrer Woche (ab 1) */
export const nummer = (s: Stand, e: Einheit) => s.einheiten.filter((x) => x.w === e.w).sort((a, b) => a.d.localeCompare(b.d)).indexOf(e) + 1;
export const naechste = (s: Stand) => [...s.einheiten].sort((a, b) => a.w - b.w || a.d.localeCompare(b.d)).find((e) => !e.fertig);

/** Fünf Karten aus früheren Einheiten zum Ankommen; abwechselnd aus dem jüngsten und einem älteren Stapel. */
export function wiederholung(s: Stand, e: Einheit, l: ReiseSchritt[]): AktivSchritt | null {
  const folge = [...s.einheiten].sort((a, b) => a.w - b.w || a.d.localeCompare(b.d));
  const i = folge.findIndex((x) => x.id === e.id);
  const eigene = new Set(e.s);
  const frueher = new Set(folge.slice(0, i).flatMap((x) => x.s));
  const k = l.filter((x) => x.art === 'karten' && !eigene.has(x.id) && (frueher.has(x.id) || s.erledigt[x.id]));
  if (!k.length) return null;
  const stapel = [...new Set(k.map((x) => x.deck!))];
  const deck = i % 2 && stapel.length > 1 ? stapel[stapel.length - 1 - (((i - 1) / 2) % (stapel.length - 1)) - 1] : stapel[stapel.length - 1];
  const wahl = k.filter((x) => x.deck === deck);
  const id = `wdh-${e.id}`;
  return { ...wahl[0], id, w: e.w, min: 5, titel: '', url: wahl[0].url.replace(/\?reise=.*/, `?reise=${id}`), karten: [...new Set(wahl.flatMap((x) => x.karten!))], wdh: true };
}
