// Automaten-Detektiv: Fälle, Spurenabgleich, kürzester Trennwort-Vergleich zweier Automaten und die bestmögliche Teststrategie.
import { parseRegex, zuMaschine } from '../regex';
import { akzeptiert, startKonf, schritt, aktiveZustaende, potenzmenge, minimiere, layout, svg, type Maschine, type Automat } from '../automat';

export interface Verdacht { re: string; de?: string; en?: string }
export interface Fall { art: 'text' | 'regex' | 'bild' | 'meister'; de: string; en: string; verdacht: Verdacht[]; par?: number }

const V = (re: string, de?: string, en?: string): Verdacht => ({ re, de, en });
export const ALPHABET = ['a', 'b'];

export const FAELLE: Fall[] = [
  { art: 'text', de: 'Der erste Einsatz', en: 'First assignment', verdacht: [
    V('a(a+b)*', 'Wörter, die mit a beginnen', 'words starting with a'),
    V('(a+b)*a', 'Wörter, die auf a enden', 'words ending in a'),
    V('(a+b)*aa(a+b)*', 'Wörter, die aa enthalten', 'words containing aa'),
    V('(a+b)*b(a+b)*', 'Wörter mit mindestens einem b', 'words with at least one b')] },
  { art: 'text', de: 'Alles dreht sich um b', en: 'All about b', verdacht: [
    V('a*ba*', 'Wörter mit genau einem b', 'words with exactly one b'),
    V('a*b?a*', 'Wörter mit höchstens einem b', 'words with at most one b'),
    V('(a+b)*b(a+b)*b(a+b)*', 'Wörter mit mindestens zwei b', 'words with at least two b'),
    V('(a+b)*bb(a+b)*', 'Wörter, die bb enthalten', 'words containing bb'),
    V('(a+b)*b', 'Wörter, die auf b enden', 'words ending in b'),
    V('b(a+b)*', 'Wörter, die mit b beginnen', 'words starting with b')] },
  { art: 'text', de: 'Zählen und messen', en: 'Counting and measuring', verdacht: [
    V('((a+b)(a+b)(a+b)(a+b))*', 'Wörter, deren Länge durch 4 teilbar ist', 'words whose length is divisible by 4'),
    V('((a+b)(a+b)(a+b))*', 'Wörter, deren Länge durch 3 teilbar ist', 'words whose length is divisible by 3'),
    V('(a+b)(a+b)(a+b)(a+b)*', 'Wörter mit mindestens drei Zeichen', 'words with at least three symbols'),
    V('(a+b)?(a+b)?(a+b)?', 'Wörter mit höchstens drei Zeichen', 'words with at most three symbols'),
    V('(a+b)(a+b)(a+b)', 'Wörter mit genau drei Zeichen', 'words with exactly three symbols'),
    V('b*(ab*ab*ab*)*', 'Wörter, in denen die Anzahl der a durch 3 teilbar ist', 'words in which the number of a is divisible by 3'),
    V('a*(ba*ba*ba*)*', 'Wörter, in denen die Anzahl der b durch 3 teilbar ist', 'words in which the number of b is divisible by 3'),
    V('a*b*', 'Wörter, in denen kein a hinter einem b steht', 'words in which no a comes after a b')] },
  { art: 'regex', de: 'Post vom Ausdruck', en: 'Expression session', verdacht: [
    V('a*b*'), V('(ab)*'), V('a*b'), V('ab*'), V('(aab)*'), V('a*ba*'), V('(a+b)b*'), V('(a+b)*bb')] },
  { art: 'regex', de: 'Zum Verwechseln ähnlich', en: 'Spitting images', verdacht: [
    V('(a+ba)*'), V('(a+ba)*b?'), V('(ab+a)*'), V('(ab)*a?'), V('b?(ab)*a?'), V('(a*ba)*'), V('a*(ba)*'), V('a*(ba+a)*b')] },
  { art: 'bild', de: 'Gegenüberstellung', en: 'Identity parade', verdacht: [
    V('b*a(a+b)*b(a+b)*'), V('a(a+b)*b'), V('(a+b)*ba'), V('b(b+ab)*'), V('(b+ab)*a?'), V('b*ab*(ab*ab*)*a')] },
  { art: 'meister', de: 'Meisterfall: der Kleinganove', en: 'Master case: the petty crook', par: 8, verdacht: [
    V('a*'), V('(a+b)*b'), V('a(a+b)*'), V('(a+b)*a(a+b)*'), V('ba*'), V('(ba)*')] },
  { art: 'meister', de: 'Meisterfall: der Dreizustand', en: 'Master case: three states', par: 11, verdacht: [
    V('a*b*'), V('(a+b)*bb'), V('b*ab*'), V('(a+b)*aa(a+b)*'), V('(b+ab)*'), V('(ab)*')] },
  { art: 'meister', de: 'Meisterfall: die Viererbande', en: 'Master case: the gang of four', par: 15, verdacht: [
    V('a*b*a*'), V('(a+b)*aba(a+b)*'), V('(aab)*'), V('b*ab*ab*'), V('(a+b)*bba')] },
  { art: 'meister', de: 'Meisterfall: der Pate', en: 'Master case: the godfather', par: 20, verdacht: [
    V('(a+b)*abab'), V('(a+b)*a(a+b)(a+b)'), V('a*b*a*b*'), V('(a+b)(a+b)a(a+b)*'), V('(aaa+bb)*')] },
];

export const automat = (re: string): Maschine => zuMaschine(parseRegex(re), ALPHABET);
export const testet = (m: Maschine, w: string) => akzeptiert(m, w);

/** Alle Wörter über {a, b} bis Länge n, kürzeste zuerst. */
export function alleWoerter(n: number): string[] {
  const out = ['']; let e = [''];
  for (let i = 0; i < n; i++) { e = e.flatMap((w) => ALPHABET.map((c) => w + c)); out.push(...e); }
  return out;
}

/** Kürzestes Wort, bei dem sich zwei Automaten unterscheiden; null = gleiche Sprache. */
export function trennwort(x: Maschine, y: Maschine): string | null {
  const fin = (m: Maschine, s: Set<string>) => aktiveZustaende(s).some((q) => m.final.has(q));
  const key = (s: Set<string>, t: Set<string>) => [...s].sort().join(' ') + '|' + [...t].sort().join(' ');
  let front: [string, Set<string>, Set<string>][] = [['', startKonf(x), startKonf(y)]];
  const gesehen = new Set([key(front[0][1], front[0][2])]);
  while (front.length) {
    const neu: typeof front = [];
    for (const [w, s, t] of front) {
      if (fin(x, s) !== fin(y, t)) return w;
      for (const c of ALPHABET) {
        const s2 = schritt(x, s, c), t2 = schritt(y, t, c), k = key(s2, t2);
        if (!gesehen.has(k)) { gesehen.add(k); neu.push([w + c, s2, t2]); }
      }
    }
    front = neu;
  }
  return null;
}

/** So viele Tests reichen bei bester Strategie immer (Entscheidungsbaum über alle Teilmengen der Verdächtigen). */
export function besteStrategie(ms: Maschine[], maxLen = 6): number {
  const sig = [...new Set(alleWoerter(maxLen).map((w) => ms.reduce((s, m, i) => s | (akzeptiert(m, w) ? 1 << i : 0), 0)))];
  const memo = new Map<number, number>();
  const f = (menge: number): number => {
    if ((menge & (menge - 1)) === 0) return 0;
    const da = memo.get(menge); if (da !== undefined) return da;
    let best = Infinity;
    for (const s of sig) { const ja = menge & s, nein = menge & ~s; if (ja && nein) best = Math.min(best, 1 + Math.max(f(ja), f(nein))); }
    memo.set(menge, best); return best;
  };
  return f((1 << ms.length) - 1);
}

/** Minimaler vollständiger DEA als Bildbeschreibung, Zustände z0, z1, … in Breitensuche-Reihenfolge. */
export function minimalerDea(m: Maschine): { a: Automat; n: number } {
  const p = potenzmenge(m), nm = (x: string[]) => x.join(',') || '∅';
  const endet = new Set(p.final.map(nm));
  const dea: Maschine = { zustaende: p.schritte.map((s) => nm(s.menge)), start: [nm(p.start)], final: endet, alphabet: ALPHABET,
    delta: new Map(p.schritte.map((s) => [nm(s.menge), ALPHABET.map((c) => [c, nm(s.ziele[c])] as [string, string])])) };
  const r = minimiere(dea);
  if ('fehler' in r) throw new Error(r.fehler);
  const kl = r.runden[r.runden.length - 1].klassen;
  const von = (q: string) => kl.findIndex((k) => k.includes(q));
  const reihe = [von(dea.start[0])];
  const ziel = (k: number, c: string) => von(dea.delta.get(kl[k][0])!.find(([x]) => x === c)![1]);
  for (let i = 0; i < reihe.length; i++) for (const c of ALPHABET) { const z = ziel(reihe[i], c); if (!reihe.includes(z)) reihe.push(z); }
  const name = (k: number) => `z${reihe.indexOf(k)}`;
  const kanten = new Map<string, string[]>();
  for (const k of reihe) for (const c of ALPHABET) { const id = `${name(k)} ${name(ziel(k, c))}`; kanten.set(id, [...(kanten.get(id) ?? []), c]); }
  const paare = [...kanten.keys()].map((k) => k.split(' ') as [string, string]);
  const pos = layout(reihe.map(name), paare, 'z0', 120, 110);
  return { n: reihe.length, a: {
    zustaende: reihe.map((k) => ({ id: name(k), label: name(k), x: pos[name(k)][0], y: pos[name(k)][1], form: 'kreis', r: 20, start: name(k) === 'z0' ? 'links' : undefined, end: dea.final.has(kl[k][0]) })),
    kanten: paare.map(([v, n]) => ({ von: v, nach: n, labels: [kanten.get(`${v} ${n}`)!.join(',')] })),
  } };
}
export const deaSvg = (m: Maschine, beschriftung: string, skala = 1) => svg(minimalerDea(m).a, { beschriftung, skala });
/** Lesbare Schreibweise des Ausdrucks */
export const reText = (re: string) => re.replace(/\+/g, ' + ').replace(/\?/g, '?');
export const sterne = (par: number, n: number) => (n <= par ? 3 : n <= par + Math.max(2, Math.round(par / 3)) ? 2 : 1);
