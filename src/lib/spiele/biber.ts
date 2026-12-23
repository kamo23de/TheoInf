// Fleißiger Biber im Modell des Skripts: In jedem Schritt schreibt die Maschine ODER sie bewegt den Kopf (L, R).
// Band beidseitig unendlich und leer (#), einziges weiteres Zeichen ist der Strich |.
export type Tut = 'L' | 'R' | '#' | '|';
export interface Eintrag { tut: Tut; nach: number } // nach = −1: Haltezustand h
/** programm[q][0] = beim Lesen von #, programm[q][1] = beim Lesen von | ; null = kein Übergang */
export type Programm = (Eintrag | null)[][];
export type Ende = 'halt' | 'stecken' | 'schleife' | 'wandert' | 'grenze';
export interface Ergebnis { ende: Ende; schritte: number; striche: number; min: number; max: number; seit?: number; periode?: number }

/**
 * Bestwerte. Für 1 bis 4 Zustände per vollständiger Suche über alle Maschinen bestimmt (scripts/biber-suche.c, Schranke 690 Schritte),
 * für 5 Zustände der beste Fund derselben Suche (Schranke 300 Schritte, also kein Beweis).
 */
export const REKORD = [1, 2, 4, 8, 16];
export const SCHWELLEN: [number, number][] = [[1, 1], [1, 2], [3, 4], [5, 8], [7, 10]]; // Striche für 2 und 3 Sterne

export const leer = (n: number): Programm => Array.from({ length: n }, () => [null, null]);

export class Biber {
  band = new Map<number, 1>();
  q = 0; kopf = 0; schritte = 0;
  /** eingabe: so viele Striche stehen anfangs direkt links vom Kopf (0 = leeres Band) */
  constructor(public p: Programm, eingabe = 0) { for (let i = 1; i <= eingabe; i++) this.band.set(-i, 1); }
  lies(i = this.kopf): 0 | 1 { return this.band.has(i) ? 1 : 0; }
  get striche() { return this.band.size; }
  /** Ein Schritt; liefert den benutzten Eintrag oder null (hält oder steckt). */
  schritt(): Eintrag | null {
    if (this.q < 0) return null;
    const e = this.p[this.q][this.lies()];
    if (!e) return null;
    if (e.tut === 'L') this.kopf--; else if (e.tut === 'R') this.kopf++;
    else if (e.tut === '|') this.band.set(this.kopf, 1); else this.band.delete(this.kopf);
    this.q = e.nach; this.schritte++;
    return e;
  }
}

/**
 * Lässt die Maschine laufen. Erkennt zwei Arten von Endlosschleifen sicher:
 * „schleife“: eine Konfiguration (Zustand, Kopf, Band) wiederholt sich;
 * „wandert“: dasselbe Muster wiederholt sich um einige Zellen verschoben auf frischem Band.
 * „grenze“ heißt nur: bis maxSchritte nicht gehalten. Ob sie je hält, bleibt offen.
 */
export function laufe(p: Programm, maxSchritte = 100000, beweisBis = 1500, eingabe = 0): Ergebnis {
  const b = new Biber(p, eingabe);
  let min = -eingabe, max = 0; // die Eingabe zählt nicht als frisches Band
  const gesehen = new Map<string, number>();
  const orte: number[] = [0];
  type Marke = { t: number; pos: number; band: Map<number, 1> };
  const marken = new Map<string, Marke[]>();
  const erg = (ende: Ende, x: Partial<Ergebnis> = {}): Ergebnis => ({ ende, schritte: b.schritte, striche: b.striche, min, max, ...x });
  for (;;) {
    if (b.q < 0) return erg('halt');
    if (b.schritte <= beweisBis) {
      const k = `${b.q};${b.kopf};${[...b.band.keys()].sort((x, y) => x - y).join(',')}`;
      const da = gesehen.get(k);
      if (da !== undefined) return erg('schleife', { seit: da, periode: b.schritte - da });
      gesehen.set(k, b.schritte);
    }
    if (b.schritte >= maxSchritte) return erg('grenze');
    if (!b.schritt()) return erg('stecken');
    // Kopf auf nie besuchtem, leerem Band?
    const seite = b.kopf > max ? 1 : b.kopf < min ? -1 : 0;
    min = Math.min(min, b.kopf); max = Math.max(max, b.kopf);
    if (b.schritte > beweisBis) continue;
    orte.push(b.kopf);
    if (!seite || b.q < 0) continue;
    // Kopf betritt eine nie besuchte Zelle: mit früheren solchen Momenten im selben Zustand vergleichen
    const mk = `${seite}:${b.q}`, liste = marken.get(mk) ?? [];
    for (const m of liste) {
      const d = b.kopf - m.pos;
      // am weitesten zurückliegende Zelle, die seit m gelesen wurde
      let grenze = m.pos;
      for (let t = m.t; t <= b.schritte; t++) grenze = seite > 0 ? Math.min(grenze, orte[t]) : Math.max(grenze, orte[t]);
      let gleich = true;
      for (let i = grenze; seite > 0 ? i <= m.pos : i >= m.pos; i += seite) if (m.band.has(i) !== b.band.has(i + d)) { gleich = false; break; }
      if (gleich) return erg('wandert', { seit: m.t, periode: b.schritte - m.t });
    }
    liste.push({ t: b.schritte, pos: b.kopf, band: new Map(b.band) });
    if (liste.length > 12) liste.shift();
    marken.set(mk, liste);
  }
}

const NAME = (q: number) => (q < 0 ? 'h' : `q${q}`);
/** Textformat der Turing-Bausteine (src/lib/turing.ts), z. B. „q0 # -> q1 R“ */
export function alsText(p: Programm): string {
  const z = ['start: q0'];
  p.forEach((zeile, q) => zeile.forEach((e, a) => { if (e) z.push(`${NAME(q)} ${a ? '|' : '#'} -> ${NAME(e.nach)} ${e.tut}`); }));
  return z.join('\n');
}
/** Kompakt für localStorage: je Eintrag „.“ oder z. B. „R1“, „|h“ */
export const packe = (p: Programm) => p.flat().map((e) => (e ? `${e.tut}${e.nach < 0 ? 'h' : e.nach}` : '.')).join(' ');
export function entpacke(s: string, n: number): Programm {
  const p = leer(n);
  s.split(' ').slice(0, 2 * n).forEach((t, i) => {
    const m = /^([LR#|])(h|\d)$/.exec(t);
    if (m && (m[2] === 'h' || +m[2] < n)) p[i >> 1][i % 2] = { tut: m[1] as Tut, nach: m[2] === 'h' ? -1 : +m[2] };
  });
  return p;
}
export const sterne = (n: number, striche: number) => { const [zwei, drei] = SCHWELLEN[n - 1]; return striche >= drei ? 3 : striche >= zwei ? 2 : 1; };
