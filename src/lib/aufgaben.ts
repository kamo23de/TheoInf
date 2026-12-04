// Prüfbare Übungsaufgaben. Für jede Aufgabe steht hier nur, was ohnehin in der Aufgabenstellung steht:
// die gesuchte Eigenschaft, eine gegebene Grammatik oder eine Rechenregel. Musterlösungen gehören NICHT hierher,
// denn diese Datei wird mit der Seite ausgeliefert und ist öffentlich lesbar.
//
// Einbinden in einer .mdx-Seite:  <Abgabe aufgabe="C3_1A8" />
// Neue Aufgabe: Eintrag mit passender `art` ergänzen (siehe Typ `Aufgabe`).

import { akzeptiert, maschine, parse as parseAutomat } from './automat';
import automaten4 from '../data/kreuzwort/kapitel-4-automaten.json';
import { konkat, type DeaSpec, type GrammatikSpec, type Meldung, zeigeSprache } from './abgabe';
import { lbaFall, standardFall, type RechnungSpec, type TmFall, type TmSpec } from './abgabe-tm';
import { tl } from './i18n';
import type { ZertifikatSpec } from './komplexitaet';

export type Aufgabe = (
  | { art: 'grammatik'; aufforderung: string; spec: GrammatikSpec; ableitung?: { wort: string; aufforderung: string } }
  | { art: 'dea'; aufforderung: string; spec: DeaSpec }
  | { art: 'pda'; aufforderung: string; spec: DeaSpec }
  | { art: 'ableitbar'; aufforderung: string; regeln: string; woerter: string[]; tippNicht?: string }
  | { art: 'zerlegung'; aufforderung: string; L: string[]; woerter: string[] }
  | { art: 'partition'; aufforderung: string; menge: number[]; klasse: (x: number) => number; erklaere: (x: number) => string }
  | { art: 'sprachen'; aufforderung: string; felder: string[]; bewerte: (s: Set<string>[]) => Meldung[] }
  | { art: 'tm'; aufforderung: string; spec: TmSpec }
  | { art: 'rechnung'; aufforderung: string; spec: RechnungSpec }
  | { art: 'goedelg'; aufforderung: string; regeln: string }
  | { art: 'pcp'; aufforderung: string; steine: string }
  | { art: 'zertifikat'; aufforderung: string; spec: ZertifikatSpec })
  & { /** englische Aufforderung, falls nicht in AUFFORDERUNG_EN (aufgaben-en.ts) */ aufforderungEn?: string };

export type KreuzwortSprachen = Record<string, { regeln?: string; gehoert?: (w: string) => boolean }>;

const ziffern = '0123456789'.split('');
const anzahl = (w: string, c: string) => [...w].filter((x) => x === c).length;

// --- Arithmetische Ausdrücke (C3_1A4): Erkenner aus der Aufgabenstellung, keine Grammatik ---
const atoms = (w: string) => w.match(/\d+|./g) ?? [];
function istAusdruck(w: string): boolean {
  const t = atoms(w);
  let i = 0;
  const ausdruck = (): boolean => {
    if (!term()) return false;
    while (i < t.length && '+-*/'.includes(t[i])) { i++; if (!term()) return false; }
    return true;
  };
  const term = (): boolean => {
    if (/^\d+$/.test(t[i] ?? '')) { i++; return true; }
    if (t[i] === '(') { i++; if (!ausdruck() || t[i] !== ')') return false; i++; return true; }
    return false;
  };
  return ausdruck() && i === t.length;
}
function warumKeinAusdruck(w: string): string {
  if (w === '') return tl('Das leere Wort ist kein Ausdruck.', 'The empty word is not an expression.');
  let tiefe = 0;
  for (const c of w) { tiefe += c === '(' ? 1 : c === ')' ? -1 : 0; if (tiefe < 0) return tl('Eine Klammer wird geschlossen, bevor sie geöffnet wurde.', 'A bracket is closed before it was opened.'); }
  if (tiefe) return tl('Die Klammern sind nicht ausgeglichen.', 'The brackets are not balanced.');
  if (w.includes('()')) return tl('Es kommt eine leere Klammer «()» vor.', 'It contains an empty bracket «()».');
  if (w[0] === '-') return tl('Es beginnt mit einem Minus. Ein Vorzeichen ist bei natürlichen Zahlen nicht vorgesehen, Operatoren stehen immer zwischen zwei Ausdrücken.', 'It starts with a minus. Natural numbers have no sign, operators always stand between two expressions.');
  if (/^[+*/]|\([+\-*/]/.test(w)) return tl('Ein Operator steht am Anfang, ihm fehlt der linke Operand.', 'An operator stands at the beginning, its left operand is missing.');
  if (/[+\-*/]$|[+\-*/]\)/.test(w)) return tl('Ein Operator steht am Ende, ihm fehlt der rechte Operand.', 'An operator stands at the end, its right operand is missing.');
  if (/[+\-*/]{2}/.test(w)) return tl('Zwei Operatoren stehen direkt hintereinander.', 'Two operators follow each other directly.');
  if (/\d\(|\)\d|\)\(/.test(w)) return tl('Zwischen zwei Operanden fehlt ein Operator.', 'An operator is missing between two operands.');
  return tl('Das ist kein korrekt aufgebauter Ausdruck.', 'This is not a well-formed expression.');
}


// --- Kapitel 4: Sprachen direkt aus der Aufgabenstellung ---
const binMod = (w: string, k: number) => [...w].reduce((r, c) => (2 * r + Number(c)) % k, 0);
const ab = ['a', 'b'], abc = ['a', 'b', 'c'], bits = ['0', '1'];
const dea = (alphabet: string[], gehoert: (w: string) => boolean, grund: (w: string, soll: boolean) => string, bisLaenge: number, teil = '', teilEn = ''): Aufgabe => ({
  art: 'dea',
  aufforderung: `${teil}Gib deinen vollständigen DEA ein: „Start: …“, „Ende: …“ und pro Übergang eine Zeile „Zustand Zeichen Folgezustand“. Er wird mit allen Wörtern über {${alphabet.join(', ')}} bis zur Länge ${bisLaenge} verglichen.`,
  aufforderungEn: `${teilEn}Enter your complete DFA: “Start: …”, “End: …” and one line “state symbol next-state” per transition. It is compared with all words over {${alphabet.join(', ')}} up to length ${bisLaenge}.`,
  spec: { alphabet, gehoert, grund, bisLaenge },
});
const regex = (r: RegExp, text: string) => (w: string, soll: boolean) => tl(`«${w || 'ε'}» ${soll ? 'liegt in' : 'liegt nicht in'} ${text}`, `«${w || 'ε'}» ${soll ? 'is in' : 'is not in'} ${text}`);
const rev = (w: string) => [...w].reverse().join('');
const r3A3 = /^(ab*c|(ab)*c)$/, r3A4 = /^a(ab)*ba*b*$/, r3A5 = /^(b|ab)*aa(abb|b)*$/, r3A6 = /^[01]*101$/;

// --- Kapitel 5: Sprachen direkt aus der Aufgabenstellung ---
const istGeradesPalindrom = (w: string) => w.length % 2 === 0 && w === rev(w);
// a^x b^y a^z: bei y = 0 ist die Trennung zwischen den beiden a-Blöcken nicht eindeutig, also alle Trennstellen probieren.
const abaFormen = (w: string, mitte: string): [number, number, number][] => {
  const m = w.match(new RegExp(`^(a*)(${mitte}*)(a*)$`));
  if (!m) return [];
  const [, x, y, z] = m;
  if (y.length) return [[x.length, y.length, z.length]];
  return Array.from({ length: x.length + 1 }, (_, i) => [i, 0, x.length - i] as [number, number, number]);
};
const formA6 = (w: string) => abaFormen(w, 'b').some(([n, m, k]) => k === n + m);
const formA4 = (w: string) => {
  const m = w.match(/^(a*)((?:cc)*)(b*)(a*)$/);
  if (!m) return false;
  const [, x, , y, z] = m;
  if (m[2].length || y.length) return x.length === y.length + z.length;
  return (x.length + z.length) % 2 === 0; // nur a's: aᵐ aᵖ mit m = p
};
const gram = (alphabet: string[], gehoert: (w: string) => boolean, grund: (w: string) => string, bisLaenge: number, teil = '', teilEn = ''): Aufgabe => ({
  art: 'grammatik',
  aufforderung: `${teil}Gib deine Grammatik ein. Sie wird mit allen Wörtern über {${alphabet.join(', ')}} bis zur Länge ${bisLaenge} verglichen.`,
  aufforderungEn: `${teilEn}Enter your grammar. It is compared with all words over {${alphabet.join(', ')}} up to length ${bisLaenge}.`,
  spec: { alphabet, gehoert, grund, bisLaenge },
});
const rechtslinear = (a: Aufgabe): Aufgabe =>
  a.art === 'grammatik' ? { ...a, spec: { ...a.spec, zielTyp: { stufe: 3, text: tl('Gesucht ist eine rechtslineare Grammatik (Typ 3). Deine Grammatik ist noch nicht rechtslinear.', 'A right-linear grammar (type 3) is required. Your grammar is not right-linear yet.') } } } : a;
const pda = (alphabet: string[], gehoert: (w: string) => boolean, grund: (w: string, soll: boolean) => string, bisLaenge: number, teil = '', teilEn = ''): Aufgabe => ({
  art: 'pda',
  aufforderung: `${teil}Gib deinen Kellerautomaten ein. Er wird mit allen Wörtern über {${alphabet.join(', ')}} bis zur Länge ${bisLaenge} getestet.`,
  aufforderungEn: `${teilEn}Enter your pushdown automaton. It is tested with all words over {${alphabet.join(', ')}} up to length ${bisLaenge}.`,
  spec: { alphabet, gehoert, grund, bisLaenge },
});

// --- Kapitel 6: Turing-Maschinen. Testfälle direkt aus der geforderten Funktion bzw. Sprache ---
const strich = (n: number) => '|'.repeat(n).split('').filter(Boolean);
const tm = (aufforderung: string, faelle: () => TmFall[], erlaubt?: string[], en = ''): Aufgabe => ({
  art: 'tm',
  aufforderungEn: `${en} Enter your machine as a transition table, one line per transition as in the Turing simulator: «q0 # -> q1 L» (state, symbol read -> new state, L, R or symbol to write). The initial state is the state of the first line or is given in a line «start: q0».`,
  aufforderung: `${aufforderung} Gib deine Maschine als Übergangstabelle ein, eine Zeile pro Übergang wie im Turing-Simulator: «q0 # -> q1 L» (Zustand, gelesenes Zeichen -> neuer Zustand, L, R oder zu schreibendes Zeichen). Der Startzustand ist der Zustand der ersten Zeile oder steht in einer Zeile «start: q0».`,
  spec: { faelle, erlaubt },
});
const woerterBis = (alphabet: string[], n: number, ab = 0) => {
  const r: string[] = [''];
  for (let i = 0; i < r.length; i++) if (r[i].length < n) for (const a of alphabet) r.push(r[i] + a);
  return r.filter((w) => w.length >= ab);
};
const paare = (n: number) => Array.from({ length: (n + 1) ** 2 }, (_, i) => [Math.floor(i / (n + 1)), i % (n + 1)] as [number, number]);

export const AUFGABEN: Record<string, Aufgabe> = {
  // ------------------------------------------------------------------ Kapitel 2
  C2_1A5: {
    art: 'partition',
    aufforderung: 'Teil 2: Schreib jede Äquivalenzklasse in eine eigene Zeile, die Zahlen durch Kommas getrennt, z. B. „{2, 5}“.',
    menge: [2, 4, 5, 6, 9, 23, 24, 25, 31, 32, 36, 37],
    klasse: (x) => x % 3,
    erklaere: (x) => `${x} mod 3 = ${x % 3}`,
  },
  C2_1A6: {
    art: 'zerlegung',
    aufforderung: 'Zerlege jedes Wort in Wörter aus L, getrennt durch Leerzeichen (z. B. „011 01 …“). Wenn es keine Zerlegung gibt, schreib „nein“.',
    L: ['011', '01', '11', '100'],
    woerter: ['01111001101100', '01101101100', '0111110001011', '1000111001110'],
  },
  C2_1A7: {
    art: 'sprachen',
    aufforderung: 'Gib endliche Sprachen L, L₁, L₂ an, für die die umgekehrte Inklusion in 2. nicht gilt. Wörter durch Kommas trennen, ε für das leere Wort.',
    felder: ['L', 'L₁', 'L₂'],
    bewerte: ([L, L1, L2]) => {
      const m: Meldung[] = [];
      const fremd = [...L, ...L1, ...L2].join('').replace(/[01]/g, '');
      if (fremd) m.push({ art: 'hinweis', text: tl(`Die Aufgabe nennt das Alphabet {0, 1}. Dein Beispiel verwendet auch «${[...new Set(fremd)].join('')}». Das ändert nichts am Prinzip, du kannst die Zeichen aber umbenennen.`, `The exercise uses the alphabet {0, 1}. Your example also uses «${[...new Set(fremd)].join('')}». That does not change the principle, but you can rename the symbols.`) });
      const schnitt = new Set([...L1].filter((w) => L2.has(w)));
      const links = konkat(L, schnitt);
      const a = konkat(L, L1), b = konkat(L, L2);
      const rechts = new Set([...a].filter((w) => b.has(w)));
      m.push({ art: 'info', text: `L∘(L₁∩L₂) = ${zeigeSprache(links)} und (L∘L₁)∩(L∘L₂) = ${zeigeSprache(a)} ∩ ${zeigeSprache(b)} = ${zeigeSprache(rechts)}.` });
      const extra = [...rechts].filter((w) => !links.has(w));
      if (extra.length) m.push({ art: 'ok', text: tl(`Das ist ein Gegenbeispiel: «${extra[0] || 'ε'}» liegt in (L∘L₁)∩(L∘L₂), aber nicht in L∘(L₁∩L₂).`, `That is a counterexample: «${extra[0] || 'ε'}» is in (L∘L₁)∩(L∘L₂) but not in L∘(L₁∩L₂).`) });
      else m.push({ art: 'fehler', text: tl('Hier sind beide Seiten gleich, das ist also noch kein Gegenbeispiel. Tipp: Gesucht ist ein Wort, das sich auf zwei verschiedene Arten als uv mit u ∈ L zerlegen lässt, einmal mit v ∈ L₁ und einmal mit v ∈ L₂.', 'Here both sides are equal, so this is not a counterexample yet. Hint: look for a word that can be split as uv with u ∈ L in two different ways, once with v ∈ L₁ and once with v ∈ L₂.') });
      return m;
    },
  },

  // ------------------------------------------------------------------ Kapitel 3
  C3_1A3: {
    art: 'grammatik',
    aufforderung: 'Teil 2: Gib eine Grammatik ein, die die natürlichen Zahlen (mit der 0) als Wörter über {0, …, 9} erzeugt. Die Prüfung meldet dir den Typ deiner Grammatik.',
    spec: {
      alphabet: ziffern,
      gehoert: (w) => /^(0|[1-9][0-9]*)$/.test(w),
      egal: (w) => /^0[0-9]/.test(w),
      grund: () => tl('Das leere Wort ist keine Zahl.', 'The empty word is not a number.'),
      hinweis: (w) => (/^0[0-9]/.test(w) ? tl(`Deine Grammatik erzeugt auch Zahlwörter mit führender Null wie «${w}». Das ist hier in Ordnung, schöner ist es ohne.`, `Your grammar also generates numerals with a leading zero such as «${w}». That is fine here, but nicer without.`) : null),
      bisLaenge: 3,
      positiv: ['2026', '1000000'],
      zielTyp: { stufe: 3, text: tl('Gefragt ist, ob es auch mit einer rechtslinearen Grammatik (Typ 3) geht. Deine Grammatik ist noch nicht rechtslinear.', 'The question is whether it also works with a right-linear grammar (type 3). Your grammar is not right-linear yet.') },
    },
  },
  C3_1A4: {
    art: 'grammatik',
    aufforderung: 'Gib deine Grammatik ein. Terminale sind die Ziffern 0–9, die Operatoren + − * / und die Klammern ( ). Getestet wird mit Beispielausdrücken und mit zufällig erzeugten Wörtern deiner Grammatik.',
    spec: {
      alphabet: [...ziffern, '+', '-', '*', '/', '(', ')'],
      gehoert: istAusdruck,
      egal: (w) => /(^|\D)0\d/.test(w),
      grund: warumKeinAusdruck,
      hinweis: (w) => (/(^|\D)0\d/.test(w) ? tl(`Deine Grammatik erzeugt Zahlen mit führender Null, etwa in «${w}». Das ist in Ordnung, ohne wäre es eleganter.`, `Your grammar generates numbers with a leading zero, e.g. in «${w}». That is fine, but it would be more elegant without.`) : null),
      positiv: ['7', '42', '10', '4+7', '(4+7)', '3/4-(7+3)', '(4+7)*(3/4-(7+3))', '((1))', '1-2-3', '10*0', '(1)+(2)'],
      negativ: ['', '+', '4+', '*4', '(4+7', '4+7)', '()', '4(7)', '(4)7', '4++7', ')(', '(+4)', '-3'],
      stichprobe: { anzahl: 400, maxLaenge: 9 },
    },
  },
  C3_1A6: {
    art: 'ableitbar',
    aufforderung: 'Entscheide für jedes Wort und gib bei ableitbaren Wörtern eine Ableitung an, z. B. „S ⇒ SS ⇒ (S)S ⇒ …“. Jeder Schritt muss genau eine Regel anwenden.',
    regeln: 'S -> ε | SS | [S] | (S)',
    woerter: ['()[()]()', '()()[[]]', '()([][])', '([)]', '[([()[)]]'],
    tippNicht: tl('Schau, ob jede schließende Klammer zur zuletzt geöffneten passt.', 'Check whether every closing bracket matches the most recently opened one.'),
  },
  C3_1A8: {
    art: 'grammatik',
    aufforderung: 'Gib deine Grammatik ein. Sie wird mit allen Wörtern über {a, b} bis zur Länge 8 verglichen.',
    spec: {
      alphabet: ['a', 'b'],
      gehoert: (w) => anzahl(w, 'a') === anzahl(w, 'b'),
      grund: (w) => tl(`Es enthält ${anzahl(w, 'a')}-mal a und ${anzahl(w, 'b')}-mal b.`, `It contains ${anzahl(w, 'a')} a's and ${anzahl(w, 'b')} b's.`),
      bisLaenge: 8,
    },
  },
  C3_1A9: {
    art: 'grammatik',
    aufforderung: 'Gib eine Grammatik für L ein. Sie wird mit allen Wörtern über {a, b} bis zur Länge 8 verglichen, und du erfährst, welchen Typ sie hat.',
    spec: {
      alphabet: ['a', 'b'],
      gehoert: (w) => w.length >= 1 && !w.includes('bbbb'),
      grund: (w) => (w === '' ? tl('L enthält nur Wörter mit mindestens einem Zeichen.', 'L only contains words with at least one symbol.') : tl('Es enthält das Teilwort bbbb.', 'It contains the subword bbbb.')),
      bisLaenge: 8,
      positiv: ['aabbbaabbaaabbbaa'],
    },
    ableitung: { wort: 'aabbbaabbaaabbbaa', aufforderung: 'Ableitung von aabbbaabbaaabbbaa mit deiner Grammatik (eine Satzform pro Zeile oder getrennt durch ⇒):' },
  },

  // ------------------------------------------------------------------ Kapitel 4
  C4_1A1: dea(bits, (w) => w.length === 5 && anzahl(w, '1') % 2 === 0,
    (w, soll) => (w.length !== 5 ? tl(`«${w || 'ε'}» hat nicht 5 Bit`, `«${w || 'ε'}» does not have 5 bits`) : soll ? tl(`«${w}» ist ein Codewort (gerade viele Einsen)`, `«${w}» is a code word (even number of ones)`) : tl(`«${w}» hat ungerade viele Einsen`, `«${w}» has an odd number of ones`)), 7,
    'Teil 1, für die 5-Bit-Codewörter aus der Tabelle. ', 'Part 1, for the 5-bit code words from the table. '),
  C4_1A8: dea(bits, (w) => anzahl(w, '0') % 2 === 0 && anzahl(w, '1') % 2 === 0,
    (w) => tl(`«${w || 'ε'}» enthält ${anzahl(w, '0')} Nullen und ${anzahl(w, '1')} Einsen`, `«${w || 'ε'}» contains ${anzahl(w, '0')} zeros and ${anzahl(w, '1')} ones`), 8),
  C4_1A10_A2: dea(bits, (w) => w.length > 0 && binMod(w, 2) === 0,
    (w) => (w === '' ? tl('ε gehört nicht zu {0,1}⁺', 'ε does not belong to {0,1}⁺') : `bin(${w}) mod 2 = ${binMod(w, 2)}`), 8, 'Teil 1, Automat A₂. ', 'Part 1, automaton A₂. '),
  C4_1A10_A4: dea(bits, (w) => w.length > 0 && binMod(w, 4) === 0,
    (w) => (w === '' ? tl('ε gehört nicht zu {0,1}⁺', 'ε does not belong to {0,1}⁺') : `bin(${w}) mod 4 = ${binMod(w, 4)}`), 8, 'Teil 2, Automat A₄. ', 'Part 2, automaton A₄. '),
  C4_1A10a: dea(bits, (w) => w.length > 0 && binMod(w, 5) === 0,
    (w) => (w === '' ? tl('ε gehört nicht zu {0,1}⁺', 'ε does not belong to {0,1}⁺') : `bin(${w}) mod 5 = ${binMod(w, 5)}`), 9),
  C4_1A51_1: dea(ab, (w) => w.length % 3 === 1, (w) => tl(`|${w || 'ε'}| = ${w.length}, und ${w.length} mod 3 = ${w.length % 3}`, `|${w || 'ε'}| = ${w.length}, and ${w.length} mod 3 = ${w.length % 3}`), 8, 'Teil 1, Sprache L₁. ', 'Part 1, language L₁. '),
  C4_1A51_2: dea(ab, (w) => anzahl(w, 'a') % 2 === 0 && anzahl(w, 'b') % 2 === 0,
    (w) => tl(`«${w || 'ε'}» enthält ${anzahl(w, 'a')}-mal a und ${anzahl(w, 'b')}-mal b`, `«${w || 'ε'}» contains ${anzahl(w, 'a')} a's and ${anzahl(w, 'b')} b's`), 8, 'Teil 2, Sprache L₂. ', 'Part 2, language L₂. '),
  C4_1A51_3: dea(ab, (w) => anzahl(w, 'a') % 2 === 0 && anzahl(w, 'b') % 3 === 0,
    (w) => tl(`«${w || 'ε'}» enthält ${anzahl(w, 'a')}-mal a und ${anzahl(w, 'b')}-mal b`, `«${w || 'ε'}» contains ${anzahl(w, 'a')} a's and ${anzahl(w, 'b')} b's`), 8, 'Teil 3, Sprache L₃. ', 'Part 3, language L₃. '),
  C4_1A52: dea(abc, (w) => anzahl(w, 'a') % 2 === 0 && anzahl(w, 'b') % 3 === 0 && anzahl(w, 'c') % 2 === 0,
    (w) => tl(`«${w || 'ε'}» enthält ${anzahl(w, 'a')}-mal a, ${anzahl(w, 'b')}-mal b und ${anzahl(w, 'c')}-mal c`, `«${w || 'ε'}» contains ${anzahl(w, 'a')} a's, ${anzahl(w, 'b')} b's and ${anzahl(w, 'c')} c's`), 6),
  C4_3A3: dea(abc, (w) => r3A3.test(w), regex(r3A3, 'L((ab*c) + ((ab)*c))'), 7, 'Zweiter Teil, der deterministische Automat. ', 'Second part, the deterministic automaton. '),
  C4_3A4_1: dea(ab, (w) => r3A4.test(w), regex(r3A4, 'L(α)'), 8, 'Teil 1, DEA M für α = a(ab)*ba*b*. ', 'Part 1, DFA M for α = a(ab)*ba*b*. '),
  C4_3A4_4: dea(ab, (w) => !r3A4.test(w), (w, soll) => tl(`«${w || 'ε'}» ${soll ? 'liegt nicht in' : 'liegt in'} L(α), also ${soll ? 'im' : 'nicht im'} Komplement`, `«${w || 'ε'}» ${soll ? 'is not in' : 'is in'} L(α), so ${soll ? 'it is' : 'it is not'} in the complement`), 8, 'Teil 4, Automat für das Komplement. ', 'Part 4, automaton for the complement. '),
  C4_3A5_1: dea(ab, (w) => r3A5.test(w), regex(r3A5, 'L(α)'), 8, 'Teil 1, DEA A für α = (b + ab)*aa(abb + b)*. ', 'Part 1, DFA A for α = (b + ab)*aa(abb + b)*. '),
  C4_3A5_2: dea(ab, (w) => w === '' || r3A5.test(w), (w, soll) => (w === '' ? tl('ε soll jetzt dazugehören', 'ε should now belong to it') : regex(r3A5, 'L(α)')(w, soll)), 8, 'Teil 2, DEA A′ mit zusätzlich ε. ', 'Part 2, DFA A′ additionally with ε. '),
  C4_3A5_3: dea(ab, (w) => r3A5.test(rev(w)), (w, soll) => tl(`das Spiegelwort «${rev(w) || 'ε'}» ${soll ? 'liegt in' : 'liegt nicht in'} L(α)`, `the reversed word «${rev(w) || 'ε'}» ${soll ? 'is in' : 'is not in'} L(α)`), 8, 'Teil 3, DEA für L(α)ᴿ. ', 'Part 3, DFA for L(α)ᴿ. '),
  C4_3A6_1: dea(bits, (w) => r3A6.test(w), (w, soll) => tl(`«${w || 'ε'}» endet ${soll ? '' : 'nicht '}auf 101`, `«${w || 'ε'}» ${soll ? 'ends' : 'does not end'} in 101`), 9, 'Teil 1, als DEA. ', 'Part 1, as a DFA. '),
  C4_3A6_2: dea(bits, (w) => !r3A6.test(w), (w, soll) => tl(`«${w || 'ε'}» endet ${soll ? 'nicht ' : ''}auf 101`, `«${w || 'ε'}» ${soll ? 'does not end' : 'ends'} in 101`), 9, 'Teil 2, als DEA für das Komplement. ', 'Part 2, as a DFA for the complement. '),
  // Kurzaufgaben zum Prüfungsdialog (P4_…)
  P4_1_1: dea(bits, (w) => !w.includes('101'), (w, soll) => tl(`«${w || 'ε'}» enthält ${soll ? 'nicht ' : ''}das Teilwort 101`, `«${w || 'ε'}» ${soll ? 'does not contain' : 'contains'} the subword 101`), 9, 'Teil 1, Sprache L₁. ', 'Part 1, language L₁. '),
  P4_1_2: dea(bits, (w) => w.endsWith('1'), (w, soll) => tl(`«${w || 'ε'}» endet ${soll ? '' : 'nicht '}auf 1`, `«${w || 'ε'}» ${soll ? 'ends' : 'does not end'} in 1`), 8, 'Teil 2, Sprache L₂. ', 'Part 2, language L₂. '),
  P4_4_1: rechtslinear(gram(ab, (w) => /^a*b$/.test(w), (w) => tl(`«${w || 'ε'}» hat nicht die Form aⁿb`, `«${w || 'ε'}» does not have the form aⁿb`), 8, 'Teil 1. ', 'Part 1. ')),
  P4_4_2: rechtslinear(gram(abc, (w) => w.endsWith('abc'), (w) => tl(`«${w || 'ε'}» endet nicht auf abc`, `«${w || 'ε'}» does not end in abc`), 6, 'Teil 2. ', 'Part 2. ')),
  C4_6A6_1: dea(bits, (w) => /^0[01]*0$/.test(w), (w, soll) => (soll ? tl(`«${w}» beginnt und endet mit 0 und ist mindestens 2 lang`, `«${w}» begins and ends with 0 and has length at least 2`) : tl(`«${w || 'ε'}» hat nicht die Form 0w0`, `«${w || 'ε'}» does not have the form 0w0`)), 8, 'Teil 1. ', 'Part 1. '),
  // ------------------------------------------------------------------ Übersicht (Beispielaufgabe)
  'DEA-endet-ab': {
    art: 'dea',
    aufforderung: 'Gib deinen Automaten ein: eine Zeile „Start: …“, eine Zeile „Ende: …“ und pro Übergang eine Zeile „Zustand Zeichen Folgezustand“.',
    spec: {
      alphabet: ['a', 'b'],
      gehoert: (w) => w.endsWith('ab'),
      grund: (w, soll) => (soll ? tl(`«${w}» endet auf ab`, `«${w}» ends in ab`) : tl(`«${w || 'ε'}» endet nicht auf ab`, `«${w || 'ε'}» does not end in ab`)),
      bisLaenge: 7,
    },
  },

  // ------------------------------------------------------------------ Kapitel 6
  C6_1A1: tm('Gesucht ist eine Maschine, die s, w₁#[#]w₂#w₃ ⊢* h, w₁[#]w₂##w₃ rechnet (der Kopf steht auf dem Zeichen in [ ]). Getestet wird mit verschiedenen w₁, w₃ ∈ {a, b, #}* und w₂ ∈ {a, b}*.', () => {
    const f: TmFall[] = [];
    for (const w1 of ['', 'a', 'b#a']) for (const w2 of ['', 'a', 'ab', 'bba']) for (const w3 of ['', 'b', 'a#b']) {
      const band = [...w1, '#', '#', ...w2, '#', ...w3];
      const ziel = [...w1, '#', ...w2, '#', '#', ...w3];
      while (ziel.length && ziel[ziel.length - 1] === '#') ziel.pop();
      f.push({ band, kopf: w1.length + 1, soll: { halt: true, band: ziel, kopf: w1.length }, text: `w₁ = ${w1 || 'ε'}, w₂ = ${w2 || 'ε'}, w₃ = ${w3 || 'ε'}` });
    }
    return f;
  }, ['#', 'a', 'b'], 'Wanted is a machine that computes s, w₁#[#]w₂#w₃ ⊢* h, w₁[#]w₂##w₃ (the head is on the symbol in [ ]). It is tested with various w₁, w₃ ∈ {a, b, #}* and w₂ ∈ {a, b}*.'),
  C6_1A2_mult: tm('Teil Mult: s, #|ⁿ#|ᵐ[#] ⊢* h, #|ⁿ·ᵐ[#]. Getestet wird mit allen n, m von 0 bis 3.',
    () => paare(3).map(([n, m]) => standardFall([strich(n), strich(m)], [strich(n * m)], `n = ${n}, m = ${m}`)), ['#', '|'], 'Part Mult: s, #|ⁿ#|ᵐ[#] ⊢* h, #|ⁿ·ᵐ[#]. It is tested with all n, m from 0 to 3.'),
  C6_1A2_compare: tm('Teil Compare: s, #|ⁿ#|ᵐ[#] ⊢* h, #|ⁿ#|ᵐ[#] genau dann, wenn n = m. Für n ≠ m darf die Maschine nicht halten. Getestet wird mit allen n, m von 0 bis 3.',
    () => paare(3).map(([n, m]) => standardFall([strich(n), strich(m)], n === m ? [strich(n), strich(m)] : null, `n = ${n}, m = ${m}`)), ['#', '|'], 'Part Compare: s, #|ⁿ#|ᵐ[#] ⊢* h, #|ⁿ#|ᵐ[#] if and only if n = m. For n ≠ m the machine must not halt. It is tested with all n, m from 0 to 3.'),
  C6_1A7: tm('Teil 1 (Standard-TM): s, #w[#] ⊢* h, #ww̄[#], dabei ist w̄ das binäre Komplement von w. Getestet wird mit allen w ∈ {0, 1}* bis zur Länge 4.',
    () => woerterBis(['0', '1'], 4).map((w) => standardFall([[...w]], [[...w, ...[...w].map((c) => (c === '0' ? '1' : '0'))]], `w = ${w || 'ε'}`)), ['#', '0', '1'], 'Part 1 (standard TM): s, #w[#] ⊢* h, #ww̄[#], where w̄ is the binary complement of w. It is tested with all w ∈ {0, 1}* up to length 4.'),
  C6_1A8: tm('Gesucht ist eine Maschine, die f(u, v) = v∘u berechnet, also s, #u#v[#] ⊢* h, #vu[#]. Getestet wird mit allen u, v ∈ {a, b}* bis zur Länge 2.', () => {
    const w = woerterBis(['a', 'b'], 2);
    return w.flatMap((u) => w.map((v) => standardFall([[...u], [...v]], [[...v, ...u]], `u = ${u || 'ε'}, v = ${v || 'ε'}`)));
  }, ['#', 'a', 'b'], 'Wanted is a machine that computes f(u, v) = v∘u, i.e. s, #u#v[#] ⊢* h, #vu[#]. It is tested with all u, v ∈ {a, b}* up to length 2.'),
  C6_1A12: {
    art: 'rechnung',
    aufforderung: 'Schreib die Konfigurationsfolge auf, eine Konfiguration pro Zeile, den Kopf in eckigen Klammern. Die erste Zeile ist die Startkonfiguration «q0, #|||#||||[#]».',
    aufforderungEn: 'Write down the sequence of configurations, one configuration per line, the head in square brackets. The first line is the initial configuration «q0, #|||#||||[#]».',
    spec: {
      wort: '|||#||||',
      startText: 'q0, #|||#||||[#]',
      tm: 'start: q0\nq0 # -> q1 L\nq1 # -> h #\nq1 | -> q2 L\nq2 # -> q3 |\nq2 | -> q2 L\nq3 | -> q3 R\nq3 # -> q4 L\nq4 | -> h #',
    },
  },
  C6PF_3: tm('Frage 3 als Maschine: Sie soll die Sprache der geraden Dualzahlen entscheiden, also s, #w[#] ⊢* h, #Y[#] für gerade und h, #N[#] für ungerade Dualzahlen w. Getestet wird mit allen w ∈ {0, 1}* der Länge 1 bis 5 (führende Nullen sind erlaubt).',
    () => woerterBis(['0', '1'], 5, 1).map((w) => standardFall([[...w]], [[w.endsWith('0') ? 'Y' : 'N']], `w = ${w}`)), ['#', '0', '1', 'Y', 'N'], 'Question 3 as a machine: it should decide the language of even binary numbers, i.e. s, #w[#] ⊢* h, #Y[#] for even and h, #N[#] for odd binary numbers w. It is tested with all w ∈ {0, 1}* of length 1 to 5 (leading zeros are allowed).'),
  // ------------------------------------------------------------------ Kapitel 7
  Z7_1: {
    art: 'goedelg',
    aufforderung: 'Gib die Gödelnummer als Ziffernfolge ein (V = 1, T = 2, | = 3, ( = 4, ) = 5, Komma = 6, ; = 7, → = 8). Du kannst auch das Gödelwort eingeben.',
    aufforderungEn: 'Enter the Gödel number as a sequence of digits (V = 1, T = 2, | = 3, ( = 4, ) = 5, comma = 6, ; = 7, → = 8). You can also enter the Gödel word.',
    regeln: 'S -> aA\nA -> bS | b',
  },
  Z7_4: {
    art: 'tm',
    aufforderung: 'Gib deinen deterministischen LBA als Übergangstabelle ein, mit den Randmarkern $ und ¢. Er startet in s₀, $w[a]¢ (Kopf auf dem letzten Zeichen, bei ε auf dem # zwischen den Markern). Getestet wird mit allen w ∈ {a, b}* bis zur Länge 6: Bei ww soll er halten, sonst nicht. Außerdem wird geprüft, dass er nie über $ oder ¢ hinausläuft und sie nicht überschreibt.',
    aufforderungEn: 'Enter your deterministic LBA as a transition table, with the end markers $ and ¢. It starts in s₀, $w[a]¢ (head on the last symbol, for ε on the # between the markers). It is tested with all w ∈ {a, b}* up to length 6: for ww it should halt, otherwise not. It is also checked that it never runs beyond $ or ¢ and does not overwrite them.',
    spec: {
      lba: true,
      faelle: () => woerterBis(['a', 'b'], 6).map((w) => {
        const drin = w.length % 2 === 0 && w.slice(0, w.length / 2) === w.slice(w.length / 2);
        return lbaFall([...w], drin, `w = ${w || 'ε'}, ${drin ? tl('gehört zu L', 'belongs to L') : tl('gehört nicht zu L', 'does not belong to L')}`);
      }),
    },
  },
  // ------------------------------------------------------------------ Kapitel 8
  Z8_1: {
    art: 'pcp',
    aufforderung: 'Gib eine Lösung als Folge von Steinnummern ein, getrennt durch Leerzeichen, zum Beispiel «1 3 2».',
    aufforderungEn: 'Enter a solution as a sequence of tile numbers, separated by spaces, for example «1 3 2».',
    steine: 'a/aa, aaa/abb, abb/b',
  },
  // ------------------------------------------------------------------ Kapitel 9 (Zertifikate: geprüft wird der Vorschlag, keine Musterlösung)
  C9A7: {
    art: 'zertifikat',
    aufforderung: 'Gib eine Rundreise mit Gewicht höchstens 70 als Knotenfolge ein, zum Beispiel «A C B D».',
    aufforderungEn: 'Enter a tour of weight at most 70 as a sequence of vertices, for example «A C B D».',
    spec: { problem: 'tsp', graph: 'A-B 15, A-C 10, B-C 12, B-D 20, C-D 18', W: 70 },
  },
  Z9_1: {
    art: 'zertifikat',
    aufforderung: 'Gib die vier Personen ein, getrennt durch Leerzeichen oder Komma.',
    aufforderungEn: 'Enter the four people, separated by spaces or commas.',
    spec: { problem: 'clique', graph: 'A-B, A-C, A-F, B-D, B-E, B-G, C-D, C-F, D-E, D-G, E-F, E-G, F-G', k: 4 },
  },
  Z9_2: {
    art: 'zertifikat',
    aufforderung: 'Gib die Kreuzungen mit Kamera ein, getrennt durch Leerzeichen oder Komma.',
    aufforderungEn: 'Enter the crossroads with a camera, separated by spaces or commas.',
    spec: { problem: 'vc', graph: 'A-B, A-C, B-C, B-D, C-E, D-E, D-F, E-F', k: 4 },
  },
  Z9_3: {
    art: 'zertifikat',
    aufforderung: 'Gib die Termine ein, zum Beispiel «Mathe=1, Prog=2, …».',
    aufforderungEn: 'Enter the dates, for example «Mathe=1, Prog=2, …».',
    spec: { problem: 'faerbung', graph: 'Mathe-Prog, Mathe-TI, Prog-TI, TI-DB, DB-BWL, BWL-Mathe, Prog-Engl, Engl-DB', k: 3 },
  },
  Z9_4: {
    art: 'zertifikat',
    aufforderung: 'Gib deine Belegung ein, zum Beispiel «x1=1, x2=0, x3=1, x4=0».',
    aufforderungEn: 'Enter your assignment, for example «x1=1, x2=0, x3=1, x4=0».',
    spec: { problem: 'sat', formel: '(x1 ∨ x2) ∧ (¬x1 ∨ x3) ∧ (¬x2 ∨ ¬x3) ∧ (x3 ∨ x4) ∧ (¬x4 ∨ ¬x1)' },
  },
  Z9_5: {
    art: 'zertifikat',
    aufforderung: 'Gib die Kosten der ausgewählten Projekte ein, getrennt durch Leerzeichen, Komma oder +.',
    aufforderungEn: 'Enter the costs of the selected projects, separated by spaces, commas or +.',
    spec: { problem: 'subsetsum', zahlen: [17, 23, 31, 42, 56, 64, 75, 88], ziel: 200 },
  },
  Z9_6: {
    art: 'zertifikat',
    aufforderung: 'Gib den Rundgang als Folge der Räume ein, zum Beispiel «A B C …».',
    aufforderungEn: 'Enter the tour as a sequence of rooms, for example «A B C …».',
    spec: { problem: 'hamilton', graph: 'A-B, B-C, C-D, D-A, E-F, F-G, G-H, H-E, A-E, B-F, C-G, D-H' },
  },
  // ------------------------------------------------------------------ Kapitel 5
  C5_1A2: gram(ab, (w) => w.length > 0 && anzahl(w, 'b') === 2 * anzahl(w, 'a'),
    (w) => (w === '' ? tl('L enthält nur Wörter mit mindestens einem Zeichen', 'L only contains words with at least one symbol') : tl(`es enthält ${anzahl(w, 'a')}-mal a und ${anzahl(w, 'b')}-mal b`, `it contains ${anzahl(w, 'a')} a's and ${anzahl(w, 'b')} b's`)), 9),
  C5_1A3: gram(ab, (w) => !istGeradesPalindrom(w),
    (w) => tl(`«${w || 'ε'}» = uuᴿ mit u = «${w.slice(0, w.length / 2) || 'ε'}»`, `«${w || 'ε'}» = uuᴿ with u = «${w.slice(0, w.length / 2) || 'ε'}»`), 8),
  C5_1A4: {
    ...gram(ab, (w) => w.length === 8 && istGeradesPalindrom(w),
      (w) => (w.length !== 8 ? tl(`es hat die Länge ${w.length}, nicht 8`, `it has length ${w.length}, not 8`) : tl('es ist nicht von der Form vvᴿ', 'it is not of the form vvᴿ')), 8, 'Teil 1. ', 'Part 1. '),
    ableitung: { wort: 'abbaabba', aufforderung: 'Teil 2: Ableitung von abbaabba mit deiner Grammatik (eine Satzform pro Zeile oder getrennt durch ⇒). Den Baum dazu zeichnest du selbst:' },
  },
  C5_1A6: gram(ab, formA6, () => tl('es hat nicht die Form aⁿbᵐaⁿ⁺ᵐ', 'it does not have the form aⁿbᵐaⁿ⁺ᵐ'), 8),
  C5_2A2_1: pda(ab, (w) => { const m = w.match(/^(a+)(b+)$/); return !!m && m[2].length <= 2 * m[1].length; },
    (w, soll) => (soll ? tl(`«${w}» = aⁿbᵐ mit n, m ≥ 1 und m ≤ 2n`, `«${w}» = aⁿbᵐ with n, m ≥ 1 and m ≤ 2n`) : tl(`«${w || 'ε'}» ist nicht von der Form aⁿbᵐ mit n, m ≥ 1 und m ≤ 2n`, `«${w || 'ε'}» is not of the form aⁿbᵐ with n, m ≥ 1 and m ≤ 2n`)), 7, 'Teil 1, Sprache L₁. ', 'Part 1, language L₁. '),
  C5_2A2_2: pda(ab, (w) => { const m = w.match(/^(a+)(b+)$/); return !!m && m[1].length <= m[2].length && m[2].length <= 2 * m[1].length; },
    (w, soll) => (soll ? tl(`«${w}» = aⁿbᵐ mit n ≤ m ≤ 2n`, `«${w}» = aⁿbᵐ with n ≤ m ≤ 2n`) : tl(`«${w || 'ε'}» ist nicht von der Form aⁿbᵐ mit n, m ≥ 1 und n ≤ m ≤ 2n`, `«${w || 'ε'}» is not of the form aⁿbᵐ with n, m ≥ 1 and n ≤ m ≤ 2n`)), 7, 'Teil 2, Sprache L₂. ', 'Part 2, language L₂. '),
  C5_2A4: pda(abc, formA4,
    (w, soll) => (soll ? tl(`«${w || 'ε'}» = aᵐc^q bⁿaᵖ mit m = n + p und q gerade`, `«${w || 'ε'}» = aᵐc^q bⁿaᵖ with m = n + p and q even`) : tl(`«${w}» ist nicht von der Form aᵐc^q bⁿaᵖ mit m = n + p und geradem q`, `«${w}» is not of the form aᵐc^q bⁿaᵖ with m = n + p and even q`)), 6),
  C5_2A5: pda(ab, (w) => /^(aab)*$/.test(w), (w, soll) => (soll ? `«${w || 'ε'}» = (a²b)ⁿ` : tl(`«${w}» ist nicht von der Form (a²b)ⁿ`, `«${w}» is not of the form (a²b)ⁿ`)), 9, 'Teil 1, Kellerautomat A₁. ', 'Part 1, pushdown automaton A₁. '),
  // Kurzaufgaben zum Prüfungsdialog (P5_…)
  P5_1_1: gram(ab, (w) => w === rev(w), () => tl('es ist kein Palindrom', 'it is not a palindrome'), 9, 'Teil 1. ', 'Part 1. '),
  P5_2_2: gram(['a', '+', '*'], (w) => /^a([+*]a)*$/.test(w), (w) => tl(`«${w || 'ε'}» ist kein Ausdruck aus a, + und *`, `«${w || 'ε'}» is not an expression made of a, + and *`), 7,
    'Teil 2. Geprüft wird nur, ob deine Grammatik dieselbe Sprache erzeugt. Ob sie eindeutig ist, musst du selbst begründen. ',
    'Part 2. The check only tests whether your grammar generates the same language. Whether it is unambiguous you have to justify yourself. '),
  P5_3_1: pda(ab, (w) => anzahl(w, 'a') === anzahl(w, 'b'), (w) => tl(`«${w || 'ε'}» enthält ${anzahl(w, 'a')}-mal a und ${anzahl(w, 'b')}-mal b`, `«${w || 'ε'}» contains ${anzahl(w, 'a')} a's and ${anzahl(w, 'b')} b's`), 8, 'Teil 1. ', 'Part 1. '),
  P5_3_2: pda(ab, (w) => w.length % 2 === 0 && w === rev(w), (w, soll) => (soll ? `«${w || 'ε'}» = wwᴿ` : tl(`«${w}» ist nicht von der Form wwᴿ`, `«${w}» is not of the form wwᴿ`)), 8, 'Teil 2. ', 'Part 2. '),
  C5_5A2_1: gram(['a', 'b', 'c'], (w) => { const m = w.match(/^(a+)(b+)(a+)$/); return !!m && m[3].length === 2 * m[1].length; },
    () => tl('es hat nicht die Form aⁿbᵐa²ⁿ mit n, m ≥ 1', 'it does not have the form aⁿbᵐa²ⁿ with n, m ≥ 1'), 8, 'Falls du meinst, dass L₁ kontextfrei ist: Gib deine Grammatik ein. ', 'If you think that L₁ is context-free: enter your grammar. '),
  C5_5A2_2: gram(['a', 'b', 'c'], (w) => anzahl(w, 'a') === anzahl(w, 'b') && anzahl(w, 'c') === 2 * anzahl(w, 'a'),
    (w) => tl(`es enthält ${anzahl(w, 'a')}-mal a, ${anzahl(w, 'b')}-mal b und ${anzahl(w, 'c')}-mal c`, `it contains ${anzahl(w, 'a')} a's, ${anzahl(w, 'b')} b's and ${anzahl(w, 'c')} c's`), 6, 'Falls du meinst, dass L₂ kontextfrei ist: Gib deine Grammatik ein. ', 'If you think that L₂ is context-free: enter your grammar. '),
};

// Sprachen der Kreuzworträtsel (C3_1A10 und C3_1A11), direkt aus der Aufgabenstellung
const kreuzwort3: KreuzwortSprachen = {
  L1: { regeln: 'S -> cA\nA -> cA | cB | Ba | a\nB -> A | ε | a' },
  L2: { regeln: 'S -> ACB\nA -> b\nB -> bC | Cbb | bCb\nC -> cC | c' },
  L3: { regeln: 'S -> bcS | bcA\nA -> Bε | ba\nB -> bC\nC -> ac | aca' },
  L4: { gehoert: (w) => ['abc', 'bca', 'cab'].some((x) => w === x + [...x].reverse().join('')) },
  L5: { gehoert: (w) => /^(aab*|ababa|(ab)+c*ba)$/.test(w) },
  L6: { gehoert: (w) => /^a[bc]a[bc]a[bc]$/.test(w) && /^aba(bbb|bac|cab)$/.test(w) },
};
// Sprachen der Kreuzworträtsel in C4_1A54: die in der Aufgabe gezeichneten Automaten L1 bis L9
const kreuzwort4: KreuzwortSprachen = Object.fromEntries(Object.entries(automaten4).map(([name, a]) => {
  const m = maschine(parseAutomat(a.zustaende, a.kanten));
  return [name, { gehoert: (w: string) => akzeptiert(m, w) }];
}));
export const KREUZWORT: Record<string, KreuzwortSprachen> = { C3_1A10: kreuzwort3, C3_1A11: kreuzwort3, C4_1A54: kreuzwort4 };
