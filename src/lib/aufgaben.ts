// Prüfbare Übungsaufgaben. Für jede Aufgabe steht hier nur, was ohnehin in der Aufgabenstellung steht:
// die gesuchte Eigenschaft, eine gegebene Grammatik oder eine Rechenregel. Musterlösungen gehören NICHT hierher,
// denn diese Datei wird mit der Seite ausgeliefert und ist öffentlich lesbar.
//
// Einbinden in einer .mdx-Seite:  <Abgabe aufgabe="C3_1A8" />
// Neue Aufgabe: Eintrag mit passender `art` ergänzen (siehe Typ `Aufgabe`).

import { konkat, type DeaSpec, type GrammatikSpec, type Meldung, zeigeSprache } from './abgabe';

export type Aufgabe =
  | { art: 'grammatik'; aufforderung: string; spec: GrammatikSpec; ableitung?: { wort: string; aufforderung: string } }
  | { art: 'dea'; aufforderung: string; spec: DeaSpec }
  | { art: 'ableitbar'; aufforderung: string; regeln: string; woerter: string[]; tippNicht?: string }
  | { art: 'zerlegung'; aufforderung: string; L: string[]; woerter: string[] }
  | { art: 'partition'; aufforderung: string; menge: number[]; klasse: (x: number) => number; erklaere: (x: number) => string }
  | { art: 'sprachen'; aufforderung: string; felder: string[]; bewerte: (s: Set<string>[]) => Meldung[] };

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
  if (w === '') return 'Das leere Wort ist kein Ausdruck.';
  let tiefe = 0;
  for (const c of w) { tiefe += c === '(' ? 1 : c === ')' ? -1 : 0; if (tiefe < 0) return 'Eine Klammer wird geschlossen, bevor sie geöffnet wurde.'; }
  if (tiefe) return 'Die Klammern sind nicht ausgeglichen.';
  if (w.includes('()')) return 'Es kommt eine leere Klammer «()» vor.';
  if (w[0] === '-') return 'Es beginnt mit einem Minus. Ein Vorzeichen ist bei natürlichen Zahlen nicht vorgesehen, Operatoren stehen immer zwischen zwei Ausdrücken.';
  if (/^[+*/]|\([+\-*/]/.test(w)) return 'Ein Operator steht am Anfang, ihm fehlt der linke Operand.';
  if (/[+\-*/]$|[+\-*/]\)/.test(w)) return 'Ein Operator steht am Ende, ihm fehlt der rechte Operand.';
  if (/[+\-*/]{2}/.test(w)) return 'Zwei Operatoren stehen direkt hintereinander.';
  if (/\d\(|\)\d|\)\(/.test(w)) return 'Zwischen zwei Operanden fehlt ein Operator.';
  return 'Das ist kein korrekt aufgebauter Ausdruck.';
}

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
      if (fremd) m.push({ art: 'hinweis', text: `Die Aufgabe nennt das Alphabet {0, 1}. Dein Beispiel verwendet auch «${[...new Set(fremd)].join('')}». Das ändert nichts am Prinzip, du kannst die Zeichen aber umbenennen.` });
      const schnitt = new Set([...L1].filter((w) => L2.has(w)));
      const links = konkat(L, schnitt);
      const a = konkat(L, L1), b = konkat(L, L2);
      const rechts = new Set([...a].filter((w) => b.has(w)));
      m.push({ art: 'info', text: `L∘(L₁∩L₂) = ${zeigeSprache(links)} und (L∘L₁)∩(L∘L₂) = ${zeigeSprache(a)} ∩ ${zeigeSprache(b)} = ${zeigeSprache(rechts)}.` });
      const extra = [...rechts].filter((w) => !links.has(w));
      if (extra.length) m.push({ art: 'ok', text: `Das ist ein Gegenbeispiel: «${extra[0] || 'ε'}» liegt in (L∘L₁)∩(L∘L₂), aber nicht in L∘(L₁∩L₂).` });
      else m.push({ art: 'fehler', text: 'Hier sind beide Seiten gleich, das ist also noch kein Gegenbeispiel. Tipp: Gesucht ist ein Wort, das sich auf zwei verschiedene Arten als uv mit u ∈ L zerlegen lässt, einmal mit v ∈ L₁ und einmal mit v ∈ L₂.' });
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
      grund: () => 'Das leere Wort ist keine Zahl.',
      hinweis: (w) => (/^0[0-9]/.test(w) ? `Deine Grammatik erzeugt auch Zahlwörter mit führender Null wie «${w}». Das ist hier in Ordnung, schöner ist es ohne.` : null),
      bisLaenge: 3,
      positiv: ['2026', '1000000'],
      zielTyp: { stufe: 3, text: 'Gefragt ist, ob es auch mit einer rechtslinearen Grammatik (Typ 3) geht. Deine Grammatik ist noch nicht rechtslinear.' },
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
      hinweis: (w) => (/(^|\D)0\d/.test(w) ? `Deine Grammatik erzeugt Zahlen mit führender Null, etwa in «${w}». Das ist in Ordnung, ohne wäre es eleganter.` : null),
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
    tippNicht: 'Schau, ob jede schließende Klammer zur zuletzt geöffneten passt.',
  },
  C3_1A8: {
    art: 'grammatik',
    aufforderung: 'Gib deine Grammatik ein. Sie wird mit allen Wörtern über {a, b} bis zur Länge 8 verglichen.',
    spec: {
      alphabet: ['a', 'b'],
      gehoert: (w) => anzahl(w, 'a') === anzahl(w, 'b'),
      grund: (w) => `Es enthält ${anzahl(w, 'a')}-mal a und ${anzahl(w, 'b')}-mal b.`,
      bisLaenge: 8,
    },
  },
  C3_1A9: {
    art: 'grammatik',
    aufforderung: 'Gib eine Grammatik für L ein. Sie wird mit allen Wörtern über {a, b} bis zur Länge 8 verglichen, und du erfährst, welchen Typ sie hat.',
    spec: {
      alphabet: ['a', 'b'],
      gehoert: (w) => w.length >= 1 && !w.includes('bbbb'),
      grund: (w) => (w === '' ? 'L enthält nur Wörter mit mindestens einem Zeichen.' : 'Es enthält das Teilwort bbbb.'),
      bisLaenge: 8,
      positiv: ['aabbbaabbaaabbbaa'],
    },
    ableitung: { wort: 'aabbbaabbaaabbbaa', aufforderung: 'Ableitung von aabbbaabbaaabbbaa mit deiner Grammatik (eine Satzform pro Zeile oder getrennt durch ⇒):' },
  },

  // ------------------------------------------------------------------ Übersicht (Beispielaufgabe)
  'DEA-endet-ab': {
    art: 'dea',
    aufforderung: 'Gib deinen Automaten ein: eine Zeile „Start: …“, eine Zeile „Ende: …“ und pro Übergang eine Zeile „Zustand Zeichen Folgezustand“.',
    spec: {
      alphabet: ['a', 'b'],
      gehoert: (w) => w.endsWith('ab'),
      grund: (w, soll) => (soll ? `«${w}» endet auf ab` : `«${w || 'ε'}» endet nicht auf ab`),
      bisLaenge: 7,
    },
  },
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
export const KREUZWORT: Record<string, KreuzwortSprachen> = { C3_1A10: kreuzwort3, C3_1A11: kreuzwort3 };
