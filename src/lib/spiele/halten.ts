// Hält sie oder hält sie nicht? (Kapitel 8): kleine Turing-Maschinen mit bewiesenem Verhalten und Programme, darunter offene Probleme.
import { laufe, Biber, type Programm, type Tut, type Ergebnis } from './biber';

export type Tipp = 'halt' | 'schleife' | 'wandert' | 'ewig' | 'offen';
export interface TmFrage { art: 'tm'; p: Programm; eingabe: number; erg: Ergebnis; antwort: Tipp }
export interface ProgFrage { art: 'prog'; prog: Prog; antwort: Tipp }
export type Frage = TmFrage | ProgFrage;
/** codeDe/codeEn: Pseudocode, warumDe/warumEn: Begründung nach dem Tipp */
export interface Prog { id: string; antwort: 'halt' | 'ewig' | 'offen'; codeDe: string; codeEn: string; warumDe: string; warumEn: string }

export interface Runde { de: string; en: string; textDe: string; textEn: string; art: 'tm' | 'eingaben' | 'prog'; zustaende?: number; eingabe?: [number, number]; schritte?: [number, number]; pool?: Prog[]; offene?: number }
export const FRAGEN = 5;
export const PROBE = 5; // Schritte pro Probelauf
export const PROBEN = 2;

/** Beweis der Endlosigkeit bis hierher suchen; Maschinen ohne Beweis kommen nicht ins Spiel */
export const klasse = (p: Programm, eingabe: number) => laufe(p, 400, 400, eingabe);

const wuerfel = (n: number, z: () => number) => Math.floor(z() * n);
/** Zufällige Maschine mit genau diesem Verhalten; schritte = [min, max] bis zum Halten bzw. bis das Muster sichtbar ist. */
export function zufallsMaschine(antwort: 'halt' | 'schleife' | 'wandert', n: number, eingabe: number, [lo, hi]: [number, number], z = Math.random): TmFrage {
  for (;;) {
    const p: Programm = Array.from({ length: n }, () => [0, 1].map(() => ({ tut: 'LR#|LR|LR'[wuerfel(9, z)] as Tut, nach: z() < .16 ? -1 : wuerfel(n, z) })));
    if (!p.flat().some((e) => e!.nach < 0)) continue; // ohne Weg zu h wäre die Antwort geschenkt
    const kurz = laufe(p, hi + 2, hi + 2, eingabe);
    if (kurz.ende !== antwort) continue;
    if (kurz.schritte < lo || kurz.schritte > hi) continue;
    // alle Zustände sollen vorkommen
    const b = new Biber(p, eingabe), da = new Set([0]);
    while (b.schritte < kurz.schritte) { b.schritt(); da.add(b.q); }
    if (Array.from({ length: n }, (_, q) => q).some((q) => !da.has(q))) continue;
    return { art: 'tm', p, eingabe, erg: kurz, antwort };
  }
}

/** Eine Maschine, viele Eingaben: läuft über die Striche und merkt sich deren Anzahl modulo k; je Rest ein anderes Schicksal. */
export function restMaschine(k: number, schicksal: ('halt' | 'schleife' | 'wandert')[]): Programm {
  const p: Programm = [[{ tut: 'L', nach: 1 }, { tut: 'L', nach: 1 }]];
  for (let r = 0; r < k; r++) p.push([
    schicksal[r] === 'halt' ? { tut: '#', nach: -1 } : schicksal[r] === 'schleife' ? { tut: '#', nach: r + 1 } : { tut: 'L', nach: r + 1 },
    { tut: 'L', nach: 1 + ((r + 1) % k) },
  ]);
  return p;
}

export const LEICHTE: Prog[] = [
  { id: 'minus3', antwort: 'ewig', codeDe: 'x := 10\nsolange x ≠ 0:\n    x := x − 3', codeEn: 'x := 10\nwhile x ≠ 0:\n    x := x − 3', warumDe: 'x nimmt die Werte 10, 7, 4, 1, −2, … an und springt über die 0 hinweg.', warumEn: 'x takes the values 10, 7, 4, 1, −2, … and jumps over 0.' },
  { id: 'plus2', antwort: 'ewig', codeDe: 'x := 7\nsolange x ungerade ist:\n    x := x + 2', codeEn: 'x := 7\nwhile x is odd:\n    x := x + 2', warumDe: 'Ungerade plus 2 bleibt ungerade. Die Eigenschaft „x ist ungerade“ ändert sich nie, sie ist eine Invariante.', warumEn: 'Odd plus 2 stays odd. The property “x is odd” never changes, it is an invariant.' },
  { id: 'doppelt', antwort: 'halt', codeDe: 'x := 1\nsolange x < 1 000 000:\n    x := 2 · x', codeEn: 'x := 1\nwhile x < 1,000,000:\n    x := 2 · x', warumDe: 'Nach 20 Verdopplungen ist x = 1 048 576.', warumEn: 'After 20 doublings x = 1,048,576.' },
  { id: 'dreieck100', antwort: 'ewig', codeDe: 's := 0, n := 0\nsolange s ≠ 100:\n    n := n + 1\n    s := s + n', codeEn: 's := 0, n := 0\nwhile s ≠ 100:\n    n := n + 1\n    s := s + n', warumDe: 's läuft durch 1, 3, 6, 10, …, 91, 105, … und lässt die 100 aus. Danach wird s nur noch größer.', warumEn: 's runs through 1, 3, 6, 10, …, 91, 105, … and skips 100. From then on s only grows.' },
  { id: 'dreieck120', antwort: 'halt', codeDe: 's := 0, n := 0\nsolange s ≠ 120:\n    n := n + 1\n    s := s + n', codeEn: 's := 0, n := 0\nwhile s ≠ 120:\n    n := n + 1\n    s := s + n', warumDe: '1 + 2 + … + 15 = 15 · 16 / 2 = 120. Nach 15 Durchläufen ist Schluss.', warumEn: '1 + 2 + … + 15 = 15 · 16 / 2 = 120. It stops after 15 rounds.' },
  { id: 'ziffer1', antwort: 'halt', codeDe: 'x := 3\nsolange die letzte Ziffer von x nicht 1 ist:\n    x := 3 · x', codeEn: 'x := 3\nwhile the last digit of x is not 1:\n    x := 3 · x', warumDe: '3, 9, 27, 81: Nach drei Durchläufen endet x auf 1.', warumEn: '3, 9, 27, 81: after three rounds x ends in 1.' },
  { id: 'ziffer0', antwort: 'ewig', codeDe: 'x := 2\nsolange die letzte Ziffer von x nicht 0 ist:\n    x := 2 · x', codeEn: 'x := 2\nwhile the last digit of x is not 0:\n    x := 2 · x', warumDe: 'Die letzten Ziffern wiederholen sich: 2, 4, 8, 6, 2, 4, … Eine 0 kommt nie, denn in einer Zweierpotenz steckt kein Faktor 5.', warumEn: 'The last digits repeat: 2, 4, 8, 6, 2, 4, … There is never a 0, because a power of two has no factor 5.' },
  { id: 'halb1', antwort: 'halt', codeDe: 'x := 1000\nsolange x > 1:\n    falls x gerade: x := x / 2\n    sonst: x := x + 1', codeEn: 'x := 1000\nwhile x > 1:\n    if x is even: x := x / 2\n    else: x := x + 1', warumDe: 'Nach einem „+ 1“ folgt immer eine Halbierung. Für x ≥ 3 ist x nach zwei Schritten also sicher kleiner, irgendwann ist die 1 erreicht. Das klappt mit jedem Startwert.', warumEn: 'A “+ 1” is always followed by a halving. So for x ≥ 3, x is certainly smaller after two steps, and eventually it reaches 1. This works for every start value.' },
  { id: 'halb3', antwort: 'ewig', codeDe: 'x := 9\nsolange x > 1:\n    falls x gerade: x := x / 2\n    sonst: x := x + 3', codeEn: 'x := 9\nwhile x > 1:\n    if x is even: x := x / 2\n    else: x := x + 3', warumDe: '9, 12, 6, 3, 6, 3, …: x bleibt immer durch 3 teilbar und kann deshalb nie 1 werden.', warumEn: '9, 12, 6, 3, 6, 3, …: x always stays divisible by 3, so it can never become 1.' },
  { id: 'fib', antwort: 'halt', codeDe: 'a := 1, b := 1\nsolange b nicht durch 10 teilbar ist:\n    (a, b) := (b, a + b)', codeEn: 'a := 1, b := 1\nwhile b is not divisible by 10:\n    (a, b) := (b, a + b)', warumDe: 'Die Fibonacci-Zahlen 1, 1, 2, 3, 5, 8, … erreichen mit 610 eine Zahl, die auf 0 endet.', warumEn: 'The Fibonacci numbers 1, 1, 2, 3, 5, 8, … reach 610, which ends in 0.' },
  { id: 'zeno', antwort: 'ewig', codeDe: 's := 0, d := 1/2\nsolange s < 1:          (exakte Brüche)\n    s := s + d\n    d := d / 2', codeEn: 's := 0, d := 1/2\nwhile s < 1:            (exact fractions)\n    s := s + d\n    d := d / 2', warumDe: 's ist 1/2, 3/4, 7/8, … und immer kleiner als 1. Mit gerundeten Gleitkommazahlen würde ein echtes Programm dagegen irgendwann anhalten.', warumEn: 's is 1/2, 3/4, 7/8, … and always less than 1. With rounded floating-point numbers, however, a real program would halt at some point.' },
];

export const BERUEHMTE: Prog[] = [
  { id: 'collatz27', antwort: 'halt', codeDe: 'x := 27\nsolange x ≠ 1:\n    falls x gerade: x := x / 2\n    sonst: x := 3 · x + 1', codeEn: 'x := 27\nwhile x ≠ 1:\n    if x is even: x := x / 2\n    else: x := 3 · x + 1', warumDe: 'x steigt bis auf 9232, erreicht aber nach 111 Durchläufen die 1. Ob das für jeden Startwert klappt, weiß niemand (Collatz-Problem). Für die 27 hat man es einfach nachgerechnet.', warumEn: 'x climbs up to 9232 but reaches 1 after 111 rounds. Whether this works for every start value is unknown (Collatz problem). For 27 it has simply been computed.' },
  { id: 'euler', antwort: 'halt', codeDe: 'n := 0\nsolange n² + n + 41 eine Primzahl ist:\n    n := n + 1', codeEn: 'n := 0\nwhile n² + n + 41 is a prime number:\n    n := n + 1', warumDe: 'Für n = 0 bis 39 kommen lauter Primzahlen heraus. Bei n = 40 ist 40² + 40 + 41 = 41², und das Programm hält.', warumEn: 'For n = 0 to 39 the result is always prime. At n = 40 we get 40² + 40 + 41 = 41², and the program halts.' },
  { id: 'fuenfte', antwort: 'halt', codeDe: 'gehe alle positiven ganzen Zahlen (a, b, c, d, e) durch,\nbis a⁵ + b⁵ + c⁵ + d⁵ = e⁵', codeEn: 'go through all positive integers (a, b, c, d, e)\nuntil a⁵ + b⁵ + c⁵ + d⁵ = e⁵', warumDe: 'Euler vermutete, dass es solche Zahlen nicht gibt. 1966 fand ein Computer 27⁵ + 84⁵ + 110⁵ + 133⁵ = 144⁵.', warumEn: 'Euler conjectured that no such numbers exist. In 1966 a computer found 27⁵ + 84⁵ + 110⁵ + 133⁵ = 144⁵.' },
  { id: 'harmonisch', antwort: 'halt', codeDe: 's := 0, n := 0\nsolange s < 100:        (exakte Brüche)\n    n := n + 1\n    s := s + 1/n', codeEn: 's := 0, n := 0\nwhile s < 100:          (exact fractions)\n    n := n + 1\n    s := s + 1/n', warumDe: 'Die Summe 1 + 1/2 + 1/3 + … wächst über jede Grenze, nur sehr langsam. Das Programm braucht rund 1,5 · 10⁴³ Durchläufe. „Dauert unvorstellbar lange“ ist etwas anderes als „hält nie“.', warumEn: 'The sum 1 + 1/2 + 1/3 + … exceeds every bound, only very slowly. The program needs about 1.5 · 10⁴³ rounds. “Takes unimaginably long” is not the same as “never halts”.' },
  { id: 'fermat', antwort: 'ewig', codeDe: 'gehe alle positiven ganzen Zahlen (a, b, c) durch,\nbis a³ + b³ = c³', codeEn: 'go through all positive integers (a, b, c)\nuntil a³ + b³ = c³', warumDe: 'Solche Zahlen gibt es nicht. Das ist der Fall n = 3 des großen Satzes von Fermat, den Wiles 1995 für alle Exponenten n > 2 bewies.', warumEn: 'No such numbers exist. This is the case n = 3 of Fermat’s Last Theorem, which Wiles proved in 1995 for all exponents n > 2.' },
  { id: 'wurzel2', antwort: 'ewig', codeDe: 'gehe alle positiven ganzen Zahlen (p, q) durch,\nbis p² = 2 · q²', codeEn: 'go through all positive integers (p, q)\nuntil p² = 2 · q²', warumDe: 'Dann wäre √2 = p/q ein Bruch. √2 ist aber irrational, das Programm sucht also vergeblich.', warumEn: 'Then √2 = p/q would be a fraction. But √2 is irrational, so the program searches in vain.' },
  { id: 'goldbach', antwort: 'offen', codeDe: 'n := 4\nsolange n Summe zweier Primzahlen ist:\n    n := n + 2', codeEn: 'n := 4\nwhile n is the sum of two primes:\n    n := n + 2', warumDe: 'Das Programm hält genau dann, wenn die Goldbachsche Vermutung von 1742 falsch ist. Sie ist bis heute weder bewiesen noch widerlegt.', warumEn: 'The program halts if and only if Goldbach’s conjecture of 1742 is false. To this day it has been neither proved nor disproved.' },
  { id: 'perfekt', antwort: 'offen', codeDe: 'n := 3\nsolange n ≠ Summe der echten Teiler von n:\n    n := n + 2', codeEn: 'n := 3\nwhile n ≠ sum of the proper divisors of n:\n    n := n + 2', warumDe: 'Gesucht ist eine ungerade vollkommene Zahl. Niemand kennt eine, und niemand kann beweisen, dass es keine gibt.', warumEn: 'It looks for an odd perfect number. Nobody knows one, and nobody can prove that none exists.' },
  { id: 'brocard', antwort: 'offen', codeDe: 'n := 8\nsolange n! + 1 keine Quadratzahl ist:\n    n := n + 1', codeEn: 'n := 8\nwhile n! + 1 is not a perfect square:\n    n := n + 1', warumDe: 'Für n = 4, 5 und 7 klappt es: 25, 121 und 5041 sind Quadratzahlen. Ob es noch ein größeres n gibt, ist offen (Brocards Problem).', warumEn: 'It works for n = 4, 5 and 7: 25, 121 and 5041 are perfect squares. Whether there is a larger n is open (Brocard’s problem).' },
  { id: 'legendre', antwort: 'offen', codeDe: 'n := 1\nsolange zwischen n² und (n + 1)² eine Primzahl liegt:\n    n := n + 1', codeEn: 'n := 1\nwhile there is a prime between n² and (n + 1)²:\n    n := n + 1', warumDe: 'Legendre vermutete, dass dort immer eine Primzahl liegt. Bewiesen ist das nicht, ein Gegenbeispiel kennt man auch nicht.', warumEn: 'Legendre conjectured that there is always a prime in between. This is not proved, and no counterexample is known.' },
];

export const RUNDEN: Runde[] = [
  { de: 'Warmlaufen', en: 'Warm-up', art: 'tm', zustaende: 2, eingabe: [0, 0], schritte: [2, 8],
    textDe: 'Zwei Zustände, leeres Band. Verfolge die Maschine im Kopf, bis sie hält oder sich ein Muster zeigt.', textEn: 'Two states, empty tape. Follow the machine in your head until it halts or a pattern appears.' },
  { de: 'Mit Eingabe', en: 'With input', art: 'tm', zustaende: 2, eingabe: [1, 4], schritte: [3, 14],
    textDe: 'Jetzt stehen Striche auf dem Band. Der Kopf startet direkt rechts daneben.', textEn: 'Now there are strokes on the tape. The head starts directly to their right.' },
  { de: 'Eine Maschine, fünf Eingaben', en: 'One machine, five inputs', art: 'eingaben',
    textDe: 'Fünfmal dieselbe Maschine, nur die Eingabe ändert sich. Finde heraus, wovon ihr Schicksal abhängt.', textEn: 'The same machine five times, only the input changes. Find out what its fate depends on.' },
  { de: 'Drei Zustände', en: 'Three states', art: 'tm', zustaende: 3, eingabe: [0, 0], schritte: [5, 20],
    textDe: 'Ein Zustand mehr, und schon wird das Verhalten unübersichtlich.', textEn: 'One more state, and the behaviour already becomes hard to follow.' },
  { de: 'Drei Zustände mit Eingabe', en: 'Three states with input', art: 'tm', zustaende: 3, eingabe: [1, 4], schritte: [8, 24],
    textDe: 'Achte darauf, was die Maschine auf dem Rückweg vorfindet.', textEn: 'Watch what the machine finds on its way back.' },
  { de: 'Vier Zustände', en: 'Four states', art: 'tm', zustaende: 4, eingabe: [0, 0], schritte: [10, 32],
    textDe: 'Hier lohnt sich Papier. Schreibe die Konfigurationen untereinander.', textEn: 'Paper pays off here. Write the configurations below each other.' },
  { de: 'Kleine Programme', en: 'Small programs', art: 'prog', pool: LEICHTE,
    textDe: 'Programme statt Maschinen. Suche eine Eigenschaft, die sich nie ändert, oder einen Wert, der sicher erreicht wird.', textEn: 'Programs instead of machines. Look for a property that never changes or a value that is certainly reached.' },
  { de: 'Berühmte Programme', en: 'Famous programs', art: 'prog', pool: BERUEHMTE, offene: 2,
    textDe: 'Alle Rechnungen sind exakt, und Speicher gibt es unbegrenzt. Bei manchen Programmen weiß bis heute kein Mensch, ob sie halten.', textEn: 'All calculations are exact and memory is unlimited. For some of these programs nobody knows to this day whether they halt.' },
];

const misch = <T>(x: readonly T[], z: () => number) => x.map((v) => [z(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const ARTEN = ['halt', 'schleife', 'wandert'] as const;

export function fragen(r: Runde, z = Math.random): Frage[] {
  if (r.art === 'prog') {
    const offen = r.offene ? 1 + wuerfel(r.offene + 1, z) : 0;
    const auswahl = [...misch(r.pool!.filter((p) => p.antwort === 'offen'), z).slice(0, offen), ...misch(r.pool!.filter((p) => p.antwort !== 'offen'), z).slice(0, FRAGEN - offen)];
    return misch(auswahl, z).map((prog) => ({ art: 'prog', prog, antwort: prog.antwort }));
  }
  if (r.art === 'eingaben') {
    const p = restMaschine(3, misch(ARTEN, z)), von = wuerfel(2, z);
    // alle drei Reste kommen vor
    let n: number[];
    do n = misch(Array.from({ length: 9 }, (_, i) => i + von), z).slice(0, FRAGEN); while (new Set(n.map((x) => x % 3)).size < 3);
    return n.map((eingabe) => { const erg = klasse(p, eingabe); return { art: 'tm', p, eingabe, erg, antwort: erg.ende as Tipp }; });
  }
  // jede Art mindestens einmal
  const arten = misch([...ARTEN, ARTEN[wuerfel(3, z)], ARTEN[wuerfel(3, z)]], z);
  return arten.map((a) => zufallsMaschine(a, r.zustaende!, r.eingabe![0] + wuerfel(r.eingabe![1] - r.eingabe![0] + 1, z), r.schritte!, z));
}
export const endlosFrage = (serie: number, z = Math.random): Frage => {
  const r = RUNDEN[serie < 3 ? 1 : serie < 8 ? 3 : serie < 14 ? 4 : 5];
  return zufallsMaschine(ARTEN[wuerfel(3, z)], r.zustaende!, r.eingabe![0] + wuerfel(r.eingabe![1] - r.eingabe![0] + 1, z), r.schritte!, z);
};

/** Zeilen für das Raum-Zeit-Bild: Bandausschnitt nach jedem Schritt */
export function verlauf(p: Programm, eingabe: number, schritte: number): { q: number; kopf: number; band: Set<number> }[] {
  const b = new Biber(p, eingabe), out = [{ q: b.q, kopf: b.kopf, band: new Set(b.band.keys()) }];
  while (b.schritte < schritte && b.schritt()) out.push({ q: b.q, kopf: b.kopf, band: new Set(b.band.keys()) });
  return out;
}

/** Richtig ohne Probelauf 3 Punkte, jeder Probelauf kostet einen */
export const punkte = (richtig: boolean, proben: number) => (richtig ? 3 - proben : 0);
/** 0 = nicht bestanden (weniger als 3 richtige) */
export const sterne = (summe: number, richtige: number) => (richtige < 3 ? 0 : summe >= 13 ? 3 : summe >= 9 ? 2 : 1);
