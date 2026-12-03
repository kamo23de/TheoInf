// Kleine Grammatik-Engine für den Grammatik-Spielplatz.
// Symbole: Großbuchstabe mit optionalen Ziffern oder Index (X, X1, Z0, V_a, A') = Variable, jedes andere Zeichen = Terminal.
// ε schreibt man als „ε“, „eps“ oder lässt die rechte Seite leer.

import { tl } from './i18n';

export type Sym = string;
export type Regel = { l: Sym[]; r: Sym[] };
export type Grammatik = { V: Sym[]; T: Sym[]; R: Regel[]; S: Sym };

export const istVariable = (s: Sym) => /^[A-Z]/.test(s);

export function tokens(text: string): Sym[] {
  const t = text.replace(/ε|\beps\b/g, '').replace(/\s+/g, '');
  const out: Sym[] = [];
  for (let i = 0; i < t.length; ) {
    const m = /^[A-Z](_?\d+|_[a-z]|')?/.exec(t.slice(i));
    if (m) { out.push(/_\d/.test(m[0]) ? m[0].replace('_', '') : m[0]); i += m[0].length; }
    else { out.push(t[i]); i++; }
  }
  return out;
}

export function parse(text: string): Grammatik {
  const R: Regel[] = [];
  const zeilen = text.split(/\n|;/).map((z) => z.trim()).filter((z) => z && !z.startsWith('#'));
  zeilen.forEach((z, i) => {
    const m = /^(.*?)(->|→)(.*)$/.exec(z);
    if (!m) throw new Error(tl(`Zeile ${i + 1}: Es fehlt der Pfeil „->“.`, `Line ${i + 1}: the arrow “->” is missing.`));
    const l = tokens(m[1]);
    if (!l.length) throw new Error(tl(`Zeile ${i + 1}: Die linke Seite ist leer.`, `Line ${i + 1}: the left-hand side is empty.`));
    if (!l.some(istVariable)) throw new Error(tl(`Zeile ${i + 1}: Die linke Seite muss mindestens eine Variable (Großbuchstabe) enthalten.`, `Line ${i + 1}: the left-hand side must contain at least one variable (capital letter).`));
    for (const alt of m[3].split('|')) R.push({ l, r: tokens(alt) });
  });
  if (!R.length) throw new Error(tl('Bitte mindestens eine Regel eingeben, z. B. S -> aSb | ε', 'Please enter at least one rule, e.g. S -> aSb | ε'));
  const V = new Set<Sym>(), T = new Set<Sym>();
  for (const { l, r } of R) for (const s of [...l, ...r]) (istVariable(s) ? V : T).add(s);
  return { V: [...V], T: [...T], R, S: R[0].l.find(istVariable)! };
}

export const zeige = (w: Sym[]) => (w.length ? w.join('') : 'ε');
export const regelText = (r: Regel) => `${zeige(r.l)} → ${zeige(r.r)}`;

/** Chomsky-Typ nach der modifizierten Definition (S → ε erlaubt, wenn S rechts nicht vorkommt). */
export function typ(g: Grammatik): { stufe: 0 | 1 | 2 | 3; name: string; gruende: string[] } {
  const sRechts = g.R.some((r) => r.r.includes(g.S));
  const epsOk = (r: Regel) => r.l.length === 1 && r.l[0] === g.S && r.r.length === 0 && !sRechts;
  const gruende: string[] = [];
  const kf = g.R.every((r) => r.l.length === 1 && istVariable(r.l[0]));
  const rl = kf && g.R.every((r) => {
    const v = r.r.filter(istVariable);
    if (v.length === 0) return true;
    return v.length === 1 && istVariable(r.r[r.r.length - 1]) && r.r.length >= 2;
  });
  if (rl) return { stufe: 3, name: tl('rechtslinear (Typ 3)', 'right-linear (type 3)'), gruende };
  if (kf) {
    const b = g.R.find((r) => { const v = r.r.filter(istVariable); return !(v.length === 0 || (v.length === 1 && istVariable(r.r[r.r.length - 1]) && r.r.length >= 2)); });
    if (b) gruende.push(tl(`${regelText(b)} ist nicht rechtslinear.`, `${regelText(b)} is not right-linear.`));
    return { stufe: 2, name: tl('kontextfrei (Typ 2)', 'context-free (type 2)'), gruende };
  }
  const nkf = g.R.find((r) => !(r.l.length === 1 && istVariable(r.l[0])));
  if (nkf) gruende.push(tl(`${regelText(nkf)} ist nicht kontextfrei (links steht nicht genau eine Variable).`, `${regelText(nkf)} is not context-free (the left-hand side is not exactly one variable).`));
  const ks = (r: Regel) => {
    for (let i = 0; i < r.l.length; i++) {
      if (!istVariable(r.l[i])) continue;
      const u = r.l.slice(0, i), v = r.l.slice(i + 1);
      if (r.r.length >= u.length + v.length + 1 &&
          u.every((s, k) => r.r[k] === s) && v.every((s, k) => r.r[r.r.length - v.length + k] === s)) return true;
    }
    return false;
  };
  if (g.R.every((r) => ks(r) || epsOk(r))) return { stufe: 1, name: tl('kontextsensitiv (Typ 1)', 'context-sensitive (type 1)'), gruende };
  const nks = g.R.find((r) => !(ks(r) || epsOk(r)))!;
  if (g.R.every((r) => r.l.length <= r.r.length || epsOk(r))) {
    gruende.push(tl(`${regelText(nks)} ist nicht kontextsensitiv, aber keine Regel verkürzt das Wort.`, `${regelText(nks)} is not context-sensitive, but no rule shortens the word.`));
    return { stufe: 1, name: tl('beschränkt (erzeugt eine Typ-1-Sprache)', 'monotone / non-contracting (generates a type-1 language)'), gruende };
  }
  const kurz = g.R.find((r) => !(r.l.length <= r.r.length || epsOk(r)))!;
  gruende.push(tl(`${regelText(kurz)} verkürzt das Wort.`, `${regelText(kurz)} shortens the word.`));
  return { stufe: 0, name: tl('unbeschränkt (Typ 0)', 'unrestricted (type 0)'), gruende };
}

export type Schritt = { regel: number; pos: number; ergebnis: Sym[] };

/** Alle Möglichkeiten, auf die Satzform w genau eine Regel anzuwenden. */
export function schritte(g: Grammatik, w: Sym[]): Schritt[] {
  const out: Schritt[] = [];
  g.R.forEach((r, ri) => {
    for (let p = 0; p + r.l.length <= w.length; p++) {
      if (r.l.every((s, k) => w[p + k] === s)) out.push({ regel: ri, pos: p, ergebnis: [...w.slice(0, p), ...r.r, ...w.slice(p + r.l.length)] });
    }
  });
  return out;
}

const monoton = (g: Grammatik) => {
  const sRechts = g.R.some((r) => r.r.includes(g.S));
  return g.R.every((r) => r.l.length <= r.r.length || (!sRechts && r.r.length === 0 && r.l.length === 1 && r.l[0] === g.S));
};
const terminalTreu = (g: Grammatik) => g.R.every((r) => r.r.filter((s) => !istVariable(s)).length >= r.l.filter((s) => !istVariable(s)).length);

/**
 * Breitensuche über Satzformen. Liefert alle terminalen Wörter bis Länge n und (falls ziel gesetzt) eine Ableitung.
 * vollstaendig = true heißt: Das Ergebnis ist garantiert vollständig (die Suche wurde nicht abgebrochen
 * und die Schranken sind für diese Grammatik exakt).
 */
export function suche(g: Grammatik, n: number, ziel?: Sym[], limit = 40000) {
  const mon = monoton(g), tt = terminalTreu(g);
  // Für kontextfreie Grammatiken genügen Linksableitungen, das verkleinert den Suchraum enorm.
  const kf = g.R.every((r) => r.l.length === 1 && istVariable(r.l[0]));
  const maxLen = mon ? Math.max(n, 1) : 2 * n + 6;
  const start = [g.S];
  const key = (w: Sym[]) => w.join('\u0001');
  const vor = new Map<string, string | null>([[key(start), null]]);
  const form = new Map<string, Sym[]>([[key(start), start]]);
  const woerter = new Map<string, Sym[]>();
  let queue = [start], abgebrochen = false, gefunden: Sym[][] | null = null;
  const zielKey = ziel ? key(ziel) : '';
  outer: while (queue.length) {
    const next: Sym[][] = [];
    for (const w of queue) {
      const links = w.findIndex(istVariable);
      for (const s of schritte(g, w)) {
        if (kf && s.pos !== links) continue;
        const e = s.ergebnis, k = key(e);
        if (vor.has(k)) continue;
        if (kf && ziel) {
          const v = e.findIndex(istVariable), pre = v < 0 ? e : e.slice(0, v);
          if (pre.length > ziel.length || pre.some((x, i) => ziel[i] !== x)) continue;
        }
        if (e.length > maxLen) continue;
        if (tt && e.filter((x) => !istVariable(x)).length > n) continue;
        vor.set(k, key(w)); form.set(k, e);
        if (vor.size > limit) { abgebrochen = true; break outer; }
        if (!e.some(istVariable)) {
          if (e.length <= n) woerter.set(k, e);
          if (ziel && k === zielKey) {
            const pfad: Sym[][] = [];
            for (let c: string | null = k; c !== null; c = vor.get(c)!) pfad.unshift(form.get(c)!);
            gefunden = pfad; break outer;
          }
        } else next.push(e);
      }
    }
    queue = next;
  }
  const liste = [...woerter.values()].sort((a, b) => a.length - b.length || zeige(a).localeCompare(zeige(b)));
  return { woerter: liste, ableitung: gefunden, abgebrochen, exakt: mon && tt && !abgebrochen };
}
