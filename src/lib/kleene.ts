/**
 * Satz von Kleene in beide Richtungen, als Schrittfolgen für die Animationen.
 *  1. bausteine(): regulärer Ausdruck → ε-NDEA mit den Konstruktionen aus dem Skript
 *     (Abschluss unter Vereinigung, Konkatenation und Kleene-Stern), Baustein für Baustein.
 *  2. kleeneTabellen(): Automat → regulärer Ausdruck über die Mengen R_{i,j}^k, mit Vereinfachung.
 */
import { tl } from './i18n';
import type { Ast } from './regex';
import type { Maschine } from './automat';

/* ====================== 1. Ausdruck → Automat ====================== */

export interface BZustand { id: string; x: number; y: number }
export interface BKante { von: string; nach: string; w: string }
export interface Baustein {
  zustaende: BZustand[]; kanten: BKante[]; start: string[]; final: string[]; breite: number; hoehe: number;
}
export interface BSchritt {
  knoten: Ast;            // Teilausdruck, für den gebaut wurde
  text: string;           // Erklärung des Schritts
  b: Baustein;            // Automat für diesen Teilausdruck
  neuZ: string[];         // in diesem Schritt neue Zustände
  neuK: BKante[];         // in diesem Schritt neue Kanten
}

const PREC: Record<string, number> = { oder: 1, folge: 2, stern: 3, plus: 3, opt: 3, zeichen: 4, eps: 4, leer: 4 };
/** Ausdruck mit möglichst wenigen Klammern; der Teilausdruck `mark` wird mit <mark> umschlossen (HTML). */
export function zeigeAst(a: Ast, mark?: Ast, html = false): string {
  const p = (x: Ast, min: number) => { const s = zeigeAst(x, mark, html); return PREC[x.t] < min ? `(${s})` : s; };
  let s: string;
  switch (a.t) {
    case 'zeichen': s = a.c; break;
    case 'eps': s = 'ε'; break;
    case 'leer': s = '∅'; break;
    case 'oder': s = `${p(a.l, 1)} + ${p(a.r, 1)}`; break;
    case 'folge': s = `${p(a.l, 2)}${p(a.r, 2)}`; break;
    case 'stern': s = `${p(a.x, 4)}*`; break;
    case 'plus': s = `${p(a.x, 4)}⁺`; break;
    case 'opt': s = `${p(a.x, 4)}?`; break;
  }
  return html && a === mark ? `<mark>${s}</mark>` : s;
}

export function bausteine(ast: Ast): BSchritt[] {
  let n = 0;
  const neu = () => `q${n++}`;
  const schritte: BSchritt[] = [];
  const verschiebe = (b: Baustein, dx: number, dy: number): BZustand[] => b.zustaende.map((z) => ({ ...z, x: z.x + dx, y: z.y + dy }));
  const kurz = (x: Ast) => zeigeAst(x);
  function baue(a: Ast): Baustein {
    let b: Baustein, neuZ: string[] = [], neuK: BKante[] = [], text = '';
    switch (a.t) {
      case 'zeichen': {
        const s = neu(), f = neu();
        neuZ = [s, f]; neuK = [{ von: s, nach: f, w: a.c }];
        b = { zustaende: [{ id: s, x: 0, y: 0 }, { id: f, x: 1, y: 0 }], kanten: neuK, start: [s], final: [f], breite: 2, hoehe: 1 };
        text = tl(`Induktionsanfang: Für das Zeichen <code>${a.c}</code> reichen zwei Zustände und ein Pfeil.`, `Base case: for the symbol <code>${a.c}</code> two states and one arrow suffice.`);
        break;
      }
      case 'eps': {
        const s = neu(); neuZ = [s];
        b = { zustaende: [{ id: s, x: 0, y: 0 }], kanten: [], start: [s], final: [s], breite: 1, hoehe: 1 };
        text = tl('Induktionsanfang: Für ε genügt ein Zustand, der zugleich Start und Ziel ist.', 'Base case: for ε one state suffices that is both start and accepting state.');
        break;
      }
      case 'leer': {
        const s = neu(); neuZ = [s];
        b = { zustaende: [{ id: s, x: 0, y: 0 }], kanten: [], start: [s], final: [], breite: 1, hoehe: 1 };
        text = tl('Induktionsanfang: Für ∅ ein Startzustand ohne Endzustand. Dieser Automat akzeptiert nichts.', 'Base case: for ∅ a start state without an accepting state. This automaton accepts nothing.');
        break;
      }
      case 'oder': {
        const A = baue(a.l), B = baue(a.r);
        const s = neu(); neuZ = [s];
        const h = A.hoehe + B.hoehe;
        neuK = [...A.start, ...B.start].map((q) => ({ von: s, nach: q, w: '' }));
        b = {
          zustaende: [{ id: s, x: 0, y: (h - 1) / 2 }, ...verschiebe(A, 1, 0), ...verschiebe(B, 1, A.hoehe)],
          kanten: [...A.kanten, ...B.kanten, ...neuK], start: [s], final: [...A.final, ...B.final],
          breite: 1 + Math.max(A.breite, B.breite), hoehe: h,
        };
        text = tl(`Vereinigung <code>${kurz(a.l)}</code> + <code>${kurz(a.r)}</code>: Beide Automaten nebeneinander legen. Ein neuer Startzustand springt per ε in einen der beiden alten Startzustände. Die Endzustände bleiben, wie sie sind.`, `Union <code>${kurz(a.l)}</code> + <code>${kurz(a.r)}</code>: put both automata side by side. A new start state jumps via ε into one of the two old start states. The accepting states stay as they are.`);
        break;
      }
      case 'folge': {
        const A = baue(a.l), B = baue(a.r);
        neuK = A.final.flatMap((f) => B.start.map((s) => ({ von: f, nach: s, w: '' })));
        const h = Math.max(A.hoehe, B.hoehe);
        b = {
          zustaende: [...verschiebe(A, 0, (h - A.hoehe) / 2), ...verschiebe(B, A.breite, (h - B.hoehe) / 2)],
          kanten: [...A.kanten, ...B.kanten, ...neuK], start: A.start, final: B.final, breite: A.breite + B.breite, hoehe: h,
        };
        text = tl(`Konkatenation <code>${kurz(a.l)}</code> · <code>${kurz(a.r)}</code>: Die Automaten hintereinander hängen. Von den Endzuständen des ersten führt eine ε-Kante zum Start des zweiten. Die alten Endzustände des ersten sind danach <strong>nicht mehr</strong> final.`, `Concatenation <code>${kurz(a.l)}</code> · <code>${kurz(a.r)}</code>: chain the automata. From the accepting states of the first an ε-edge leads to the start of the second. The old accepting states of the first are then <strong>no longer</strong> accepting.`);
        break;
      }
      case 'stern': case 'plus': {
        const A = baue(a.x);
        neuK = A.final.flatMap((f) => A.start.map((s) => ({ von: f, nach: s, w: '' })));
        const zus = [...A.zustaende];
        let start = A.start, final = A.final, hoehe = A.hoehe;
        if (a.t === 'stern') {
          const e = neu(); neuZ = [e];
          zus.push({ id: e, x: 0, y: A.hoehe });
          start = [...A.start, e]; final = [...A.final, e]; hoehe = A.hoehe + 1;
        }
        b = { zustaende: zus, kanten: [...A.kanten, ...neuK], start, final, breite: A.breite, hoehe };
        text = a.t === 'stern'
          ? tl(`Kleene-Stern <code>${kurz(a)}</code>: Von jedem Endzustand eine ε-Kante zurück zum Start, so kann man beliebig oft wiederholen. Für „keinmal“ kommt ein neuer Zustand dazu, der zugleich Start und Ziel ist (er akzeptiert ε).`, `Kleene star <code>${kurz(a)}</code>: from every accepting state an ε-edge back to the start, so you can repeat as often as you like. For “zero times” a new state is added that is both start and accepting (it accepts ε).`)
          : tl(`<code>${kurz(a)}</code> (mindestens einmal): Von jedem Endzustand eine ε-Kante zurück zum Start.`, `<code>${kurz(a)}</code> (at least once): from every accepting state an ε-edge back to the start.`);
        break;
      }
      case 'opt': {
        const A = baue(a.x);
        const e = neu(); neuZ = [e];
        b = { zustaende: [...A.zustaende, { id: e, x: 0, y: A.hoehe }], kanten: A.kanten, start: [...A.start, e], final: [...A.final, e], breite: A.breite, hoehe: A.hoehe + 1 };
        text = tl(`<code>${kurz(a)}</code> (höchstens einmal): wie <code>${kurz(a.x)}</code> + ε, also ein zusätzlicher Zustand, der Start und Ziel ist.`, `<code>${kurz(a)}</code> (at most once): like <code>${kurz(a.x)}</code> + ε, i.e. an additional state that is both start and accepting.`);
        break;
      }
    }
    schritte.push({ knoten: a, text, b: b!, neuZ, neuK });
    return b!;
  }
  baue(ast);
  return schritte;
}

/** Kurzschreibweise (automat.ts) für einen Baustein; neue Teile orange. */
export function bausteinDsl(s: BSchritt, dx = 95, dy = 80): { zustaende: string; kanten: string } {
  const { b } = s;
  const zu = b.zustaende.map((z) => {
    const fl = [b.start.includes(z.id) ? 's' : '', b.final.includes(z.id) ? 'e' : '', s.neuZ.includes(z.id) ? 'neu' : ''].filter(Boolean).join(' ');
    return `${z.id}|q_${z.id.slice(1)}@${Math.round(60 + z.x * dx)},${Math.round(50 + z.y * dy)} ${fl}`;
  }).join('; ');
  const ka = b.kanten.map((k) => {
    const neuK = s.neuK.includes(k);
    const von = b.zustaende.find((z) => z.id === k.von)!, nach = b.zustaende.find((z) => z.id === k.nach)!;
    // Rückkanten als Bogen: nach oben, oder nach unten, wenn sie von weiter unten kommen
    const ruck = von.x >= nach.x && k.von !== k.nach;
    const bend = von.y > nach.y ? -0.35 : 0.35;
    const opts = [neuK ? 'neu' : '', ruck ? `bend=${bend}` : ''].filter(Boolean).join(' ');
    return `${k.von} >${k.w || 'eps'}> ${k.nach}${opts ? ' | ' + opts : ''}`;
  }).join('; ');
  return { zustaende: zu, kanten: ka };
}

/* ====================== 2. Automat → Ausdruck ====================== */

export type R =
  | { t: 'leer' } | { t: 'eps' } | { t: 'z'; c: string }
  | { t: 'oder'; xs: R[] } | { t: 'folge'; xs: R[] } | { t: 'stern'; x: R };

export const LEER: R = { t: 'leer' };
export const EPSR: R = { t: 'eps' };
const RP: Record<string, number> = { oder: 1, folge: 2, stern: 3, z: 4, eps: 4, leer: 4 };
export function zeigeR(r: R): string {
  const p = (x: R, min: number) => (RP[x.t] < min ? `(${zeigeR(x)})` : zeigeR(x));
  switch (r.t) {
    case 'leer': return '∅';
    case 'eps': return 'ε';
    case 'z': return r.c;
    case 'oder': return r.xs.map((x) => p(x, 1)).join(' + ');
    case 'folge': return r.xs.map((x) => p(x, 2)).join('');
    case 'stern': return `${p(r.x, 4)}*`;
  }
}
const gleich = (a: R, b: R) => zeigeR(a) === zeigeR(b);

export function oder(...roh: R[]): R {
  let xs: R[] = [];
  for (const x of roh) { if (x.t === 'oder') xs.push(...x.xs); else if (x.t !== 'leer') xs.push(x); }
  xs = xs.filter((x, i) => xs.findIndex((y) => gleich(x, y)) === i);
  const sterne = xs.filter((x): x is { t: 'stern'; x: R } => x.t === 'stern');
  // ε und x sind in x* schon enthalten
  const inStern = (s: { x: R }, x: R) => gleich(s.x, x) || (s.x.t === 'oder' && s.x.xs.some((y) => gleich(y, x)));
  if (sterne.length) xs = xs.filter((x) => !(x.t === 'eps' || sterne.some((s) => inStern(s, x))));
  // xx* bzw. x*x ist in x* schon enthalten
  xs = xs.filter((x) => !(x.t === 'folge' && x.xs.length === 2 && sterne.some((s) =>
    (gleich(x.xs[0], s.x) && gleich(x.xs[1], s)) || (gleich(x.xs[1], s.x) && gleich(x.xs[0], s)))));
  // x ist in y*x und in xy* schon enthalten
  const rest = (f: R[]) => (f.length === 0 ? EPSR : f.length === 1 ? f[0] : ({ t: 'folge', xs: f } as R));
  xs = xs.filter((x) => !xs.some((y) => y !== x && y.t === 'folge' && (
    (y.xs[0].t === 'stern' && gleich(rest(y.xs.slice(1)), x)) || (y.xs[y.xs.length - 1].t === 'stern' && gleich(rest(y.xs.slice(0, -1)), x)))));
  if (!xs.length) return LEER;
  return xs.length === 1 ? xs[0] : { t: 'oder', xs };
}
const ohneEps = (x: R): R | null => (x.t === 'oder' && x.xs.some((y) => y.t === 'eps') ? oder(...x.xs.filter((y) => y.t !== 'eps')) : null);
export function stern(x: R): R {
  if (x.t === 'leer' || x.t === 'eps') return EPSR;
  if (x.t === 'stern') return x;
  const o = ohneEps(x);
  if (o) return stern(o);
  if (x.t === 'oder') { // (a* + b)* = (a + b)*
    const inner = x.xs.map((y) => (y.t === 'stern' ? y.x : y));
    if (inner.some((y, i) => y !== x.xs[i])) return stern(oder(...inner));
  }
  return { t: 'stern', x };
}
export function folge(...roh: R[]): R {
  const xs: R[] = [];
  for (const x of roh) {
    if (x.t === 'leer') return LEER;
    if (x.t === 'eps') continue;
    for (const y of x.t === 'folge' ? x.xs : [x]) {
      const l = xs[xs.length - 1];
      if (l) {
        // x* x* = x*,  x* (ε + x) = x*,  (ε + x) x* = x*,  x* x? …
        if (l.t === 'stern' && gleich(l, y)) continue;
        if (l.t === 'stern' && ohneEps(y) && gleich(ohneEps(y)!, l.x)) continue;
        if (y.t === 'stern' && ohneEps(l) && gleich(ohneEps(l)!, y.x)) { xs[xs.length - 1] = y; continue; }
      }
      xs.push(y);
    }
  }
  if (!xs.length) return EPSR;
  return xs.length === 1 ? xs[0] : { t: 'folge', xs };
}
const wortR = (w: string): R => (w === '' ? EPSR : folge(...[...w].map((c) => ({ t: 'z', c }) as R)));

export interface KleeneErgebnis {
  zustaende: string[];                // q_1 … q_n in dieser Reihenfolge
  stufen: R[][][];                    // stufen[k][i][j] = r_{i+1,j+1}^k
  start: number[]; final: number[];
  ergebnis: R;
}
export function kleeneTabellen(m: Maschine): KleeneErgebnis {
  const Z = m.zustaende, n = Z.length;
  const R0: R[][] = Z.map((p, i) => Z.map((q, j) => oder(
    ...(i === j ? [EPSR] : []),
    ...(m.delta.get(p) ?? []).filter(([, z]) => z === q).map(([w]) => wortR(w)),
  )));
  const stufen = [R0];
  for (let k = 0; k < n; k++) {
    const V = stufen[k];
    stufen.push(Z.map((_, i) => Z.map((_, j) => oder(V[i][j], folge(V[i][k], stern(V[k][k]), V[k][j])))));
  }
  const start = m.start.map((q) => Z.indexOf(q)), final = [...m.final].map((q) => Z.indexOf(q)).sort((a, b) => a - b);
  const ergebnis = oder(...start.flatMap((s) => final.map((f) => stufen[n][s][f])));
  return { zustaende: Z, stufen, start, final, ergebnis };
}
