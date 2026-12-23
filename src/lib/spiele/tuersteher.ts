// Türsteher (Kapitel 4): Schichten, Gästeliste, Weg eines Wortes durch den Automaten, zufällige DEAs für den Endlosmodus.
import { parse, maschine, akzeptiert, startKonf, schritt, aktiveZustaende, minimiere, svg, type Maschine } from '../automat';
import { automat, minimalerDea, alleWoerter, reText, ALPHABET } from './detektiv';

/** dea: Bild des minimalen DEA zum Ausdruck, regex: nur der Ausdruck, nea: eigenes Bild (Kurzschreibweise von automat.ts), beide: zwei Automaten müssen zustimmen */
export interface Schicht { art: 'dea' | 'regex' | 'nea' | 'beide'; de: string; en: string; hinweisDe: string; hinweisEn: string; re?: string[]; z?: string; k?: string; umgekehrt?: boolean; sek: number; proZeichen: number; maxLen: number }

export const GAESTE = 12;
export const SCHICHTEN: Schicht[] = [
  { art: 'dea', de: 'Probeschicht', en: 'Trial shift', re: ['b*ab*a(a+b)*'], sek: 8, proZeichen: 1.2, maxLen: 5,
    hinweisDe: 'Der Automat liest das Wort Zeichen für Zeichen. Endet er in einem doppelt umrandeten Zustand, darf der Gast hinein.', hinweisEn: 'The automaton reads the word symbol by symbol. If it ends in a state with a double circle, the guest may enter.' },
  { art: 'dea', de: 'Im Kreis gezählt', en: 'Counting in circles', re: ['a*ba*b(a*ba*ba*b)*a*'], sek: 7, proZeichen: 1.2, maxLen: 6,
    hinweisDe: 'Ein Kreis aus Zuständen zählt mit. Welches Zeichen zählt, und welches ist egal?', hinweisEn: 'A circle of states keeps count. Which symbol counts, and which does not matter?' },
  { art: 'dea', de: 'Einmal falsch, immer draußen', en: 'One slip and you are out', re: ['a*b*a*'], sek: 6, proZeichen: 1, maxLen: 7,
    hinweisDe: 'Aus einem der Zustände führt kein Weg mehr heraus. Wer dort landet, bleibt draußen.', hinweisEn: 'There is a state with no way out. Whoever ends up there stays outside.' },
  { art: 'dea', de: 'Das Passwort', en: 'The password', re: ['(a+b)*aba(a+b)*'], sek: 5.5, proZeichen: .9, maxLen: 8,
    hinweisDe: 'Wofür stehen die Zustände? Wer das erkennt, muss nicht mehr mit dem Finger folgen.', hinweisEn: 'What do the states stand for? Once you see that, you need not trace the path any more.' },
  { art: 'regex', de: 'Nur ein Ausdruck', en: 'Just an expression', re: ['(aab+b)*'], sek: 8, proZeichen: 1.1, maxLen: 7,
    hinweisDe: 'Heute hängt an der Tür kein Automat, sondern ein regulärer Ausdruck. Zerlege das Wort in passende Bausteine.', hinweisEn: 'Today there is no automaton at the door but a regular expression. Split the word into matching blocks.' },
  { art: 'nea', de: 'Viele Wege', en: 'Many paths', z: 'q0@60,80 s; q1@170,80; q2@280,80; q3@390,80 e', k: 'q0 >a,b> q0 | loop=oben; q0 >b> q1; q1 >a,b> q2; q2 >a> q3; q3 >b> q3 | loop=oben', sek: 8, proZeichen: 1.3, maxLen: 7,
    hinweisDe: 'Dieser Automat ist nichtdeterministisch. Der Gast darf hinein, wenn mindestens ein Weg mit seinem Wort in einem Endzustand endet.', hinweisEn: 'This automaton is nondeterministic. The guest may enter if at least one path for the word ends in a final state.' },
  { art: 'nea', de: 'Freie Durchgänge', en: 'Free passages', z: 'q0@60,140 s; q1@190,60 e; q2@190,220 e; q3@320,60; q4@320,180; q5@320,265', k: 'q0 >eps> q1; q0 >eps> q2; q1 >a> q3; q3 >a,b> q1; q2 >b> q4; q4 >b> q5; q5 >b> q2', sek: 8, proZeichen: 1.3, maxLen: 7,
    hinweisDe: 'ε-Kanten kosten kein Zeichen. Der Automat entscheidet sich also, bevor er das erste Zeichen liest.', hinweisEn: 'ε-edges do not consume a symbol. So the automaton decides before it reads the first symbol.' },
  { art: 'nea', de: 'Verkehrte Welt', en: 'Upside down', umgekehrt: true, z: 'q0@60,80 s; q1@190,80; q2@320,80 e', k: 'q0 >a,b> q0 | loop=oben; q0 >a> q1; q1 >a> q2; q1 >b> q1 | loop=oben', sek: 8, proZeichen: 1.3, maxLen: 6,
    hinweisDe: 'Heute gilt das Komplement: Hinein darf, wen der Automat nicht akzeptiert. Vorsicht, ein einzelner gescheiterter Weg beweist noch nichts.', hinweisEn: 'Tonight the complement counts: let in everyone the automaton does not accept. Careful, a single failed path proves nothing.' },
  { art: 'beide', de: 'Doppelte Kontrolle', en: 'Double check', re: ['a*(ba*ba*)*', '(a+b)*aa(a+b)*'], sek: 9, proZeichen: 1.6, maxLen: 7,
    hinweisDe: 'Zwei Automaten stehen an der Tür, und beide müssen zustimmen. Das ist der Durchschnitt zweier Sprachen.', hinweisEn: 'Two automata stand at the door, and both must agree. This is the intersection of two languages.' },
];

export interface Tuer { ms: Maschine[]; bilder: string[]; ausdruck?: string; darf: (w: string) => boolean }
const zeichne = (m: Maschine, name: string) => svg(minimalerDea(m).a, { beschriftung: name });

export function tuer(s: Schicht, name: string): Tuer {
  if (s.art === 'nea') {
    const a = parse(s.z!, s.k!), m = maschine(a);
    return { ms: [m], bilder: [svg(a, { beschriftung: name })], darf: (w) => akzeptiert(m, w) !== !!s.umgekehrt };
  }
  const ms = s.re!.map(automat);
  return { ms: ms.map(alsDea), bilder: s.art === 'regex' ? [] : ms.map((m) => zeichne(m, name)), ausdruck: s.art === 'regex' ? reText(s.re![0]) : undefined, darf: (w) => ms.every((m) => akzeptiert(m, w)) };
}
const alsDea = (m: Maschine) => maschine(minimalerDea(m).a);

/** Zufälliger minimaler vollständiger DEA mit n Zuständen, der weder fast alles noch fast nichts akzeptiert. */
export function zufallsTuer(n: number, name: string, zufall = Math.random): Tuer {
  for (;;) {
    const q = Array.from({ length: n }, (_, i) => `q${i}`);
    const m: Maschine = { zustaende: q, start: ['q0'], final: new Set(q.filter(() => zufall() < .45)), alphabet: ALPHABET, delta: new Map(q.map((x) => [x, ALPHABET.map((c) => [c, q[Math.floor(zufall() * n)]] as [string, string])])) };
    const r = minimiere(m);
    if ('fehler' in r || r.runden[r.runden.length - 1].klassen.length !== n) continue;
    const w = alleWoerter(5), ja = w.filter((x) => akzeptiert(m, x)).length / w.length;
    if (ja < .25 || ja > .75) continue;
    return { ms: [alsDea(m)], bilder: [zeichne(m, name)], darf: (x) => akzeptiert(m, x) };
  }
}

/** Gästeliste ohne Wiederholung, etwa halb erlaubt, halb nicht, mit wachsender Länge. */
export function gaeste(darf: (w: string) => boolean, n: number, maxLen: number, zufall = Math.random): string[] {
  const alle = alleWoerter(maxLen), ja = alle.filter(darf), nein = alle.filter((w) => !darf(w));
  const liste: string[] = [];
  for (let i = 0; i < n; i++) {
    const ziel = Math.min(maxLen, 1 + Math.floor((i / n) * maxLen + zufall() * 2.5));
    const topf = (zufall() < .5 ? ja : nein).filter((w) => !liste.includes(w));
    const nah = topf.filter((w) => w.length === ziel), rest = nah.length ? nah : topf.filter((w) => Math.abs(w.length - ziel) <= 2);
    const wahl = rest.length ? rest : alle.filter((w) => !liste.includes(w));
    liste.push(wahl[Math.floor(zufall() * wahl.length)]);
  }
  return liste;
}

/** Zustände (bei Nichtdeterminismus Mengen) nach 0, 1, 2, … gelesenen Zeichen. */
export function weg(m: Maschine, w: string): string[] {
  const zeige = (s: ReturnType<typeof startKonf>) => { const q = aktiveZustaende(s).sort(); return q.length === 1 ? q[0] : q.length ? `{${q.join(', ')}}` : '∅'; };
  let s = startKonf(m);
  const out = [zeige(s)];
  for (const c of w) { s = schritt(m, s, c); out.push(zeige(s)); }
  return out;
}

export const zeitFuer = (s: { sek: number; proZeichen: number }, w: string) => s.sek + s.proZeichen * w.length;
/** 0 = Schicht nicht bestanden. Ohne Zeitdruck sind höchstens zwei Sterne möglich. */
export const sterne = (fehler: number, mitZeit: boolean) => { const s = fehler === 0 ? 3 : fehler <= 2 ? 2 : fehler <= 4 ? 1 : 0; return mitZeit ? s : Math.min(s, 2); };
