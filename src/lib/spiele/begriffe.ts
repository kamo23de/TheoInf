// Begriffsknacker: Fachwörter aus dem Skript nach dem Prinzip „sechs Versuche, farbige Rückmeldung je Buchstabe“.
// Beschreibungen (textDe/textEn) dienen auch als Tipp, deshalb nennen sie den Begriff selbst nie.
export interface Begriff { k: number; de: string; en: string; link: string; textDe: string; textEn: string }

const B = (k: number, link: string, de: string, en: string, textDe: string, textEn: string): Begriff => ({ k, link: `skript/${link}/`, de, en, textDe, textEn });
export const KAPITEL: [number, string, string][] = [
  [2, 'Grundlagen', 'Foundations'], [3, 'Formale Sprachen', 'Formal languages'], [4, 'Endliche Automaten', 'Finite automata'], [5, 'Kontextfreie Sprachen', 'Context-free languages'],
  [6, 'Turing-Maschinen', 'Turing machines'], [7, 'Sprachklassen', 'Language classes'], [8, 'Berechenbarkeit', 'Computability'], [9, 'Komplexität', 'Complexity'],
];

export const BEGRIFFE: Begriff[] = [
  B(2, 'grundlagen/relationen', 'RELATION', 'RELATION', 'Eine Menge von Paaren. Sie sagt, welche Elemente miteinander in Beziehung stehen.', 'A set of pairs. It says which elements are connected with each other.'),
  B(2, 'grundlagen/abbildungen', 'ABBILDUNG', 'MAPPING', 'Ordnet jedem Element der einen Menge genau ein Element der anderen zu.', 'Assigns to every element of one set exactly one element of another.'),
  B(2, 'grundlagen/mengen', 'TEILMENGE', 'SUBSET', 'Alle ihre Elemente liegen auch in der größeren Menge.', 'All of its elements also belong to the larger set.'),
  B(2, 'grundlagen/abbildungen', 'INJEKTIV', 'INJECTIVE', 'Verschiedene Elemente haben immer verschiedene Bilder.', 'Different elements always have different images.'),
  B(2, 'grundlagen/abbildungen', 'SURJEKTIV', 'SURJECTIVE', 'Jedes Element der Zielmenge wird mindestens einmal getroffen.', 'Every element of the target set is hit at least once.'),
  B(2, 'grundlagen/abbildungen', 'ABZÄHLBAR', 'COUNTABLE', 'So heißt eine unendliche Menge, deren Elemente man mit 0, 1, 2, … durchnummerieren kann.', 'An infinite set whose elements can be numbered 0, 1, 2, … has this property.'),
  B(2, 'grundlagen/graphen', 'KNOTEN', 'VERTEX', 'Ein Punkt in einem Graphen. Kanten verbinden zwei davon.', 'A point in a graph. Edges connect two of them.'),
  B(2, 'grundlagen/beweistechniken', 'INDUKTION', 'INDUCTION', 'Beweistechnik: erst der Anfang, dann der Schluss von n auf n + 1.', 'Proof technique: first the base case, then the step from n to n + 1.'),
  B(2, 'grundlagen/mengen', 'POTENZMENGE', 'POWERSET', 'Die Menge aller Teilmengen. Bei n Elementen hat sie 2ⁿ Elemente.', 'The set of all subsets. For n elements it has 2ⁿ elements.'),
  B(2, 'grundlagen/relationen', 'TRANSITIV', 'TRANSITIVE', 'Aus a ~ b und b ~ c folgt a ~ c.', 'From a ~ b and b ~ c it follows that a ~ c.'),
  B(2, 'grundlagen/relationen', 'REFLEXIV', 'REFLEXIVE', 'Jedes Element steht mit sich selbst in Beziehung.', 'Every element is related to itself.'),

  B(3, 'formale-sprachen/woerter-sprachen', 'ALPHABET', 'ALPHABET', 'Eine endliche, nicht leere Menge von Zeichen, meist Σ genannt.', 'A finite, non-empty set of symbols, usually called Σ.'),
  B(3, 'formale-sprachen/grammatiken', 'GRAMMATIK', 'GRAMMAR', 'Endlich viele Regeln und ein Startsymbol. Zusammen erzeugen sie eine Sprache.', 'Finitely many rules and a start symbol. Together they generate a language.'),
  B(3, 'formale-sprachen/grammatiken', 'ABLEITUNG', 'DERIVATION', 'Eine Folge von Regelanwendungen vom Startsymbol bis zum Wort.', 'A sequence of rule applications from the start symbol to the word.'),
  B(3, 'formale-sprachen/grammatiken', 'TERMINAL', 'TERMINAL', 'Ein Zeichen, das im fertigen Wort stehen bleibt und nicht weiter ersetzt wird.', 'A symbol that stays in the finished word and is not replaced any further.'),
  B(3, 'formale-sprachen/grammatiken', 'VARIABLE', 'VARIABLE', 'Ein Platzhalter in einer Regel, der noch ersetzt werden muss.', 'A placeholder in a rule that still has to be replaced.'),
  B(3, 'formale-sprachen/woerter-sprachen', 'SPRACHE', 'LANGUAGE', 'Irgendeine Teilmenge von Σ*, also eine Menge von Wörtern.', 'Any subset of Σ*, that is, a set of words.'),
  B(3, 'formale-sprachen/chomsky-hierarchie', 'CHOMSKY', 'CHOMSKY', 'Linguist, nach dem die Hierarchie mit den Typen 0 bis 3 benannt ist.', 'Linguist after whom the hierarchy with types 0 to 3 is named.'),
  B(3, 'formale-sprachen/lindenmayer', 'FRAKTAL', 'FRACTAL', 'Ein selbstähnliches Bild, wie es Lindenmayer-Systeme zeichnen können.', 'A self-similar picture of the kind Lindenmayer systems can draw.'),

  B(4, 'endliche-automaten/dea', 'AUTOMAT', 'AUTOMATON', 'Liest ein Wort Zeichen für Zeichen und sagt am Ende Ja oder Nein.', 'Reads a word symbol by symbol and finally says yes or no.'),
  B(4, 'endliche-automaten/dea', 'ZUSTAND', 'STATE', 'Das ganze Gedächtnis eines DEA: Er befindet sich immer in genau einem.', 'The entire memory of a DFA: it is always in exactly one of them.'),
  B(4, 'endliche-automaten/myhill-nerode', 'NERODE', 'NERODE', 'Mit Myhill zusammen Namensgeber des Satzes über die Rechtskongruenz von L.', 'Together with Myhill he gave his name to the theorem on the right congruence of L.'),
  B(4, 'endliche-automaten/regulaere-ausdruecke', 'KLEENE', 'KLEENE', 'Mathematiker, nach dem der Stern in L* benannt ist.', 'Mathematician after whom the star in L* is named.'),
  B(4, 'endliche-automaten/pumping-lemma', 'PUMPING', 'PUMPING', 'Lemma, mit dem man zeigt, dass eine Sprache nicht regulär ist: Ein Mittelstück lässt sich beliebig oft wiederholen.', 'Lemma used to show that a language is not regular: a middle part can be repeated any number of times.'),
  B(4, 'endliche-automaten/minimierung', 'MINIMAL', 'MINIMAL', 'So heißt ein vollständiger DEA, wenn keiner mit weniger Zuständen dieselbe Sprache erkennt.', 'A complete DFA has this property if none with fewer states recognises the same language.'),
  B(4, 'endliche-automaten/regulaere-ausdruecke', 'REGULÄR', 'REGULAR', 'Eigenschaft der Sprachen, die man mit +, Konkatenation und Stern beschreiben kann.', 'Property of the languages that can be described with +, concatenation and star.'),
  B(4, 'endliche-automaten/dea', 'ÜBERGANG', 'TRANSITION', 'Ein Pfeil im Zustandsdiagramm: Zeichen lesen, weitergehen.', 'An arrow in the state diagram: read a symbol, move on.'),
  B(4, 'endliche-automaten/minimierung', 'PARTITION', 'PARTITION', 'Zerlegung einer Menge in disjunkte Klassen. Beim Minimieren wird sie Runde für Runde feiner.', 'Division of a set into disjoint classes. During minimisation it gets finer round by round.'),

  B(5, 'kontextfreie-sprachen/kellerautomaten', 'KELLER', 'STACK', 'Speicher, bei dem man nur das oberste Element sieht: zuletzt hinein, zuerst heraus.', 'Memory in which only the top element is visible: last in, first out.'),
  B(5, 'kontextfreie-sprachen/normalformen', 'GREIBACH', 'GREIBACH', 'Informatikerin mit eigener Normalform: Jede rechte Seite beginnt mit genau einem Terminal.', 'Computer scientist with her own normal form: every right-hand side starts with exactly one terminal.'),
  B(5, 'kontextfreie-sprachen/normalformen', 'NORMALFORM', 'NORMALFORM', 'Eine einheitliche Gestalt aller Regeln, zum Beispiel A → BC und A → a.', 'A uniform shape of all rules, for example A → BC and A → a.'),
  B(5, 'kontextfreie-sprachen/ableitungsbaeume', 'MEHRDEUTIG', 'AMBIGUOUS', 'So heißt eine Grammatik, wenn ein Wort zwei verschiedene Ableitungsbäume hat.', 'A grammar has this property if some word has two different derivation trees.'),
  B(5, 'kontextfreie-sprachen/kellerautomaten', 'PALINDROM', 'PALINDROME', 'Liest sich vorwärts wie rückwärts, zum Beispiel ANNA.', 'Reads the same forwards and backwards, for example ANNA.'),
  B(5, 'kontextfreie-sprachen/einfuehrung', 'KLAMMER', 'BRACKET', 'Zeichen, das immer paarweise auftritt. Richtig geschachtelt ergibt es eine typische kontextfreie Sprache.', 'Symbol that always comes in pairs. Properly nested it gives a typical context-free language.'),
  B(5, 'kontextfreie-sprachen/umformungen', 'NUTZLOS', 'USELESS', 'So heißt ein Symbol, das in keiner Ableitung eines Terminalworts vorkommt.', 'A symbol has this property if it occurs in no derivation of a terminal word.'),
  B(5, 'kontextfreie-sprachen/ableitungsbaeume', 'FRONT', 'YIELD', 'Die Blätter eines Ableitungsbaums, von links nach rechts gelesen.', 'The leaves of a derivation tree, read from left to right.'),
  B(5, 'kontextfreie-sprachen/entscheidbarkeit', 'WORTPROBLEM', 'MEMBERSHIP', 'Die Frage, ob ein gegebenes w in L liegt. CYK beantwortet sie für kontextfreie Sprachen.', 'The question whether a given w belongs to L. CYK answers it for context-free languages.'),

  B(6, 'turing-maschinen/dtm', 'TURING', 'TURING', 'Erdachte 1936 das Modell mit Band, Kopf und endlich vielen Zuständen.', 'Devised the model with tape, head and finitely many states in 1936.'),
  B(6, 'turing-maschinen/universelle-tm', 'GÖDEL', 'GODEL', 'Logiker, nach dem die Nummerierung von Maschinen als Wörter benannt ist (im Englischen hier ohne Umlaut).', 'Logician after whom the numbering of machines as words is named (written here without the umlaut).'),
  B(6, 'turing-maschinen/universelle-tm', 'CHURCH', 'CHURCH', 'Mit Turing zusammen Namensgeber der These, was „berechenbar“ überhaupt bedeutet.', 'Together with Turing he gave his name to the thesis on what “computable” means.'),
  B(6, 'turing-maschinen/universelle-tm', 'UNIVERSELL', 'UNIVERSAL', 'So heißt eine Maschine, die jede andere anhand ihrer Beschreibung simulieren kann.', 'A machine has this property if it can simulate every other one from its description.'),
  B(6, 'turing-maschinen/berechenbar', 'BERECHENBAR', 'COMPUTABLE', 'Eigenschaft einer Funktion, für die es eine Turing-Maschine gibt.', 'Property of a function for which there is a Turing machine.'),
  B(6, 'turing-maschinen/dtm', 'BLANK', 'BLANK', 'Das Zeichen # für eine leere Zelle auf dem Band.', 'The symbol # for an empty cell on the tape.'),
  B(6, 'turing-maschinen/varianten', 'SIMULATION', 'SIMULATION', 'Eine Maschine ahmt eine andere Schritt für Schritt nach. So zeigt man, dass zwei Modelle gleich stark sind.', 'One machine imitates another step by step. This is how two models are shown to be equally powerful.'),
  B(6, 'turing-maschinen/dtm', 'RECHNUNG', 'COMPUTATION', 'Eine Folge von Konfigurationen, jede entsteht aus der vorigen.', 'A sequence of configurations, each arising from the previous one.'),

  B(7, 'sprachklassen/beschraenkt', 'BESCHRÄNKT', 'MONOTONE', 'So heißt eine Grammatik, deren Regeln das Wort nie verkürzen.', 'A grammar has this property if its rules never shorten the word.'),
  B(7, 'sprachklassen/hierarchie', 'HIERARCHIE', 'HIERARCHY', 'Ordnung der Sprachklassen, jede echt in der nächsten enthalten.', 'Order of the language classes, each properly contained in the next.'),
  B(7, 'sprachklassen/lba', 'RANDMARKER', 'ENDMARKER', '$ und ¢: Über sie darf der Kopf eines LBA nicht hinaus.', '$ and ¢: the head of an LBA must not move past them.'),
  B(7, 'sprachklassen/hierarchie', 'ABSCHLUSS', 'CLOSURE', 'Eigenschaft einer Sprachklasse: Eine Operation führt nicht aus ihr heraus.', 'Property of a class of languages: an operation does not lead out of it.'),
  B(7, 'sprachklassen/hierarchie', 'KOMPLEMENT', 'COMPLEMENT', 'Alle Wörter über Σ, die nicht in L liegen.', 'All words over Σ that do not belong to L.'),
  B(7, 'sprachklassen/lba', 'KURODA', 'KURODA', 'Forscher, der zeigte, dass LBA genau die kontextsensitiven Sprachen akzeptieren.', 'Researcher who showed that LBAs accept exactly the context-sensitive languages.'),
  B(7, 'sprachklassen/beschraenkt', 'KONTEXT', 'CONTEXT', 'Die Nachbarn einer Variablen, die bei Typ-1-Regeln stehen bleiben müssen.', 'The neighbours of a variable, which have to stay in place in type 1 rules.'),
  B(7, 'sprachklassen/goedel-grammatik', 'DIAGONALE', 'DIAGONAL', 'Dort in der Tabelle dreht man jede Antwort um und erhält etwas, das in keiner Zeile steht.', 'In this part of the table you flip every answer and get something that is in no row.'),

  B(8, 'berechenbarkeit/reduktion', 'REDUKTION', 'REDUCTION', 'Führt ein Problem auf ein anderes zurück. So überträgt sich Unentscheidbarkeit.', 'Traces one problem back to another. This is how undecidability carries over.'),
  B(8, 'berechenbarkeit/halteproblem', 'COLLATZ', 'COLLATZ', 'Halbieren oder mal 3 plus 1: Ob das immer bei 1 endet, weiß niemand.', 'Halve it or take 3 times plus 1: nobody knows whether this always ends at 1.'),
  B(8, 'berechenbarkeit/pcp', 'DOMINO', 'DOMINO', 'Spielstein mit zwei Hälften, mit dem sich das PCP anschaulich machen lässt.', 'Tile with two halves that is used to picture the PCP.'),
  B(8, 'berechenbarkeit/aufzaehlbar', 'AUFZÄHLBAR', 'ENUMERABLE', 'So heißt eine Sprache (mit dem Vorsatz „rekursiv“), deren Wörter eine Maschine nach und nach ausgeben kann.', 'A language has this property (with “recursively” in front) if a machine can output its words one after another.'),
  B(8, 'berechenbarkeit/aufzaehlbar', 'DOVETAILING', 'DOVETAILING', 'Viele Rechnungen verzahnt laufen lassen, damit eine endlose nicht alle anderen blockiert.', 'Running many computations interleaved so that an endless one does not block all the others.'),
  B(8, 'berechenbarkeit/rice', 'EIGENSCHAFT', 'PROPERTY', 'Der Satz von Rice sagt: Ist sie semantisch und nicht trivial, kann man sie Programmen nicht algorithmisch ansehen.', "Rice's theorem says: if it is semantic and non-trivial, no algorithm can tell whether a program has it."),
  B(8, 'berechenbarkeit/halteproblem', 'TRICK', 'TRICK', 'Name des Programms im Skript, das HALT in einen Widerspruch führt.', 'Name of the program in the lecture notes that leads HALT into a contradiction.'),

  B(9, 'komplexitaet/aufwand', 'LAUFZEIT', 'RUNTIME', 'Zahl der Schritte, abhängig von der Länge der Eingabe.', 'Number of steps, depending on the length of the input.'),
  B(9, 'komplexitaet/klassen', 'POLYNOM', 'POLYNOMIAL', 'Zum Beispiel n³ + 2n. Bleibt der Aufwand darunter, gilt ein Problem als effizient lösbar.', 'For example n³ + 2n. If the cost stays below one, a problem counts as efficiently solvable.'),
  B(9, 'komplexitaet/np-vollstaendig', 'RUCKSACK', 'KNAPSACK', 'NP-vollständiges Packproblem: möglichst viel Wert, begrenztes Gewicht.', 'NP-complete packing problem: as much value as possible, limited weight.'),
  B(9, 'komplexitaet/np-vollstaendig', 'HAMILTON', 'HAMILTON', 'Der nach ihm benannte Kreis besucht jeden Knoten genau einmal.', 'The cycle named after him visits every vertex exactly once.'),
  B(9, 'komplexitaet/einfuehrung', 'HANOI', 'HANOI', 'Stadt im Namen der Türme, für die man 2ⁿ − 1 Züge braucht.', 'City in the name of the towers that take 2ⁿ − 1 moves.'),
  B(9, 'komplexitaet/klassen', 'ZERTIFIKAT', 'CERTIFICATE', 'Ein kurzer Beweis, mit dem man eine Ja-Antwort schnell prüfen kann.', 'A short proof with which a yes answer can be checked quickly.'),
  B(9, 'komplexitaet/np-vollstaendig', 'CLIQUE', 'CLIQUE', 'Gruppe von Knoten, die alle paarweise verbunden sind.', 'Group of vertices that are all connected pairwise.'),
  B(9, 'komplexitaet/np-vollstaendig', 'ERFÜLLBAR', 'SATISFIABLE', 'So heißt eine Formel, wenn eine Belegung sie wahr macht.', 'A formula has this property if some assignment makes it true.'),
  B(9, 'komplexitaet/np-vollstaendig', 'HEURISTIK', 'HEURISTIC', 'Liefert schnell eine brauchbare Lösung, aber ohne Garantie, dass es die beste ist.', 'Quickly gives a usable solution, but with no guarantee that it is the best.'),
];

export type Farbe = 'da' | 'wo' | 'nein';
/** Rückmeldung je Buchstabe: da = richtige Stelle, wo = kommt an anderer Stelle vor (Doppelte nur so oft, wie sie vorkommen). */
export function bewerte(rat: string, ziel: string): Farbe[] {
  const r = [...rat], z = [...ziel], out: Farbe[] = r.map((c, i) => (z[i] === c ? 'da' : 'nein'));
  const rest = z.filter((_, i) => out[i] !== 'da');
  r.forEach((c, i) => { if (out[i] === 'da') return; const k = rest.indexOf(c); if (k >= 0) { out[i] = 'wo'; rest.splice(k, 1); } });
  return out;
}
/** Welche Wörter passen noch zu allen bisherigen Rückmeldungen? */
export const passend = (woerter: string[], versuche: string[], ziel: string) =>
  woerter.filter((w) => w.length === ziel.length && versuche.every((v) => bewerte(v, w).join() === bewerte(v, ziel).join()));

export const VERSUCHE = 6;
export const sterne = (n: number, tipp: boolean) => Math.min(tipp ? 2 : 3, n <= 4 ? 3 : n === 5 ? 2 : 1);

/** Tage seit 1970 nach dem lokalen Kalender */
export const tag = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/** Wort des Tages: für alle dasselbe; jeder Begriff kommt einmal dran, bevor sich einer wiederholt (Schrittweite teilerfremd zur Anzahl). */
export function tagesBegriff(t: number): number {
  const n = BEGRIFFE.length, ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
  let s = 29; while (ggt(s, n) !== 1) s++;
  return (t * s) % n;
}
