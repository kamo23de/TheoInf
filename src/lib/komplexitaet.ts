// Kapitel 9 (Komplexität): Laufzeiten, Türme von Hanoi, TSP, SAT, Reduktion Hamilton-Kreis ≤p TSP, Zertifikate prüfen.

import { tl } from './i18n';

// ---------- Laufzeiten ----------

export type Laufzeit = { id: string; name: string; f: (n: number) => number; log10: (n: number) => number };

const lg = Math.log10;
// log10(n!): exakt bis 1000, darüber Stirling-Formel (sonst würde die Schleife ewig laufen)
const logFak = (n: number) => {
  if (n > 1000) return (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) / Math.LN10;
  let s = 0; for (let i = 2; i <= n; i++) s += lg(i); return s;
};

/** Laufzeitklassen; log10 erlaubt auch riesige Werte (n! bei n = 1000), ohne dass etwas überläuft. */
export const LAUFZEITEN: Laufzeit[] = [
  { id: 'log', name: 'log₂ n', f: (n) => Math.log2(Math.max(n, 1)), log10: (n) => lg(Math.max(Math.log2(Math.max(n, 2)), 1e-9)) },
  { id: 'n', name: 'n', f: (n) => n, log10: (n) => lg(n) },
  { id: 'nlogn', name: 'n log₂ n', f: (n) => n * Math.log2(Math.max(n, 2)), log10: (n) => lg(n) + lg(Math.log2(Math.max(n, 2))) },
  { id: 'n2', name: 'n²', f: (n) => n ** 2, log10: (n) => 2 * lg(n) },
  { id: 'n3', name: 'n³', f: (n) => n ** 3, log10: (n) => 3 * lg(n) },
  { id: 'n5', name: 'n⁵', f: (n) => n ** 5, log10: (n) => 5 * lg(n) },
  { id: '2n', name: '2ⁿ', f: (n) => 2 ** n, log10: (n) => n * lg(2) },
  { id: 'fak', name: 'n!', f: (n) => { let p = 1; for (let i = 2; i <= n; i++) p *= i; return p; }, log10: logFak },
];

const JAHR = 365.25 * 24 * 3600;
/** Alter des Universums in Sekunden (rund 13,8 Milliarden Jahre) */
export const WELTALTER_S = 13.8e9 * JAHR;

/** Dauer menschenlesbar; log10s = log10 der Sekunden. */
export function dauerText(log10s: number): string {
  const s = 10 ** log10s;
  const de = (z: number, d = 1) => z.toLocaleString(tl('de-DE', 'en-GB'), { maximumFractionDigits: d });
  if (log10s < -6) return tl('unter 1 µs', 'under 1 µs');
  if (s < 1e-3) return `${de(s * 1e6)} µs`;
  if (s < 1) return `${de(s * 1e3)} ms`;
  if (s < 60) return `${de(s)} s`;
  if (s < 3600) return `${de(s / 60)} min`;
  if (s < 86400) return tl(`${de(s / 3600)} Stunden`, `${de(s / 3600)} hours`);
  if (s < JAHR) return tl(`${de(s / 86400)} Tage`, `${de(s / 86400)} days`);
  const lj = log10s - lg(JAHR);
  if (lj < 6) return tl(`${de(10 ** lj, 0)} Jahre`, `${de(10 ** lj, 0)} years`);
  if (lj < 9) return tl(`${de(10 ** (lj - 6))} Mio. Jahre`, `${de(10 ** (lj - 6))} million years`);
  if (log10s < lg(WELTALTER_S)) return tl(`${de(10 ** (lj - 9))} Mrd. Jahre`, `${de(10 ** (lj - 9))} billion years`);
  const vielfach = log10s - lg(WELTALTER_S);
  return vielfach < 3
    ? tl(`${de(10 ** vielfach, 0)}-mal das Alter des Universums`, `${de(10 ** vielfach, 0)} times the age of the universe`)
    : tl(`10^${Math.floor(vielfach)}-mal das Alter des Universums`, `10^${Math.floor(vielfach)} times the age of the universe`);
}

/** Größtes n, das in der Zeit t (Sekunden) bei ops Operationen pro Sekunde schaffbar ist (binäre Suche, n ≤ 10^15). */
export function groesstesN(l: Laufzeit, log10Budget: number): number {
  let lo = 1, hi = 1e15;
  if (l.log10(lo) > log10Budget) return 0;
  for (let i = 0; i < 200 && hi - lo > 0.5; i++) {
    const mid = Math.floor((lo + hi) / 2);
    if (l.log10(mid) <= log10Budget) lo = mid; else hi = mid;
  }
  return lo;
}

// ---------- Türme von Hanoi ----------

export type HanoiZug = { scheibe: number; von: number; nach: number };

/** Züge des rekursiven Algorithmus aus dem Skript (Türme 0 = A, 1 = B, 2 = C). */
export function hanoi(n: number, von = 0, hilf = 1, nach = 2, out: HanoiZug[] = []): HanoiZug[] {
  if (n === 0) return out;
  hanoi(n - 1, von, nach, hilf, out);
  out.push({ scheibe: n, von, nach });
  hanoi(n - 1, hilf, von, nach, out);
  return out;
}

// ---------- Graphen, TSP ----------

export type Punkt = { x: number; y: number };
export type Tour = number[];

export const abstand = (a: Punkt, b: Punkt) => Math.hypot(a.x - b.x, a.y - b.y);
export function tourLaenge(p: Punkt[], t: Tour): number {
  let s = 0;
  for (let i = 0; i < t.length; i++) s += abstand(p[t[i]], p[t[(i + 1) % t.length]]);
  return s;
}

/** Anzahl verschiedener Rundreisen durch n Städte (Richtung und Start egal): (n − 1)!/2 */
export function anzahlRundreisen(n: number): number {
  if (n < 3) return 1;
  let p = 1;
  for (let i = 3; i <= n - 1; i++) p *= i;
  return p; // (n−1)!/2 = 3·4·…·(n−1)
}

/** Brute Force: alle Rundreisen mit fester Stadt 0, nur eine Richtung (erstes < letztes). Liefert jede Rundreise einzeln. */
export function* alleRundreisen(n: number): Generator<Tour> {
  const rest = Array.from({ length: n - 1 }, (_, i) => i + 1);
  const perm = (k: number): Generator<Tour> => (function* rec(): Generator<Tour> {
    if (k === rest.length) {
      if (rest.length < 2 || rest[0] < rest[rest.length - 1]) yield [0, ...rest];
      return;
    }
    for (let i = k; i < rest.length; i++) {
      [rest[k], rest[i]] = [rest[i], rest[k]];
      yield* perm(k + 1);
      [rest[k], rest[i]] = [rest[i], rest[k]];
    }
  })();
  yield* perm(0);
}

/** Nächster-Nachbar-Heuristik ab Stadt 0 */
export function naechsterNachbar(p: Punkt[]): Tour {
  const t = [0];
  const frei = new Set(p.map((_, i) => i).slice(1));
  while (frei.size) {
    const a = t[t.length - 1];
    let best = -1, bd = Infinity;
    for (const b of frei) { const d = abstand(p[a], p[b]); if (d < bd) { bd = d; best = b; } }
    t.push(best); frei.delete(best);
  }
  return t;
}

/** 2-opt: so lange zwei Kanten über Kreuz tauschen, wie es kürzer wird. Liefert alle Zwischenstände. */
export function zweiOpt(p: Punkt[], start: Tour): Tour[] {
  let t = [...start];
  const stufen: Tour[] = [[...t]];
  let besser = true;
  while (besser) {
    besser = false;
    for (let i = 0; i < t.length - 1 && !besser; i++) {
      for (let j = i + 2; j < t.length && !besser; j++) {
        if (i === 0 && j === t.length - 1) continue;
        const a = p[t[i]], b = p[t[i + 1]], c = p[t[j]], d = p[t[(j + 1) % t.length]];
        if (abstand(a, c) + abstand(b, d) < abstand(a, b) + abstand(c, d) - 1e-9) {
          t = [...t.slice(0, i + 1), ...t.slice(i + 1, j + 1).reverse(), ...t.slice(j + 1)];
          stufen.push([...t]);
          besser = true;
        }
      }
    }
  }
  return stufen;
}

/** Spannbaum-Heuristik (Faktor 2 bei Dreiecksungleichung): minimaler Spannbaum (Prim), dann Preorder-Durchlauf. */
export function spannbaumTour(p: Punkt[]): { kanten: [number, number][]; tour: Tour } {
  const n = p.length;
  const drin = new Array(n).fill(false), d = new Array(n).fill(Infinity), vor = new Array(n).fill(-1);
  d[0] = 0;
  const kanten: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!drin[i] && (u < 0 || d[i] < d[u])) u = i;
    drin[u] = true;
    if (vor[u] >= 0) kanten.push([vor[u], u]);
    for (let v = 0; v < n; v++) if (!drin[v] && abstand(p[u], p[v]) < d[v]) { d[v] = abstand(p[u], p[v]); vor[v] = u; }
  }
  const kinder: number[][] = p.map(() => []);
  kanten.forEach(([a, b]) => kinder[a].push(b));
  const tour: Tour = [];
  const dfs = (u: number) => { tour.push(u); kinder[u].forEach(dfs); };
  dfs(0);
  return { kanten, tour };
}

// ---------- Gewichtete Graphen (Zertifikate, Reduktion) ----------

/** Kanten als Text: «A-B 15, A-C 10, …» oder ungewichtet «A-B, B-C». */
export type Graph = { knoten: string[]; kanten: { a: string; b: string; w: number }[] };

export function leseGraph(text: string): Graph {
  const kanten = text.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const m = /^(\w+)\s*[-–]\s*(\w+)(?:\s*[:=]?\s*(\d+))?$/.exec(s);
    if (!m) throw new Error(`Kante „${s}“`);
    return { a: m[1], b: m[2], w: m[3] ? Number(m[3]) : 1 };
  });
  const knoten = [...new Set(kanten.flatMap((k) => [k.a, k.b]))].sort();
  return { knoten, kanten };
}

export const gewicht = (g: Graph, a: string, b: string) => g.kanten.find((k) => (k.a === a && k.b === b) || (k.a === b && k.b === a))?.w;

/** Reduktion Hamilton-Kreis ≤p TSP: vollständiger Graph, vorhandene Kanten Gewicht 1, neue Gewicht 2, Grenze W = n. */
export function hamiltonZuTsp(g: Graph): { graph: Graph; neu: Set<string>; W: number } {
  const kanten: Graph['kanten'] = [];
  const neu = new Set<string>();
  g.knoten.forEach((a, i) => g.knoten.slice(i + 1).forEach((b) => {
    const da = gewicht(g, a, b) !== undefined;
    kanten.push({ a, b, w: da ? 1 : 2 });
    if (!da) neu.add(`${a}-${b}`);
  }));
  return { graph: { knoten: g.knoten, kanten }, neu, W: g.knoten.length };
}

/** Alle Hamilton-Kreise (für kleine Graphen), jeder genau einmal (Start fest, eine Richtung). */
export function hamiltonKreise(g: Graph): string[][] {
  const n = g.knoten.length;
  if (n < 3) return [];
  const out: string[][] = [];
  for (const t of alleRundreisen(n)) {
    const k = t.map((i) => g.knoten[i]);
    if (k.every((a, i) => gewicht(g, a, k[(i + 1) % n]) !== undefined)) out.push(k);
  }
  return out;
}

// ---------- SAT ----------

/** Literal: +i = x_i, −i = ¬x_i. Formel in KNF = Liste von Klauseln. */
export type Klausel = number[];
export type Knf = Klausel[];

/** Liest «(x1 ∨ ¬x2) ∧ (x2 ∨ x3)» oder kurz «x1 -x2, x2 x3». */
export function leseKnf(text: string): Knf {
  const t = text.replace(/¬\s*/g, '-').replace(/!/g, '-').replace(/~/g, '-');
  const klauseln = t.includes('(')
    ? (t.match(/\(([^)]*)\)/g) ?? []).map((k) => k.slice(1, -1))
    : t.split(/[,;∧&\n]+|\band\b/);
  return klauseln.map((k) => k.split(/[\s∨|]+|\bor\b/).filter(Boolean).map((lit) => {
    const m = /^(-?)\s*x?_?(\d+)$/i.exec(lit.trim());
    if (!m) throw new Error(lit);
    return (m[1] ? -1 : 1) * Number(m[2]);
  })).filter((k) => k.length);
}

export const variablen = (f: Knf) => [...new Set(f.flat().map(Math.abs))].sort((a, b) => a - b);
export const litText = (l: number) => (l < 0 ? `¬x${tief(-l)}` : `x${tief(l)}`);
export const tief = (n: number) => String(n).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[Number(c)]).join('');
export const knfText = (f: Knf) => f.map((k) => `(${k.map(litText).join(' ∨ ')})`).join(' ∧ ');

/** Wert einer Klausel unter einer Teilbelegung: true, false oder null (noch offen). */
export function klauselWert(k: Klausel, bel: Map<number, boolean>): boolean | null {
  let offen = false;
  for (const l of k) {
    const v = bel.get(Math.abs(l));
    if (v === undefined) offen = true;
    else if (v === l > 0) return true;
  }
  return offen ? null : false;
}

export type SatSchritt = { art: 'setze' | 'folgt' | 'konflikt' | 'zurueck' | 'erfuellt' | 'unerfuellbar'; variable?: number; wert?: boolean; klausel?: number; belegung: Map<number, boolean> };

/** Backtracking mit Einheitsklauseln (DPLL ohne Raffinessen), als Schrittliste für die Animation. */
export function dpll(f: Knf, maxSchritte = 400): SatSchritt[] {
  const vars = variablen(f);
  const S: SatSchritt[] = [];
  const kopie = (b: Map<number, boolean>) => new Map(b);
  const rec = (bel: Map<number, boolean>): boolean => {
    if (S.length > maxSchritte) return false;
    // Einheitsklauseln
    let geaendert = true;
    while (geaendert) {
      geaendert = false;
      for (let i = 0; i < f.length; i++) {
        const w = klauselWert(f[i], bel);
        if (w === false) { S.push({ art: 'konflikt', klausel: i, belegung: kopie(bel) }); return false; }
        if (w === null) {
          const offen = f[i].filter((l) => !bel.has(Math.abs(l)));
          if (offen.length === 1) {
            bel.set(Math.abs(offen[0]), offen[0] > 0);
            S.push({ art: 'folgt', variable: Math.abs(offen[0]), wert: offen[0] > 0, klausel: i, belegung: kopie(bel) });
            geaendert = true;
          }
        }
      }
    }
    if (f.every((k) => klauselWert(k, bel) === true)) { S.push({ art: 'erfuellt', belegung: kopie(bel) }); return true; }
    const x = vars.find((v) => !bel.has(v));
    if (x === undefined) return false;
    for (const wert of [true, false]) {
      const b = kopie(bel); b.set(x, wert);
      S.push({ art: 'setze', variable: x, wert, belegung: kopie(b) });
      if (rec(b)) return true;
      S.push({ art: 'zurueck', variable: x, wert, belegung: kopie(bel) });
    }
    return false;
  };
  if (!rec(new Map())) S.push({ art: 'unerfuellbar', belegung: new Map() });
  return S;
}

// ---------- Zertifikate prüfen (Abgabe-Art 'zertifikat') ----------

export type ZertMeldung = { art: 'ok' | 'fehler' | 'hinweis' | 'info'; text: string };
export type ZertifikatSpec =
  | { problem: 'tsp'; graph: string; W: number }
  | { problem: 'hamilton'; graph: string }
  | { problem: 'clique'; graph: string; k: number }
  | { problem: 'vc'; graph: string; k: number }
  | { problem: 'sat'; formel: string }
  | { problem: 'subsetsum'; zahlen: number[]; ziel: number }
  | { problem: 'faerbung'; graph: string; k: number };

const knotenListe = (t: string) => t.split(/[\s,;→\->()]+/).map((s) => s.trim()).filter(Boolean);

/** Prüft einen Lösungsvorschlag (Zertifikat) in Polynomialzeit. Keine Musterlösung nötig: Genau das ist die NP-Eigenschaft. */
export function pruefeZertifikat(eingabe: string, spec: ZertifikatSpec): ZertMeldung[] {
  const t = eingabe.trim();
  if (!t) return [{ art: 'hinweis', text: tl('Gib zuerst deinen Lösungsvorschlag ein.', 'Enter your proposed solution first.') }];
  const ok = (text: string): ZertMeldung[] => [{ art: 'ok', text }, { art: 'info', text: tl('Für diese Prüfung brauchte der Rechner nur wenige Schritte, ganz ohne Musterlösung. Genau das heißt „in NP“: Eine vorgelegte Lösung lässt sich schnell prüfen.', 'The computer needed only a few steps for this check, without any model solution. That is exactly what “in NP” means: a proposed solution can be checked quickly.') }];
  const f = (text: string): ZertMeldung[] => [{ art: 'fehler', text }];
  switch (spec.problem) {
    case 'tsp': case 'hamilton': {
      const g = leseGraph(spec.graph);
      let k = knotenListe(t);
      if (k.length === g.knoten.length + 1 && k[0] === k[k.length - 1]) k = k.slice(0, -1);
      const fremd = k.find((x) => !g.knoten.includes(x));
      if (fremd) return f(tl(`«${fremd}» ist kein Knoten des Graphen (Knoten: ${g.knoten.join(', ')}).`, `«${fremd}» is not a vertex of the graph (vertices: ${g.knoten.join(', ')}).`));
      const doppelt = k.find((x, i) => k.indexOf(x) !== i);
      if (doppelt) return f(tl(`${doppelt} kommt mehrfach vor. Ein Hamilton-Kreis besucht jeden Knoten genau einmal.`, `${doppelt} occurs more than once. A Hamiltonian cycle visits every vertex exactly once.`));
      const fehlt = g.knoten.filter((x) => !k.includes(x));
      if (fehlt.length) return f(tl(`Es fehlt noch ${fehlt.join(', ')}. Die Rundreise muss alle Knoten besuchen.`, `Still missing: ${fehlt.join(', ')}. The tour must visit all vertices.`));
      let summe = 0;
      for (let i = 0; i < k.length; i++) {
        const a = k[i], b = k[(i + 1) % k.length];
        const w = gewicht(g, a, b);
        if (w === undefined) return f(tl(`Zwischen ${a} und ${b} gibt es keine Kante${i === k.length - 1 ? ' (zurück zum Start)' : ''}.`, `There is no edge between ${a} and ${b}${i === k.length - 1 ? ' (back to the start)' : ''}.`));
        summe += w;
      }
      const weg = [...k, k[0]].join(' → ');
      if (spec.problem === 'hamilton') return ok(tl(`Richtig: ${weg} ist ein Hamilton-Kreis.`, `Correct: ${weg} is a Hamiltonian cycle.`));
      if (summe > spec.W) return f(tl(`${weg} ist eine Rundreise, aber sie hat das Gewicht ${summe} > W = ${spec.W}.`, `${weg} is a tour, but its weight is ${summe} > W = ${spec.W}.`));
      return ok(tl(`Richtig: ${weg} hat das Gewicht ${summe} ≤ ${spec.W}. Die Antwort auf die TSP-Frage ist also „ja“.`, `Correct: ${weg} has weight ${summe} ≤ ${spec.W}. So the answer to the TSP question is “yes”.`));
    }
    case 'clique': case 'vc': {
      const g = leseGraph(spec.graph);
      const k = [...new Set(knotenListe(t))];
      const fremd = k.find((x) => !g.knoten.includes(x));
      if (fremd) return f(tl(`«${fremd}» ist kein Knoten des Graphen.`, `«${fremd}» is not a vertex of the graph.`));
      if (spec.problem === 'clique') {
        if (k.length < spec.k) return f(tl(`Das sind nur ${k.length} Knoten, gesucht ist eine Clique mit mindestens ${spec.k}.`, `These are only ${k.length} vertices; a clique with at least ${spec.k} is wanted.`));
        for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++)
          if (gewicht(g, k[i], k[j]) === undefined) return f(tl(`${k[i]} und ${k[j]} sind nicht verbunden. In einer Clique ist jeder mit jedem verbunden.`, `${k[i]} and ${k[j]} are not adjacent. In a clique everyone is adjacent to everyone.`));
        return ok(tl(`Richtig: {${k.join(', ')}} ist eine Clique mit ${k.length} Knoten, alle ${k.length * (k.length - 1) / 2} Paare sind verbunden.`, `Correct: {${k.join(', ')}} is a clique with ${k.length} vertices, all ${k.length * (k.length - 1) / 2} pairs are adjacent.`));
      }
      if (k.length > spec.k) return f(tl(`Das sind ${k.length} Knoten, erlaubt sind höchstens ${spec.k}.`, `These are ${k.length} vertices; at most ${spec.k} are allowed.`));
      const offen = g.kanten.find((e) => !k.includes(e.a) && !k.includes(e.b));
      if (offen) return f(tl(`Die Kante ${offen.a}–${offen.b} ist nicht abgedeckt: Keiner ihrer Endpunkte ist ausgewählt.`, `The edge ${offen.a}–${offen.b} is not covered: neither endpoint is selected.`));
      return ok(tl(`Richtig: {${k.join(', ')}} berührt alle ${g.kanten.length} Kanten.`, `Correct: {${k.join(', ')}} touches all ${g.kanten.length} edges.`));
    }
    case 'faerbung': {
      const g = leseGraph(spec.graph);
      const bel = new Map<string, string>();
      for (const teil of t.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean)) {
        const m = /^(\w+)\s*[:=]\s*(\w+)$/.exec(teil);
        if (!m) return f(tl(`«${teil}» verstehe ich nicht. Schreib z. B. «A=1, B=2».`, `I don't understand «${teil}». Write e.g. «A=1, B=2».`));
        bel.set(m[1], m[2]);
      }
      const fehlt = g.knoten.filter((x) => !bel.has(x));
      if (fehlt.length) return f(tl(`Es fehlt noch eine Farbe für ${fehlt.join(', ')}.`, `A colour is still missing for ${fehlt.join(', ')}.`));
      const farben = new Set(g.knoten.map((x) => bel.get(x)));
      if (farben.size > spec.k) return f(tl(`Du verwendest ${farben.size} Farben, erlaubt sind ${spec.k}.`, `You use ${farben.size} colours, ${spec.k} are allowed.`));
      const e = g.kanten.find((x) => bel.get(x.a) === bel.get(x.b));
      if (e) return f(tl(`${e.a} und ${e.b} sind verbunden, haben aber beide die Farbe ${bel.get(e.a)}.`, `${e.a} and ${e.b} are adjacent but both have colour ${bel.get(e.a)}.`));
      return ok(tl(`Richtig: Benachbarte Knoten haben überall verschiedene Farben, und es sind ${farben.size} Farben.`, `Correct: adjacent vertices always have different colours, and there are ${farben.size} colours.`));
    }
    case 'sat': {
      const fm = leseKnf(spec.formel);
      const bel = new Map<number, boolean>();
      for (const teil of t.split(/[,;\s]+/).filter(Boolean)) {
        const m = /^x?_?(\d+)\s*[:=]\s*(1|0|w|f|true|false|t)$/i.exec(teil) ?? /^(¬|-|!)?x?_?(\d+)$/i.exec(teil);
        if (!m) return f(tl(`«${teil}» verstehe ich nicht. Schreib z. B. «x1=1, x2=0».`, `I don't understand «${teil}». Write e.g. «x1=1, x2=0».`));
        if (m.length === 3 && /^\d+$/.test(m[1])) bel.set(Number(m[1]), /^(1|w|true|t)$/i.test(m[2]));
        else bel.set(Number(m[2]), !m[1]);
      }
      const fehlt = variablen(fm).filter((v) => !bel.has(v));
      if (fehlt.length) return f(tl(`Es fehlt noch ein Wert für ${fehlt.map((v) => 'x' + tief(v)).join(', ')}.`, `A value is still missing for ${fehlt.map((v) => 'x' + tief(v)).join(', ')}.`));
      const i = fm.findIndex((k) => klauselWert(k, bel) !== true);
      if (i >= 0) return f(tl(`Die ${i + 1}. Klausel ${'(' + fm[i].map(litText).join(' ∨ ') + ')'} ist mit dieser Belegung falsch.`, `Clause ${i + 1}, ${'(' + fm[i].map(litText).join(' ∨ ') + ')'}, is false under this assignment.`));
      return ok(tl(`Richtig: Alle ${fm.length} Klauseln sind wahr, die Formel ist erfüllbar.`, `Correct: all ${fm.length} clauses are true, the formula is satisfiable.`));
    }
    case 'subsetsum': {
      const teile = t.split(/[\s,;+]+/).filter(Boolean).map(Number);
      if (teile.some((x) => !Number.isInteger(x))) return f(tl('Bitte nur Zahlen eingeben, getrennt durch Leerzeichen, Komma oder +.', 'Please enter numbers only, separated by spaces, commas or +.'));
      const rest = [...spec.zahlen];
      for (const x of teile) {
        const i = rest.indexOf(x);
        if (i < 0) return f(tl(`${x} steht nicht (oder nicht so oft) in der Liste ${spec.zahlen.join(', ')}.`, `${x} is not in the list ${spec.zahlen.join(', ')} (or not that often).`));
        rest.splice(i, 1);
      }
      const s = teile.reduce((a, b) => a + b, 0);
      if (s !== spec.ziel) return f(tl(`Die Summe ist ${s}, gesucht ist ${spec.ziel}.`, `The sum is ${s}, but ${spec.ziel} is wanted.`));
      return ok(tl(`Richtig: ${teile.join(' + ')} = ${spec.ziel}.`, `Correct: ${teile.join(' + ')} = ${spec.ziel}.`));
    }
  }
}
