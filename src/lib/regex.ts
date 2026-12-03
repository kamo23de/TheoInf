/**
 * Reguläre Ausdrücke in der Schreibweise des Skripts:
 *   Zeichen a, b, 0, 1 …   ε (oder "eps")   ∅
 *   r + s  (auch r | s)    rs    r*    r⁺ (auch r^+)   r?   ( … )
 * Bindungsstärke: * ⁺ ? vor Konkatenation vor +.
 * Übersetzung in einen ε-NDEA (Thompson-Konstruktion), der mit den
 * Funktionen aus automat.ts ausgewertet werden kann.
 */
import { tl } from './i18n';
import type { Maschine } from './automat';

export type Ast =
  | { t: 'zeichen'; c: string }
  | { t: 'eps' }
  | { t: 'leer' }
  | { t: 'oder'; l: Ast; r: Ast }
  | { t: 'folge'; l: Ast; r: Ast }
  | { t: 'stern'; x: Ast }
  | { t: 'plus'; x: Ast }
  | { t: 'opt'; x: Ast };

export class RegexFehler extends Error { constructor(msg: string, public pos: number) { super(msg); } }

export function parseRegex(eingabe: string): Ast {
  const s = eingabe.replace(/eps/g, 'ε').replace(/\^\+/g, '⁺').replace(/\^\*/g, '*').replace(/\s+/g, '');
  let i = 0;
  const spitze = () => s[i];
  function ausdruck(): Ast {
    let l = folge();
    while (spitze() === '+' || spitze() === '|') { i++; l = { t: 'oder', l, r: folge() }; }
    return l;
  }
  function folge(): Ast {
    let l: Ast | null = null;
    while (i < s.length && !'+|)'.includes(spitze())) {
      const r = postfix();
      l = l ? { t: 'folge', l, r } : r;
    }
    if (!l) throw new RegexFehler(i < s.length ? tl(`Vor „${spitze()}“ fehlt ein Ausdruck.`, `An expression is missing before “${spitze()}”.`) : tl('Der Ausdruck endet unerwartet.', 'The expression ends unexpectedly.'), i);
    return l;
  }
  function postfix(): Ast {
    let x = atom();
    for (;;) {
      if (spitze() === '*') { i++; x = { t: 'stern', x }; }
      else if (spitze() === '⁺') { i++; x = { t: 'plus', x }; }
      else if (spitze() === '?') { i++; x = { t: 'opt', x }; }
      else return x;
    }
  }
  function atom(): Ast {
    const c = spitze();
    if (c === '(') {
      i++;
      if (spitze() === ')') { i++; return { t: 'eps' }; }
      const x = ausdruck();
      if (spitze() !== ')') throw new RegexFehler(tl('Eine schließende Klammer „)“ fehlt.', 'A closing bracket “)” is missing.'), i);
      i++;
      return x;
    }
    if (c === 'ε') { i++; return { t: 'eps' }; }
    if (c === '∅') { i++; return { t: 'leer' }; }
    if (c === '*' || c === '⁺' || c === '?') throw new RegexFehler(tl(`„${c}“ braucht links einen Ausdruck.`, `“${c}” needs an expression on its left.`), i);
    if (c === ')') throw new RegexFehler(tl('Zu viele schließende Klammern.', 'Too many closing brackets.'), i);
    i++;
    return { t: 'zeichen', c };
  }
  if (!s.length) throw new RegexFehler(tl('Der Ausdruck ist leer. (Für das leere Wort schreibe ε.)', 'The expression is empty. (For the empty word write ε.)'), 0);
  const ast = ausdruck();
  if (i < s.length) throw new RegexFehler(tl(`Unerwartetes Zeichen „${s[i]}“.`, `Unexpected character “${s[i]}”.`), i);
  return ast;
}

/** Alphabetzeichen, die im Ausdruck vorkommen */
export function zeichen(ast: Ast, menge = new Set<string>()): Set<string> {
  if (ast.t === 'zeichen') menge.add(ast.c);
  else if ('x' in ast) zeichen(ast.x, menge);
  else if ('l' in ast) { zeichen(ast.l, menge); zeichen(ast.r, menge); }
  return menge;
}

/** Thompson-Konstruktion: liefert einen ε-NDEA mit genau einem Start- und einem Endzustand */
export function zuMaschine(ast: Ast, alphabet?: string[]): Maschine {
  let n = 0;
  const delta = new Map<string, [string, string][]>();
  const neu = () => { const q = 'z' + n++; delta.set(q, []); return q; };
  const kante = (p: string, w: string, q: string) => delta.get(p)!.push([w, q]);
  function baue(a: Ast): [string, string] {
    const s = neu(), f = neu();
    switch (a.t) {
      case 'zeichen': kante(s, a.c, f); break;
      case 'eps': kante(s, '', f); break;
      case 'leer': break;
      case 'oder': { const [s1, f1] = baue(a.l), [s2, f2] = baue(a.r); kante(s, '', s1); kante(s, '', s2); kante(f1, '', f); kante(f2, '', f); break; }
      case 'folge': { const [s1, f1] = baue(a.l), [s2, f2] = baue(a.r); kante(s, '', s1); kante(f1, '', s2); kante(f2, '', f); break; }
      case 'stern': { const [s1, f1] = baue(a.x); kante(s, '', s1); kante(s, '', f); kante(f1, '', s1); kante(f1, '', f); break; }
      case 'plus': { const [s1, f1] = baue(a.x); kante(s, '', s1); kante(f1, '', s1); kante(f1, '', f); break; }
      case 'opt': { const [s1, f1] = baue(a.x); kante(s, '', s1); kante(s, '', f); kante(f1, '', f); break; }
    }
    return [s, f];
  }
  const [s, f] = baue(ast);
  const alpha = alphabet ?? [...zeichen(ast)].sort();
  return { zustaende: [...delta.keys()], start: [s], final: new Set([f]), delta, alphabet: alpha };
}

/** Ausdruck mit vollständigen Klammern, zum Anzeigen der Struktur (Bindungsstärke) */
export function klammern(a: Ast): string {
  switch (a.t) {
    case 'zeichen': return a.c;
    case 'eps': return 'ε';
    case 'leer': return '∅';
    case 'oder': return `(${klammern(a.l)} + ${klammern(a.r)})`;
    case 'folge': return `(${klammern(a.l)}${klammern(a.r)})`;
    case 'stern': return `(${klammern(a.x)})*`;
    case 'plus': return `(${klammern(a.x)})⁺`;
    case 'opt': return `(${klammern(a.x)})?`;
  }
}
