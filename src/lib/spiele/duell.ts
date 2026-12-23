// Du gegen den Algorithmus (Kapitel 9): Zufallsinstanzen von TSP, Rucksack (Teilsumme), 3-Färbung und Knotenüberdeckung,
// dazu die Stelle, an der ein stures Durchprobieren die erste Lösung findet.
import { anzahlRundreisen, tourLaenge, type Punkt, type Tour } from '../komplexitaet';

export type Art = 'tsp' | 'ruck' | 'farbe' | 'wache';
/** idx: Bereich, in dem das Durchprobieren die erste Lösung finden soll (Kandidaten); limit: Sekunden für drei Sterne */
export interface Duell { art: Art; n: number; de: string; en: string; idx?: [number, number]; limit?: number }
export const TEMPO = 50; // Kandidaten pro Sekunde
export const FELD = 440;

export const DUELLE: Duell[] = [
  { art: 'tsp', n: 8, de: 'Acht Städte', en: 'Eight cities' },
  { art: 'ruck', n: 11, de: 'Der kleine Lastwagen', en: 'The small truck', idx: [1300, 2047], limit: 60 },
  { art: 'farbe', n: 9, de: 'Die kleine Landkarte', en: 'The small map', idx: [1800, 3500], limit: 60 },
  { art: 'wache', n: 14, de: 'Das kleine Museum', en: 'The small museum', idx: [1300, 3000], limit: 60 },
  { art: 'tsp', n: 10, de: 'Zehn Städte', en: 'Ten cities' },
  { art: 'ruck', n: 18, de: 'Der große Lastwagen', en: 'The big truck', idx: [30000, 262143], limit: 90 },
  { art: 'farbe', n: 14, de: 'Die große Landkarte', en: 'The big map', idx: [100000, 4782968], limit: 90 },
  { art: 'wache', n: 18, de: 'Das große Museum', en: 'The big museum', idx: [10000, 48619], limit: 120 },
  { art: 'tsp', n: 13, de: 'Dreizehn Städte', en: 'Thirteen cities' },
];

export interface Instanz {
  punkte: Punkt[]; kanten: [number, number][]; zahlen: number[]; ziel: number; k: number;
  /** Zahl aller Kandidaten */ gesamt: number;
  /** so viele Kandidaten prüft das Durchprobieren, bis es fertig ist */ bis: number;
  /** nur TSP: kürzeste Rundreise */ beste?: Tour; laenge?: number;
}

const wuerfel = (n: number, z: () => number) => Math.floor(z() * n);

export function zufallsPunkte(n: number, z = Math.random): Punkt[] {
  const rand = 34, innen = FELD - 2 * rand, abstand = 0.72 * innen / Math.sqrt(n);
  for (;;) {
    const p: Punkt[] = [];
    for (let v = 0; v < 600 && p.length < n; v++) {
      const q = { x: Math.round(rand + z() * innen), y: Math.round(rand + z() * innen) };
      if (p.every((r) => Math.hypot(r.x - q.x, r.y - q.y) >= abstand)) p.push(q);
    }
    if (p.length === n) return p;
  }
}

/** Kürzeste Rundreise mit dynamischer Programmierung (Held-Karp), für n ≤ 13 sofort fertig */
export function kuerzesteTour(p: Punkt[]): Tour {
  const m = p.length - 1, voll = 1 << m, d = (a: number, b: number) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y);
  const w = new Float64Array(voll * m).fill(Infinity), vor = new Int8Array(voll * m).fill(-1);
  for (let j = 0; j < m; j++) w[(1 << j) * m + j] = d(0, j + 1);
  for (let s = 1; s < voll; s++) for (let j = 0; j < m; j++) {
    const a = w[s * m + j];
    if (a === Infinity) continue;
    for (let k = 0; k < m; k++) {
      if (s & (1 << k)) continue;
      const t = (s | (1 << k)) * m + k, c = a + d(j + 1, k + 1);
      if (c < w[t]) { w[t] = c; vor[t] = j; }
    }
  }
  let s = voll - 1, j = 0;
  for (let k = 1; k < m; k++) if (w[s * m + k] + d(k + 1, 0) < w[s * m + j] + d(j + 1, 0)) j = k;
  const t: Tour = [];
  while (j >= 0) { t.unshift(j + 1); const v = vor[s * m + j]; s &= ~(1 << j); j = v; }
  return [0, ...t];
}

const kreuzt = (a: Punkt, b: Punkt, c: Punkt, d: Punkt) => {
  const o = (p: Punkt, q: Punkt, r: Punkt) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
};
const nahAn = (p: Punkt, a: Punkt, b: Punkt) => {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y) < 26;
};
/** Ebener Graph ohne Kreuzungen: kurze Kanten zuerst; erlaubt(i, j) kann Kanten verbieten. */
function kantenNetz(p: Punkt[], max: number, erlaubt: (i: number, j: number) => boolean): [number, number][] {
  const alle: [number, number][] = [];
  p.forEach((_, i) => p.forEach((_, j) => { if (i < j && erlaubt(i, j)) alle.push([i, j]); }));
  const l = ([i, j]: [number, number]) => Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y);
  alle.sort((a, b) => l(a) - l(b));
  const out: [number, number][] = [];
  for (const [i, j] of alle) {
    if (out.length >= max) break;
    if (p.some((q, k) => k !== i && k !== j && nahAn(q, p[i], p[j]))) continue;
    if (out.some(([a, b]) => a !== i && a !== j && b !== i && b !== j && kreuzt(p[i], p[j], p[a], p[b]))) continue;
    out.push([i, j]);
  }
  return out;
}

/** Nummer (ab 1) der ersten gültigen 3-Färbung in Zählreihenfolge, Knoten 0 ist die höchste Stelle; 0 = keine */
export function ersteFaerbung(n: number, kanten: [number, number][]): number {
  const nachbarn: number[][] = Array.from({ length: n }, () => []);
  kanten.forEach(([a, b]) => { nachbarn[Math.max(a, b)].push(Math.min(a, b)); });
  const f: number[] = [];
  const rek = (i: number): boolean => {
    if (i === n) return true;
    for (let c = 0; c < 3; c++) if (nachbarn[i].every((j) => f[j] !== c)) { f[i] = c; if (rek(i + 1)) return true; }
    return false;
  };
  return rek(0) ? f.reduce((s, c) => s * 3 + c, 0) + 1 : 0;
}
/** Nummer (ab 1) der ersten Teilmenge mit Summe ziel beim binären Hochzählen; 0 = keine */
export function ersteSumme(zahlen: number[], ziel: number): number {
  const n = zahlen.length, s = new Int32Array(1 << n);
  for (let m = 1; m < s.length; m++) { const u = 31 - Math.clz32(m); s[m] = s[m ^ (1 << u)] + zahlen[u]; if (s[m] === ziel) return m + 1; }
  return 0;
}
/** Nummer (ab 1) der ersten k-elementigen Knotenüberdeckung in lexikografischer Reihenfolge; 0 = keine */
export function ersteWache(n: number, kanten: [number, number][], k: number): number {
  let nr = 0;
  const w = Array.from({ length: k }, (_, i) => i), drin = new Uint8Array(n);
  for (;;) {
    nr++;
    drin.fill(0); w.forEach((i) => { drin[i] = 1; });
    if (kanten.every(([a, b]) => drin[a] || drin[b])) return nr;
    let i = k - 1;
    while (i >= 0 && w[i] === n - k + i) i--;
    if (i < 0) return 0;
    w[i]++; for (let j = i + 1; j < k; j++) w[j] = w[j - 1] + 1;
  }
}
/** Größe einer kleinsten Knotenüberdeckung (Verzweigen an einer offenen Kante) */
export function kleinsteWache(kanten: [number, number][], schranke = 99): number {
  if (!kanten.length) return 0;
  if (schranke <= 0) return 99;
  const grad = new Map<number, number>(); kanten.flat().forEach((v) => grad.set(v, (grad.get(v) ?? 0) + 1));
  const v = [...grad].sort((a, b) => b[1] - a[1])[0][0], nb = kanten.filter((e) => e.includes(v)).map(([a, b]) => (a === v ? b : a));
  const x = 1 + kleinsteWache(kanten.filter((e) => !e.includes(v)), schranke - 1);
  const y = nb.length + kleinsteWache(kanten.filter(([a, b]) => !nb.includes(a) && !nb.includes(b)), Math.min(schranke, x) - nb.length);
  return Math.min(x, y, 99);
}
export function binom(n: number, k: number) { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); }

export function instanz(d: Duell, z = Math.random): Instanz {
  const leer = { punkte: [], kanten: [], zahlen: [], ziel: 0, k: 0 };
  const passt = (i: number) => i >= d.idx![0] && i <= d.idx![1];
  if (d.art === 'tsp') {
    const punkte = zufallsPunkte(d.n, z), beste = kuerzesteTour(punkte), gesamt = anzahlRundreisen(d.n);
    return { ...leer, punkte, gesamt, bis: gesamt, beste, laenge: tourLaenge(punkte, beste) };
  }
  for (;;) {
    if (d.art === 'ruck') {
      const menge = new Set<number>();
      while (menge.size < d.n) menge.add(5 + wuerfel(d.n > 12 ? 85 : 55, z));
      const zahlen = [...menge].sort((a, b) => a - b), ziel = zahlen.reduce((s, x) => s + (z() < .62 ? x : 0), 0), bis = ersteSumme(zahlen, ziel);
      if (passt(bis)) return { ...leer, zahlen, ziel, gesamt: 2 ** d.n, bis };
    } else if (d.art === 'farbe') {
      const punkte = zufallsPunkte(d.n, z), f = punkte.map(() => wuerfel(3, z)), kanten = kantenNetz(punkte, 2 * d.n, (i, j) => f[i] !== f[j]), bis = ersteFaerbung(d.n, kanten);
      if (new Set(kanten.flat()).size === d.n && passt(bis)) return { ...leer, punkte, kanten, gesamt: 3 ** d.n, bis };
    } else {
      const punkte = zufallsPunkte(d.n, z), kanten = kantenNetz(punkte, Math.round(1.6 * d.n), () => true), k = kleinsteWache(kanten), bis = ersteWache(d.n, kanten, k);
      if (new Set(kanten.flat()).size === d.n && passt(bis)) return { ...leer, punkte, kanten, k, gesamt: binom(d.n, k), bis };
    }
  }
}

/** log₁₀ der Kandidatenzahl bei Größe n (für den Ausblick auf große Eingaben) */
export function log10Kandidaten(art: Art, n: number): number {
  if (art === 'ruck') return n * Math.log10(2);
  if (art === 'farbe') return n * Math.log10(3);
  if (art === 'wache') return n * Math.log10(2); // alle Teilmengen
  let s = -Math.log10(2); for (let i = 2; i < n; i++) s += Math.log10(i); return s;
}

/** TSP: Güte entscheidet (Abweichung vom Optimum in Prozent), drei Sterne nur vor dem Rechner. 0 = Tour zu lang. */
export const sterneTour = (prozent: number, vorRechner: boolean) => Math.min(vorRechner ? 3 : 2, prozent < 0.05 ? 3 : prozent <= 6 ? 2 : prozent <= 25 ? 1 : 0);
export const sterneZeit = (sek: number, drei: number) => (sek <= drei ? 3 : sek <= 3 * drei ? 2 : 1);
export const dreiSterneZeit = (d: Duell, i: Instanz) => Math.min(d.limit!, i.bis / TEMPO);
