// Prüf-Engine für Lösungsvorschläge der Studierenden.
// Grundsatz: Hier liegt keine Musterlösung. Geprüft wird gegen die Aufgabenstellung selbst
// (eine Eigenschaft der gesuchten Sprache, eine gegebene Grammatik, eine Rechenregel).
// Die einzelnen Aufgaben sind in aufgaben.ts beschrieben.

import { tl } from './i18n';
import { istVariable, parse, schritte, suche, tokens, typ, zeige, type Grammatik, type Sym } from './grammatik';
import { lies as liesPda, suche as suchePda, type PDA } from './keller';

export type Meldung = { art: 'ok' | 'fehler' | 'hinweis' | 'info'; text: string };
// In Meldungstexten wird «…» als Code (Wort, Satzform) dargestellt.

const ok = (text: string): Meldung => ({ art: 'ok', text });
const fehler = (text: string): Meldung => ({ art: 'fehler', text });
const hinweis = (text: string): Meldung => ({ art: 'hinweis', text });
const info = (text: string): Meldung => ({ art: 'info', text });
const w_ = (w: string) => `«${w === '' ? 'ε' : w}»`;
const gleich = (a: Sym[], b: Sym[]) => a.length === b.length && a.every((s, i) => s === b[i]);

/** Alle Wörter über dem Alphabet bis Länge n, kürzeste zuerst. */
export function alleWoerter(alphabet: string[], n: number): string[] {
  const out = [''];
  let schicht = [''];
  for (let l = 1; l <= n; l++) {
    const neu: string[] = [];
    for (const w of schicht) for (const a of alphabet) neu.push(w + a);
    out.push(...neu);
    schicht = neu;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Wortproblem für kontextfreie Grammatiken (Earley-Verfahren, auch mit ε-Regeln)
// ---------------------------------------------------------------------------

export const istKontextfrei = (g: Grammatik) => g.R.every((r) => r.l.length === 1 && istVariable(r.l[0]));

export function erkennt(g: Grammatik, w: Sym[]): boolean {
  const R = g.R;
  const nullbar = new Set<Sym>();
  for (let neu = true; neu; ) {
    neu = false;
    for (const r of R) if (!nullbar.has(r.l[0]) && r.r.every((s) => nullbar.has(s))) { nullbar.add(r.l[0]); neu = true; }
  }
  type Item = [number, number, number]; // Regel, Punkt, Ursprung
  const mengen: { liste: Item[]; da: Set<string> }[] = Array.from({ length: w.length + 1 }, () => ({ liste: [], da: new Set() }));
  const add = (i: number, it: Item) => {
    const k = it.join(',');
    if (!mengen[i].da.has(k)) { mengen[i].da.add(k); mengen[i].liste.push(it); }
  };
  R.forEach((r, ri) => { if (r.l[0] === g.S) add(0, [ri, 0, 0]); });
  for (let i = 0; i <= w.length; i++) {
    const m = mengen[i];
    for (let j = 0; j < m.liste.length; j++) {
      const [ri, p, u] = m.liste[j];
      const nx = R[ri].r[p];
      if (nx === undefined) {
        const A = R[ri].l[0];
        for (const [rj, pj, uj] of mengen[u].liste) if (R[rj].r[pj] === A) add(i, [rj, pj + 1, uj]);
      } else if (istVariable(nx)) {
        R.forEach((r, rk) => { if (r.l[0] === nx) add(i, [rk, 0, i]); });
        if (nullbar.has(nx)) add(i, [ri, p + 1, u]);
      } else if (i < w.length && w[i] === nx) add(i + 1, [ri, p + 1, u]);
    }
  }
  return mengen[w.length].liste.some(([ri, p, u]) => u === 0 && R[ri].l[0] === g.S && p === R[ri].r.length);
}

/** true/false, oder null wenn es (bei Typ-0/1-Grammatiken) nicht sicher entschieden werden konnte. */
export function erzeugt(g: Grammatik, w: Sym[]): boolean | null {
  if (istKontextfrei(g)) return erkennt(g, w);
  const r = suche(g, w.length, w, 30000);
  if (r.ableitung) return true;
  return r.exakt ? false : null;
}

/** Zufällige Linksableitungen, um auch längere Wörter einer Grammatik zu sehen. */
export function zufallsWoerter(g: Grammatik, anzahl: number, maxLaenge: number, zufall = Math.random): string[] {
  const out = new Set<string>();
  for (let v = 0; v < anzahl * 4 && out.size < anzahl; v++) {
    let w: Sym[] = [g.S];
    for (let s = 0; s < 60 && w.some(istVariable); s++) {
      const links = w.findIndex(istVariable);
      const st = schritte(g, w).filter((x) => !istKontextfrei(g) || x.pos === links);
      if (!st.length) break;
      const kurz = st.filter((x) => x.ergebnis.filter(istVariable).length < w.filter(istVariable).length);
      const pool = w.length > maxLaenge / 2 && kurz.length && zufall() < 0.8 ? kurz : st;
      w = pool[Math.floor(zufall() * pool.length)].ergebnis;
      if (w.filter((x) => !istVariable(x)).length > maxLaenge) break;
    }
    if (!w.some(istVariable) && w.length <= maxLaenge) out.add(w.join(''));
  }
  return [...out];
}

// ---------------------------------------------------------------------------
// Grammatik der Studierenden mit der gesuchten Sprache vergleichen
// ---------------------------------------------------------------------------

export type GrammatikSpec = {
  /** erlaubte Terminale (je ein Zeichen) */
  alphabet: string[];
  /** Gehört w zur gesuchten Sprache? (aus der Aufgabenstellung, keine Musterlösung) */
  gehoert: (w: string) => boolean;
  /** Warum gehört w nicht dazu? */
  grund?: (w: string) => string;
  /** Wörter, bei denen beides in Ordnung ist (z. B. Zahlen mit führender Null). */
  egal?: (w: string) => boolean;
  /** Erwähnenswert, wenn die Grammatik ein solches Wort erzeugt (z. B. führende Nullen) */
  hinweis?: (w: string) => string | null;
  /** Bis zu dieser Länge werden alle Wörter verglichen (nur bei kleinen Alphabeten sinnvoll). */
  bisLaenge?: number;
  /** Bei großen Alphabeten: Wörter, die erzeugt bzw. nicht erzeugt werden müssen, plus Stichproben. */
  positiv?: string[];
  negativ?: string[];
  stichprobe?: { anzahl: number; maxLaenge: number };
  /** Verlangter Typ (3 = rechtslinear). Wird als Hinweis gemeldet, nicht als Fehler. */
  zielTyp?: { stufe: 0 | 1 | 2 | 3; text: string };
};

export function pruefeGrammatik(text: string, spec: GrammatikSpec): { g: Grammatik | null; meldungen: Meldung[] } {
  let g: Grammatik;
  try { g = parse(text); } catch (e) { return { g: null, meldungen: [fehler((e as Error).message)] }; }
  const m: Meldung[] = [];
  const fremd = g.T.filter((t) => !spec.alphabet.includes(t));
  if (fremd.length) {
    return { g, meldungen: [fehler(tl(`Die Grammatik enthält die Terminale ${fremd.map(w_).join(', ')}, die nicht zum Alphabet {${spec.alphabet.join(', ')}} gehören. Variablen schreibt man mit Großbuchstaben (auch mit Ziffer, z. B. «Z1»).`, `The grammar contains the terminals ${fremd.map(w_).join(', ')}, which do not belong to the alphabet {${spec.alphabet.join(', ')}}. Variables are written with capital letters (also with a digit, e.g. «Z1»).`))] };
  }
  const t = typ(g);
  m.push(info(tl(`Deine Grammatik ist ${t.name}.`, `Your grammar is ${t.name}.`) + (t.gruende.length ? ' ' + t.gruende.join(' ') : '')));
  if (spec.zielTyp && t.stufe < spec.zielTyp.stufe) m.push(hinweis(spec.zielTyp.text));

  const zuViel: string[] = [], zuWenig: string[] = [], bemerkt: string[] = [];
  let geprueft = 0, unsicher = 0;
  const pruefe = (w: string, erz: boolean | null) => {
    geprueft++;
    if (erz === null) { unsicher++; return; }
    if (spec.egal?.(w)) { if (erz && spec.hinweis?.(w)) bemerkt.push(w); return; }
    const soll = spec.gehoert(w);
    if (erz && !soll) zuViel.push(w);
    else if (!erz && soll) zuWenig.push(w);
    else if (erz && spec.hinweis?.(w)) bemerkt.push(w);
  };
  const tok = (w: string) => tokens(w);

  if (spec.bisLaenge !== undefined) {
    if (istKontextfrei(g)) for (const w of alleWoerter(spec.alphabet, spec.bisLaenge)) pruefe(w, erkennt(g, tok(w)));
    else {
      const r = suche(g, spec.bisLaenge, undefined, 60000);
      const erz = new Set(r.woerter.map((x) => x.join('')));
      for (const w of alleWoerter(spec.alphabet, spec.bisLaenge)) pruefe(w, erz.has(w) ? true : r.exakt ? false : null);
    }
  }
  const schon = new Set<string>();
  const einzeln = (w: string) => { if (!schon.has(w)) { schon.add(w); pruefe(w, erzeugt(g, tok(w))); } };
  spec.positiv?.forEach(einzeln);
  spec.negativ?.forEach(einzeln);
  if (spec.stichprobe) {
    const bfs = suche(g, Math.min(4, spec.stichprobe.maxLaenge), undefined, 20000).woerter.map((x) => x.join(''));
    for (const w of [...bfs, ...zufallsWoerter(g, spec.stichprobe.anzahl, spec.stichprobe.maxLaenge)]) {
      if (!schon.has(w)) { schon.add(w); pruefe(w, true); }
    }
  }

  const kurz = (a: string[]) => [...new Set(a)].sort((x, y) => x.length - y.length || x.localeCompare(y)).slice(0, 3);
  for (const w of kurz(zuViel)) m.push(fehler(tl(`Deine Grammatik erzeugt ${w_(w)}, das gehört aber nicht zur gesuchten Sprache`, `Your grammar generates ${w_(w)}, but it does not belong to the required language`) + (spec.grund ? ': ' + spec.grund(w) : '.')));
  if (zuViel.length > 3) m.push(fehler(tl(`… und ${zuViel.length - 3} weitere solche Wörter.`, `… and ${zuViel.length - 3} more such words.`)));
  for (const w of kurz(zuWenig)) m.push(fehler(tl(`${w_(w)} gehört zur gesuchten Sprache, deine Grammatik erzeugt es aber nicht.`, `${w_(w)} belongs to the required language, but your grammar does not generate it.`)));
  if (zuWenig.length > 3) m.push(fehler(tl(`… und ${zuWenig.length - 3} weitere fehlende Wörter.`, `… and ${zuWenig.length - 3} more missing words.`)));
  for (const w of kurz(bemerkt).slice(0, 1)) m.push(hinweis(spec.hinweis!(w)!));
  if (!zuViel.length && !zuWenig.length) {
    const n = geprueft - (spec.positiv?.length ?? 0) - (spec.negativ?.length ?? 0);
    const weitere = spec.bisLaenge !== undefined && (spec.positiv || spec.negativ);
    const umfang = spec.bisLaenge !== undefined ? tl(`alle ${n} Wörter bis Länge ${spec.bisLaenge}`, `all ${n} words up to length ${spec.bisLaenge}`) : tl(`${geprueft} Testwörter`, `${geprueft} test words`);
    m.push(ok(tl(`Kein Gegenbeispiel gefunden: Geprüft wurden ${umfang}${weitere ? ' und weitere Testwörter' : ''}. Das ist ein gutes Zeichen, aber noch kein Beweis. Den Nachweis L(G) = L führst du selbst.`,
      `No counterexample found: checked ${umfang}${weitere ? ' and further test words' : ''}. That is a good sign, but not yet a proof. You have to show L(G) = L yourself.`)));
    if (unsicher) m.push(hinweis(tl(`Bei ${unsicher} Wörtern konnte die Suche nicht sicher entscheiden, weil deine Grammatik Wörter auch verkürzen kann.`, `For ${unsicher} words the search could not decide reliably, because your grammar can also shorten words.`)));
  }
  return { g, meldungen: m };
}

// ---------------------------------------------------------------------------
// Ableitungen Schritt für Schritt prüfen
// ---------------------------------------------------------------------------

/** Text wie „S ⇒ aSb ⇒ ab“ oder eine Satzform pro Zeile. */
export function leseAbleitung(text: string): Sym[][] {
  return text.split(/⇒|=>|->|→|\n/).map((z) => z.trim()).filter((z) => z !== '').map(tokens);
}

export function pruefeAbleitung(g: Grammatik, text: string, ziel: string): Meldung[] {
  const kette = leseAbleitung(text);
  if (!kette.length) return [hinweis(tl('Schreib die Ableitung als Folge von Satzformen, getrennt durch ⇒ (oder =>) oder eine pro Zeile.', 'Write the derivation as a sequence of sentential forms, separated by ⇒ (or =>) or one per line.'))];
  if (!gleich(kette[0], [g.S])) kette.unshift([g.S]);
  for (let i = 1; i < kette.length; i++) {
    const a = kette[i - 1], b = kette[i];
    if (schritte(g, a).some((s) => gleich(s.ergebnis, b))) continue;
    // Mehrere Schritte auf einmal?
    let ebene = [a];
    const da = new Set([a.join('\u0001')]);
    for (let tiefe = 2; tiefe <= 4; tiefe++) {
      const neu: Sym[][] = [];
      for (const x of ebene) for (const s of schritte(g, x)) {
        const k = s.ergebnis.join('\u0001');
        if (da.has(k) || s.ergebnis.length > b.length + 4) continue;
        da.add(k); neu.push(s.ergebnis);
        if (gleich(s.ergebnis, b)) return [fehler(tl(`Schritt ${i}: Von ${w_(zeige(a))} nach ${w_(zeige(b))} kommt man nicht mit einer einzigen Regel, sondern erst mit ${tiefe} Regelanwendungen. Schreib jeden Schritt einzeln auf.`, `Step ${i}: you cannot get from ${w_(zeige(a))} to ${w_(zeige(b))} with a single rule, only with ${tiefe} rule applications. Write down every step separately.`))];
      }
      ebene = neu.slice(0, 3000);
    }
    return [fehler(tl(`Schritt ${i}: Keine Regel der Grammatik führt von ${w_(zeige(a))} in einem Schritt zu ${w_(zeige(b))}.`, `Step ${i}: no rule of the grammar leads from ${w_(zeige(a))} to ${w_(zeige(b))} in one step.`))];
  }
  const ende = kette[kette.length - 1];
  if (ende.some(istVariable)) return [hinweis(tl(`Die Schritte stimmen bis hierher, aber ${w_(zeige(ende))} enthält noch Variablen. Leite weiter ab, bis nur noch Terminale dastehen.`, `The steps are correct so far, but ${w_(zeige(ende))} still contains variables. Keep deriving until only terminals are left.`))];
  if (ende.join('') !== ziel) return [fehler(tl(`Alle Schritte sind korrekt, aber am Ende steht ${w_(zeige(ende))} statt ${w_(ziel)}.`, `All steps are correct, but the result is ${w_(zeige(ende))} instead of ${w_(ziel)}.`))];
  return [ok(tl(`Die Ableitung ist korrekt: ${kette.length - 1} Schritte von ${w_(g.S)} nach ${w_(ziel)}.`, `The derivation is correct: ${kette.length - 1} steps from ${w_(g.S)} to ${w_(ziel)}.`))];
}

// ---------------------------------------------------------------------------
// Deterministische endliche Automaten
// ---------------------------------------------------------------------------

export type DeaSpec = {
  alphabet: string[];
  gehoert: (w: string) => boolean;
  grund?: (w: string, soll: boolean) => string;
  bisLaenge: number;
};
export type Dea = { start: string; ende: Set<string>; delta: Map<string, string>; zustaende: Set<string> };

export function leseDea(text: string): Dea {
  let start = '';
  const ende = new Set<string>(), delta = new Map<string, string>(), zustaende = new Set<string>();
  text.split('\n').map((z) => z.trim()).filter((z) => z && !z.startsWith('#')).forEach((z, i) => {
    let m = /^start\s*[:=]\s*(\S+)$/i.exec(z);
    if (m) { start = m[1]; zustaende.add(start); return; }
    m = /^(?:ende|end|final|akzeptierend|F)\s*[:=]\s*(.*)$/i.exec(z);
    if (m) { m[1].replace(/[{}]/g, ' ').split(/[\s,]+/).filter(Boolean).forEach((q) => { ende.add(q); zustaende.add(q); }); return; }
    // „q0 a q1“, „q0, a -> q1“, „δ(q0, a) = q1“
    const teile = z.replace(/^δ/, '').replace(/->|→|=|[(),]/g, ' ').trim().split(/\s+/);
    if (teile.length !== 3 || [...teile[1]].length !== 1) throw new Error(tl(`Zeile ${i + 1} verstehe ich nicht: „${z}“. Erwartet z. B. „q0 a q1“, „Start: q0“ oder „Ende: q2“.`, `I don't understand line ${i + 1}: “${z}”. Expected e.g. “q0 a q1”, “Start: q0” or “End: q2”.`));
    const [p, c, q] = teile, k = `${p}\u0001${c}`;
    if (delta.has(k) && delta.get(k) !== q) throw new Error(tl(`Für Zustand ${p} und Zeichen ${c} gibt es zwei Übergänge (nach ${delta.get(k)} und ${q}). Ein DEA hat für jedes Paar höchstens einen.`, `For state ${p} and symbol ${c} there are two transitions (to ${delta.get(k)} and ${q}). A DFA has at most one for each pair.`));
    delta.set(k, q); zustaende.add(p); zustaende.add(q);
  });
  if (!start) throw new Error(tl('Es fehlt der Startzustand, z. B. „Start: q0“.', 'The start state is missing, e.g. “Start: q0”.'));
  if (!ende.size) throw new Error(tl('Es fehlen die akzeptierenden Zustände, z. B. „Ende: q2“.', 'The accepting states are missing, e.g. “End: q2”.'));
  return { start, ende, delta, zustaende };
}

export function laufDea(a: Dea, w: string): { pfad: string; akzeptiert: boolean } {
  let q: string | null = a.start, pfad = a.start;
  for (const c of w) {
    q = a.delta.get(`${q}\u0001${c}`) ?? null;
    pfad += ` –${c}→ ${q ?? tl('(kein Übergang)', '(no transition)')}`;
    if (q === null) break;
  }
  return { pfad, akzeptiert: q !== null && a.ende.has(q) };
}

export function pruefeDea(text: string, spec: DeaSpec): Meldung[] {
  let a: Dea;
  try { a = leseDea(text); } catch (e) { return [fehler((e as Error).message)]; }
  const m: Meldung[] = [];
  const fremd = [...a.delta.keys()].map((k) => k.split('\u0001')[1]).filter((c) => !spec.alphabet.includes(c));
  if (fremd.length) return [fehler(tl(`Das Zeichen ${w_(fremd[0])} gehört nicht zum Alphabet {${spec.alphabet.join(', ')}}.`, `The symbol ${w_(fremd[0])} does not belong to the alphabet {${spec.alphabet.join(', ')}}.`))];
  const fehlend = [...a.zustaende].flatMap((q) => spec.alphabet.filter((c) => !a.delta.has(`${q}\u0001${c}`)).map((c) => `δ(${q}, ${c})`));
  m.push(info(tl(`${a.zustaende.size} Zustände, ${a.delta.size} Übergänge.${fehlend.length ? ` Nicht angegeben: ${fehlend.slice(0, 4).join(', ')}${fehlend.length > 4 ? ' …' : ''}. Fehlende Übergänge führen in einen Fehlerzustand, das Wort wird dann abgelehnt.` : ''}`,
    `${a.zustaende.size} states, ${a.delta.size} transitions.${fehlend.length ? ` Not given: ${fehlend.slice(0, 4).join(', ')}${fehlend.length > 4 ? ' …' : ''}. Missing transitions lead to an error state, the word is then rejected.` : ''}`)));
  const falsch: Meldung[] = [];
  for (const w of alleWoerter(spec.alphabet, spec.bisLaenge)) {
    const soll = spec.gehoert(w), r = laufDea(a, w);
    if (r.akzeptiert === soll) continue;
    falsch.push(fehler(tl(`${r.akzeptiert ? 'Akzeptiert' : 'Lehnt'} ${w_(w)}${r.akzeptiert ? '' : ' ab'}, ${r.akzeptiert ? 'sollte es aber nicht' : 'sollte es aber akzeptieren'}${spec.grund ? ` (${spec.grund(w, soll)})` : ''}. Lauf: ${r.pfad}`,
      `${r.akzeptiert ? 'Accepts' : 'Rejects'} ${w_(w)}, ${r.akzeptiert ? 'but should not' : 'but should accept it'}${spec.grund ? ` (${spec.grund(w, soll)})` : ''}. Run: ${r.pfad}`)));
    if (falsch.length >= 3) break;
  }
  if (falsch.length) return [...m, ...falsch];
  m.push(ok(tl(`Dein Automat entscheidet alle ${alleWoerter(spec.alphabet, spec.bisLaenge).length} Wörter bis Länge ${spec.bisLaenge} richtig.`, `Your automaton decides all ${alleWoerter(spec.alphabet, spec.bisLaenge).length} words up to length ${spec.bisLaenge} correctly.`)));
  return m;
}

// ---------------------------------------------------------------------------
// Kellerautomaten: Textformat wie in der Komponente <Kellerautomat> (siehe keller.ts)
// ---------------------------------------------------------------------------

export function pruefePda(text: string, spec: DeaSpec): Meldung[] {
  let M: PDA;
  try { M = liesPda(text); } catch (e) { return [fehler((e as Error).message)]; }
  if (!M.delta.length) return [hinweis(tl('Gib mindestens einen Übergang an, z. B. «q0 a Z0 -> q0 AZ0».', 'Give at least one transition, e.g. «q0 a Z0 -> q0 AZ0».'))];
  const fremd = M.delta.map((d) => d.ein).filter((c) => c && !spec.alphabet.includes(c));
  if (fremd.length) return [fehler(tl(`Das Zeichen ${w_(fremd[0])} gehört nicht zum Eingabealphabet {${spec.alphabet.join(', ')}}. Für ε-Übergänge schreibst du «eps».`, `The symbol ${w_(fremd[0])} does not belong to the input alphabet {${spec.alphabet.join(', ')}}. For ε-transitions write «eps».`))];
  const m: Meldung[] = [info(tl(`${M.zustaende.length} Zustände, ${M.delta.length} Übergänge, Akzeptanz ${M.leer ? 'über leeren Keller' : `über Endzustand (${M.F.join(', ') || 'keiner angegeben'})`}.`, `${M.zustaende.length} states, ${M.delta.length} transitions, acceptance ${M.leer ? 'by empty stack' : `by final state (${M.F.join(', ') || 'none given'})`}.`))];
  if (!M.leer && !M.F.length) m.push(hinweis(tl('Es ist kein Endzustand angegeben. Schreib «final: q2» oder «akzeptanz: leer».', 'No final state is given. Write «final: q2» or «akzeptanz: leer».')));
  const falsch: Meldung[] = [];
  let unsicher = 0, anzahl = 0;
  const konf = (q: string, rest: string, k: string[]) => `(${q}, ${rest || 'ε'}, ${k.join('') || 'ε'})`;
  for (const w of alleWoerter(spec.alphabet, spec.bisLaenge)) {
    anzahl++;
    const soll = spec.gehoert(w), r = suchePda(M, w, { maxKonf: 20000 });
    if (!r.akzeptiert && r.abgebrochen) { if (soll) unsicher++; continue; }
    if (r.akzeptiert === soll) continue;
    const grund = spec.grund ? ` (${spec.grund(w, soll)})` : '';
    if (r.akzeptiert) {
      const rechnung = r.pfad.map((k) => konf(k.q, w.slice(k.pos), k.keller)).join(' ⊢ ');
      falsch.push(fehler(tl(`Akzeptiert ${w_(w)}, sollte es aber nicht${grund}. Rechnung: ${rechnung}`, `Accepts ${w_(w)}, but should not${grund}. Computation: ${rechnung}`)));
    } else falsch.push(fehler(tl(`Akzeptiert ${w_(w)} nicht, sollte es aber${grund}. Keine der ${r.besucht} erreichbaren Konfigurationen führt zur Akzeptanz.`, `Does not accept ${w_(w)}, but should${grund}. None of the ${r.besucht} reachable configurations leads to acceptance.`)));
    if (falsch.length >= 3) break;
  }
  if (falsch.length) return [...m, ...falsch];
  m.push(ok(tl(`Dein Kellerautomat entscheidet alle ${anzahl} Wörter bis Länge ${spec.bisLaenge} richtig. Das ist ein gutes Zeichen, aber noch kein Beweis.`, `Your PDA decides all ${anzahl} words up to length ${spec.bisLaenge} correctly. That is a good sign, but not yet a proof.`)));
  if (unsicher) m.push(hinweis(tl(`Bei ${unsicher} Wörtern wurde die Suche abgebrochen, weil dein Automat den Keller sehr hoch füllen kann. Prüfe diese Fälle selbst.`, `For ${unsicher} words the search was stopped because your automaton can fill the stack very high. Check these cases yourself.`)));
  return m;
}

// ---------------------------------------------------------------------------
// Kleine Helfer für Mengen von Wörtern
// ---------------------------------------------------------------------------

/** „{ab, ε, b}“ oder „ab, eps, b“ → Menge von Wörtern. Leere Eingabe oder ∅ = leere Menge. */
export function leseSprache(text: string): Set<string> {
  const t = text.trim().replace(/^\{|\}$/g, '').trim();
  if (t === '' || t === '∅') return new Set();
  return new Set(t.split(',').map((x) => x.trim().replace(/^(ε|eps)$/, '')));
}
export const zeigeSprache = (m: Set<string>) =>
  m.size ? `{${[...m].sort((a, b) => a.length - b.length || a.localeCompare(b)).map((w) => w || 'ε').join(', ')}}` : '∅';
export const konkat = (a: Set<string>, b: Set<string>) => {
  const r = new Set<string>();
  for (const x of a) for (const y of b) r.add(x + y);
  return r;
};

/** Zerlegung von w in Wörter aus L: liefert die weiteste erreichbare Stelle und ob w ∈ L*. */
export function sternZerlegbar(L: string[], w: string): { drin: boolean; weitesteStelle: number } {
  const erreichbar = new Array(w.length + 1).fill(false);
  erreichbar[0] = true;
  for (let i = 0; i < w.length; i++) if (erreichbar[i]) for (const u of L) if (u && w.startsWith(u, i)) erreichbar[i + u.length] = true;
  let weiteste = 0;
  erreichbar.forEach((e, i) => { if (e) weiteste = i; });
  return { drin: erreichbar[w.length], weitesteStelle: weiteste };
}
