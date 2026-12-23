/**
 * Lernreise: Zuordnung aller Inhalte zu Wochen (Etappen), Reihenfolge, Dauer und Stufe.
 *
 * Hier stehen KEINE Inhalte, nur Verweise auf vorhandene Seiten. Titel, Links und Kartennummern löst
 * src/lib/reise/aufloesen.ts beim Build auf und prüft dabei, dass jeder Verweis stimmt (Deutsch und Englisch) und dass
 * jeder Abschnitt und jede Aufgabe der benutzten Seiten genau einmal vorkommt (oder unten in SPAETER / OHNE steht).
 *
 * Seitenteile: 0 = alles vor der ersten ##-Überschrift, 1 = erster ##-Abschnitt, 2 = zweiter …
 *   Die Zählung gilt in beiden Sprachen, deshalb müssen DE und EN gleich viele ##-Überschriften haben.
 *
 * Rang = Reihenfolge, in der der Planer die Woche füllt:
 *   0 Lesen · 1 Karten, ★-Aufgaben, Selbsttest, Leitfrage · 2 ausgewählte ★★-Aufgabe mit Lösungsprüfung
 *   3 Beweise · 4 weitere ★★ · 5 ★★★
 *   Kern = Rang 0 und 1, Vertiefung = 2 bis 4, Gipfel = 5.
 *
 * IDs landen im Lernstand der Studierenden: nach der Veröffentlichung nicht mehr umbenennen.
 */
export type Art = 'lesen' | 'beweis' | 'aufgabe' | 'karten' | 'selbsttest' | 'leitfrage';
export type Rang = 0 | 1 | 2 | 3 | 4 | 5;
interface Basis { id: string; min: number; rang: Rang }
export type SchrittDef = Basis & (
  | { art: 'lesen' | 'beweis' | 'selbsttest'; seite: string; teile: number[] }
  | { art: 'aufgabe'; seite: string; aufgabe: string }
  /** ohne: Karten (Position innerhalb des Abschnitts, ab 0), die erst in einer späteren Woche dran sind */
  | { art: 'karten'; deck: string; abschnitte: string[]; ohne?: Record<string, number[]> }
  | { art: 'leitfrage'; pool: string; nr: number }
);

const lesen = (id: string, seite: string, teile: number[], min: number): SchrittDef => ({ id, art: 'lesen', seite: `skript/${seite}`, teile, min, rang: 0 });
const beweis = (id: string, seite: string, teile: number[], min: number): SchrittDef => ({ id, art: 'beweis', seite: `skript/${seite}`, teile, min, rang: 3 });
const test = (id: string, seite: string, teile: number[], rang: Rang): SchrittDef => ({ id, art: 'selbsttest', seite: `skript/${seite}`, teile, min: 10, rang });
/** Sterne 1–3 bestimmen Dauer und Rang; anker = die ★★-Aufgabe, die auch in knappen Plänen vorkommt. */
const aufgabe = (nr: string, sterne: 1 | 2 | 3, anker = false): SchrittDef => ({
  id: `a-${nr}`, art: 'aufgabe', seite: `uebungen/kapitel-${nr[1]}`, aufgabe: nr,
  min: [10, 20, 35][sterne - 1], rang: ([1, anker ? 2 : 4, 5] as Rang[])[sterne - 1],
});
const karten = (id: string, deck: string, abschnitte: string[], min: number, ohne?: Record<string, number[]>): SchrittDef =>
  ({ id, art: 'karten', deck, abschnitte, ohne, min, rang: 1 });
const leitfrage = (id: string, pool: string, nr: number): SchrittDef => ({ id, art: 'leitfrage', pool, nr, min: 8, rang: 1 });

export const SCHRITTE: Record<number, SchrittDef[]> = {
  1: [
    lesen('w1-informatik', 'einfuehrung', [1], 5),
    lesen('w1-theorie', 'einfuehrung', [2, 3], 8),
    test('w1-test', 'grundlagen/index', [0, 1], 0),
    lesen('w1-mengen', 'grundlagen/mengen', [0], 10),
    karten('w1-k-mengen', 'grundlagen', ['mengen'], 5),
    lesen('w1-beweisen', 'grundlagen/beweistechniken', [0, 1], 6),
    lesen('w1-relationen', 'grundlagen/relationen', [0, 1], 13),
    aufgabe('C2_1A4', 1),
    lesen('w1-klassen', 'grundlagen/relationen', [2], 6),
    aufgabe('C2_1A5', 1),
    lesen('w1-abbildungen', 'grundlagen/abbildungen', [1], 6),
    karten('w1-k-relationen', 'grundlagen', ['relationen', 'abbildungen'], 9, { abbildungen: [1, 2, 3] }),
  ],
  2: [
    lesen('w2-woerter', 'formale-sprachen/woerter-sprachen', [0], 12),
    karten('w2-k-woerter', 'formale-sprachen', ['woerter-sprachen'], 7, { 'woerter-sprachen': [7] }),
    aufgabe('C2_1A6', 1),
    aufgabe('C3_1A1', 1),
    aufgabe('C3_1A2', 1),
    aufgabe('C2_1A7', 2),
    lesen('w2-induktion', 'grundlagen/beweistechniken', [3, 4], 6),
    aufgabe('C2_1A1', 1),
    aufgabe('C2_1A3', 2),
    aufgabe('C2_1A2', 2),
    lesen('w2-beispiele', 'formale-sprachen/einfuehrende-beispiele', [0], 6),
    lesen('w2-programmiersprache', 'formale-sprachen/einfuehrende-beispiele', [1], 13),
    lesen('w2-grammatiken', 'formale-sprachen/grammatiken', [0], 12),
    aufgabe('C3_1A6', 1),
    aufgabe('C3_1A4', 1),
    karten('w2-k-grammatiken', 'formale-sprachen', ['grammatiken'], 6),
    beweis('w2-b-grammatiken', 'formale-sprachen/grammatiken', [0], 4),
    aufgabe('C3_1A7', 2),
    lesen('w2-chomsky', 'formale-sprachen/chomsky-hierarchie', [0, 1], 8),
    lesen('w2-chomsky-beispiele', 'formale-sprachen/chomsky-hierarchie', [2], 7),
    aufgabe('C3_1A3', 1),
    aufgabe('C3_1A9', 2, true),
    lesen('w2-leeres-wort', 'formale-sprachen/chomsky-hierarchie', [3], 6),
    karten('w2-k-chomsky', 'formale-sprachen', ['chomsky-hierarchie'], 9),
    aufgabe('C3_1A10', 2),
    aufgabe('C3_1A11', 2),
    aufgabe('C3_1A8', 3),
    test('w2-test', 'formale-sprachen/index', [0, 1], 1),
    leitfrage('w2-frage', 'kapitel-3', 3),
  ],
  3: [
    lesen('w3-getraenke', 'endliche-automaten/getraenkeautomat', [0, 1], 8),
    lesen('w3-erkennen', 'endliche-automaten/getraenkeautomat', [2], 6),
    lesen('w3-dea', 'endliche-automaten/dea', [0], 15),
    beweis('w3-b-dea', 'endliche-automaten/dea', [0], 4),
    karten('w3-k-dea', 'endliche-automaten', ['dea'], 4),
    aufgabe('C4_1A1', 1),
    lesen('w3-konstruieren', 'endliche-automaten/dea', [1], 9),
    aufgabe('C4_1A5', 1),
    aufgabe('C4_1A4', 1),
    aufgabe('C4_1A8', 1),
    aufgabe('C4_1A10', 1),
    aufgabe('C4_1A10a', 2, true),
    aufgabe('C4_1A53', 1),
    aufgabe('C4_1A3', 2),
    aufgabe('C4_1A51', 2),
    aufgabe('C4_1A52', 2),
    aufgabe('C4_1A7', 2),
    aufgabe('C4_1A54', 2),
    lesen('w3-ndea', 'endliche-automaten/ndea', [0], 12),
    aufgabe('C4_1A2', 1),
    lesen('w3-erreichbar', 'endliche-automaten/ndea', [1], 12),
    beweis('w3-b-erreichbar', 'endliche-automaten/ndea', [1], 3),
    aufgabe('C4_1A12', 1),
    karten('w3-k-ndea', 'endliche-automaten', ['ndea'], 4),
    aufgabe('C4_1A6', 1),
    lesen('w3-warum', 'endliche-automaten/ndea', [2], 6),
    lesen('w3-potenz', 'endliche-automaten/potenzmengenkonstruktion', [0], 4),
    lesen('w3-potenz-beispiele', 'endliche-automaten/potenzmengenkonstruktion', [1], 17),
    beweis('w3-b-potenz', 'endliche-automaten/potenzmengenkonstruktion', [0], 9),
    aufgabe('C4_1A9', 1),
    karten('w3-k-potenz', 'endliche-automaten', ['potenzmengenkonstruktion'], 3),
    aufgabe('C4_1A13', 2),
    leitfrage('w3-frage', 'kapitel-4', 3),
  ],
};

/** Bewusst noch nicht eingeplant, mit der vorgesehenen Woche (gehört zu Seiten, die die Reise schon benutzt). */
export const SPAETER: { seite: string; teile?: number[]; aufgaben?: string[]; woche: number }[] = [
  { seite: 'skript/grundlagen/abbildungen', teile: [2], woche: 12 }, // Abzählbarkeit
  { seite: 'skript/grundlagen/beweistechniken', teile: [2], woche: 5 }, // Widerspruch
  { seite: 'skript/grundlagen/beweistechniken', teile: [5, 6], woche: 12 }, // Diagonalisierung, Reduktion
  { seite: 'skript/formale-sprachen/woerter-sprachen', teile: [1], woche: 12 }, // Abzählbarkeit von Σ*
  { seite: 'skript/endliche-automaten/index', teile: [0, 1], woche: 6 }, // Selbsttest zum ganzen Kapitel
  { seite: 'uebungen/kapitel-2', aufgaben: ['C2_6A1'], woche: 12 }, // Reduktion
  { seite: 'uebungen/kapitel-4', aufgaben: ['C4_1A11'], woche: 4 }, // braucht ε-Kanten
  { seite: 'uebungen/kapitel-4', aufgaben: ['C4_1A50'], woche: 5 }, // Produktautomat
  { seite: 'uebungen/kapitel-4', aufgaben: ['C4_2A1', 'C4_2A2', 'C4_2A3', 'C4_2A4', 'C4_2A5', 'C4_3A1', 'C4_3A2', 'C4_3A3', 'C4_3A4', 'C4_3A5', 'C4_3A6', 'C4_3A7'], woche: 4 },
  { seite: 'uebungen/kapitel-4', aufgaben: ['C4_4A1', 'C4_4A2', 'C4_4A3', 'C4_4A4', 'C4_4A5', 'C4_4A6', 'C4_4A7', 'C4_5A1', 'C4_5A2', 'C4_5A3', 'C4_5A4', 'C4_5A5', 'C4_5A6', 'C4_5A7'], woche: 5 },
  { seite: 'uebungen/kapitel-4', aufgaben: ['C4_6A1', 'C4_6A2', 'C4_6A3', 'C4_6A4', 'C4_6A5', 'C4_6A6', 'C4_6A7', 'C4_6A8', 'C4_6A9', 'C4_6A10', 'C4_6A11', 'C4_7A1', 'P4_1', 'P4_2', 'P4_3', 'P4_4'], woche: 6 },
];

/** Seitenteile ohne Lernstoff: Linklisten, Literatur, leere Einleitungen. */
export const OHNE: { seite: string; teile: number[] }[] = [
  { seite: 'skript/einfuehrung', teile: [0] },
  { seite: 'skript/grundlagen/index', teile: [2, 3, 4] },
  { seite: 'skript/grundlagen/mengen', teile: [1] },
  { seite: 'skript/grundlagen/relationen', teile: [3] },
  { seite: 'skript/grundlagen/abbildungen', teile: [0, 3] },
  { seite: 'skript/formale-sprachen/index', teile: [2, 3] },
  { seite: 'skript/endliche-automaten/index', teile: [2, 3] },
];

export interface Etappe {
  nr: number; de: string; en: string; frageDe: string; frageEn: string;
  /** Freiwillige Extras, zählen nicht zum Zeitbudget */
  extras?: { pfad: string; de: string; en: string }[];
}
export const ETAPPEN: Etappe[] = [
  { nr: 1, de: 'Aufbruch', en: 'Setting out', frageDe: 'Womit rechnet die Theorie?', frageEn: 'What does theory calculate with?', extras: [
    { pfad: 'spielhalle/begriffsknacker/', de: 'Spiel: Begriffsknacker', en: 'Game: Term cracker' },
    { pfad: 'skript/grundlagen/algebra-zahlentheorie/', de: 'Abstecher: Algebra und Zahlentheorie', en: 'Detour: algebra and number theory' },
  ] },
  { nr: 2, de: 'Sprachen bauen', en: 'Building languages', frageDe: 'Wie beschreibt man unendlich viele Wörter?', frageEn: 'How do you describe infinitely many words?', extras: [
    { pfad: 'spielhalle/wort-golf/', de: 'Spiel: Wort-Golf', en: 'Game: Word golf' },
    { pfad: 'skript/formale-sprachen/spielplatz/', de: 'Grammatik-Spielplatz', en: 'Grammar playground' },
    { pfad: 'skript/formale-sprachen/lindenmayer/', de: 'Abstecher: Lindenmayer-Systeme', en: 'Detour: Lindenmayer systems' },
  ] },
  { nr: 3, de: 'Erste Maschinen', en: 'First machines', frageDe: 'Was kann man ohne Speicher erkennen?', frageEn: 'What can you recognise without memory?', extras: [
    { pfad: 'spielhalle/automaten-detektiv/', de: 'Spiel: Automaten-Detektiv', en: 'Game: Automaton detective' },
    { pfad: 'skript/endliche-automaten/werkstatt/', de: 'Automaten-Werkstatt', en: 'Automaton workshop' },
  ] },
  { nr: 4, de: 'Viele Gesichter', en: 'Many faces', frageDe: 'Wie viele Beschreibungen hat eine Sprache?', frageEn: 'How many descriptions does a language have?' },
  { nr: 5, de: 'Grenzen', en: 'Limits', frageDe: 'Was schafft kein endlicher Automat?', frageEn: 'What can no finite automaton do?' },
  { nr: 6, de: 'So klein wie möglich', en: 'As small as possible', frageDe: 'Wann sind zwei Automaten gleich?', frageEn: 'When are two automata the same?' },
  { nr: 7, de: 'Verschachtelung', en: 'Nesting', frageDe: 'Wie versteht ein Compiler Klammern?', frageEn: 'How does a compiler understand brackets?' },
  { nr: 8, de: 'Der Keller', en: 'The stack', frageDe: 'Was bringt ein Stapel Gedächtnis?', frageEn: 'What does a stack of memory add?' },
  { nr: 9, de: 'Vom Keller zum Band', en: 'From stack to tape', frageDe: 'Warum reicht der Stapel nicht?', frageEn: 'Why is the stack not enough?' },
  { nr: 10, de: 'Die Universalmaschine', en: 'The universal machine', frageDe: 'Was heißt berechnen?', frageEn: 'What does it mean to compute?' },
  { nr: 11, de: 'Die ganze Landkarte', en: 'The whole map', frageDe: 'Wo steht jede Sprache?', frageEn: 'Where does each language belong?' },
  { nr: 12, de: 'Das Unmögliche', en: 'The impossible', frageDe: 'Welche Frage beantwortet kein Programm?', frageEn: 'Which question can no program answer?' },
  { nr: 13, de: 'Unmöglich oder nur langsam?', en: 'Impossible or just slow?', frageDe: 'Was kostet eine Lösung?', frageEn: 'What does a solution cost?' },
  { nr: 14, de: 'Der Gipfel', en: 'The summit', frageDe: 'Ist Finden schwerer als Prüfen?', frageEn: 'Is finding harder than checking?' },
];
/** Wochen, zu denen es schon Einheiten gibt */
export const WOCHEN = Object.keys(SCHRITTE).map(Number).sort((a, b) => a - b);

/** Kurze Namen für die Aufgaben (nur Thema, kein Lösungshinweis): die Übungsseiten nennen bloß die Nummer. */
export const AUFGABEN: Record<string, [de: string, en: string]> = {
  C2_1A1: ['Größe der Potenzmenge', 'Size of the power set'], C2_1A2: ['Blätter im Binärbaum', 'Leaves of a binary tree'],
  C2_1A3: ['Länge verketteter Wörter', 'Length of concatenated words'], C2_1A4: ['Gleich große Mengen', 'Sets of equal size'],
  C2_1A5: ['Rest beim Teilen durch 3', 'Remainder modulo 3'], C2_1A6: ['Welche Wörter liegen in L*?', 'Which words are in L*?'],
  C2_1A7: ['Verkettung und Mengenoperationen', 'Concatenation and set operations'],
  C3_1A1: ['Sprachen beschreiben', 'Describing languages'], C3_1A2: ['Mit Sprachen rechnen', 'Calculating with languages'],
  C3_1A3: ['Grammatik der natürlichen Zahlen', 'Grammar of the natural numbers'], C3_1A4: ['Arithmetische Ausdrücke', 'Arithmetic expressions'],
  C3_1A6: ['Klammern ableiten', 'Deriving brackets'], C3_1A7: ['Nachweis für eine Grammatik', 'Proof for a grammar'],
  C3_1A8: ['Gleich viele a und b', 'As many a’s as b’s'], C3_1A9: ['Wörter ohne bbbb', 'Words without bbbb'],
  C3_1A10: ['Kreuzworträtsel', 'Crossword'], C3_1A11: ['Zweites Kreuzworträtsel', 'Second crossword'],
  C4_1A1: ['Paritätscode', 'Parity code'], C4_1A2: ['Einen Automaten untersuchen', 'Examining an automaton'],
  C4_1A3: ['Wolf, Ziege, Kohlkopf', 'Wolf, goat, cabbage'], C4_1A4: ['Drei kleine Automaten', 'Three small automata'],
  C4_1A5: ['Nur „Bahnhof“ verstehen', 'Understanding only “Bahnhof”'], C4_1A6: ['Wörter rückwärts', 'Words in reverse'],
  C4_1A7: ['Endliche Sprachen', 'Finite languages'], C4_1A8: ['Gerade viele Nullen und Einsen', 'Even numbers of zeros and ones'],
  C4_1A9: ['Vom NDEA zum DEA', 'From NFA to DFA'], C4_1A10: ['Teilbare Dualzahlen', 'Divisible binary numbers'],
  C4_1A10a: ['Durch 5 teilbar', 'Divisible by 5'], C4_1A12: ['Zustände eines Automaten untersuchen', 'Examining the states of an automaton'],
  C4_1A13: ['Automat aus einer Tabelle', 'An automaton from a table'], C4_1A51: ['Automaten konstruieren und begründen', 'Constructing and justifying automata'],
  C4_1A52: ['Drei Zeichen zugleich zählen', 'Counting three symbols at once'], C4_1A53: ['Wasser umfüllen', 'Pouring water'],
  C4_1A54: ['Kreuzworträtsel mit Automaten', 'Crossword with automata'],
};
