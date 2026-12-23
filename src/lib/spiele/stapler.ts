// Keller-Stapler (Kapitel 5): Kellerautomaten (Format von keller.ts, Akzeptanz über leeren Keller) und die Wörter, die geliefert werden.
// Keine Aufgabe aus den Übungen zu Kapitel 5 vorwegnehmen: Automaten stammen aus dem Skript oder erkennen eigene Sprachen.
export interface Auftrag { de: string; en: string; spracheDe: string; spracheEn: string; hinweisDe: string; hinweisEn: string; pda: string; ja: string[]; nein: string[] }

export const LIEFERUNGEN = 4;
export const AUFTRAEGE: Auftrag[] = [
  { de: 'Erste Schicht', en: 'First shift', spracheDe: 'gleich viele b wie a, erst alle a, dann alle b (mindestens eins)', spracheEn: 'as many b as a, first all a, then all b (at least one)',
    hinweisDe: 'Jedes a legt eine Kiste ab, jedes b holt eine weg. Dieser Automat ist deterministisch, du musst nur die passende Regel finden.', hinweisEn: 'Every a puts down a crate, every b takes one away. This automaton is deterministic, you only need to find the matching rule.',
    pda: 'start: q0\nkeller: Z0\nakzeptanz: leer\nlayout: q0@90,150 q1@330,150\nq0 a Z0 -> q0 AZ0\nq0 a A -> q0 AA\nq0 b A -> q1 eps\nq1 b A -> q1 eps\nq1 eps Z0 -> q1 eps',
    ja: ['ab', 'aabb', 'aaabbb'], nein: ['aab', 'abb', 'aaabb', 'aba'] },
  { de: 'Zwei Sorten Kisten', en: 'Two kinds of crates', spracheDe: 'aⁱ bʲ cʲ dⁱ mit i, j ≥ 1', spracheEn: 'aⁱ bʲ cʲ dⁱ with i, j ≥ 1',
    hinweisDe: 'Was zuletzt kam, muss zuerst wieder weg: c passt nur zu B, d nur zu A.', hinweisEn: 'Last in, first out: c only matches B, d only matches A.',
    pda: 'start: q0\nkeller: Z0\nakzeptanz: leer\nlayout: q0@90,150 q1@290,150 q2@490,150\nq0 a Z0 -> q0 AZ0\nq0 a A -> q0 AA\nq0 b A -> q1 BA\nq1 b B -> q1 BB\nq1 c B -> q2 eps\nq2 c B -> q2 eps\nq2 d A -> q2 eps\nq2 eps Z0 -> q2 eps',
    ja: ['abcd', 'aabcdd', 'abbccd', 'aabbccdd'], nein: ['abbcd', 'aabcd', 'abdc', 'abccd', 'abcdd'] },
  { de: 'Ein Minus, zwei Bedeutungen', en: 'One minus, two meanings', spracheDe: 'Rechenausdrücke in Präfixschreibweise: S → −S | −SS | x', spracheEn: 'arithmetic expressions in prefix notation: S → −S | −SS | x',
    hinweisDe: 'Im Keller steht, was noch kommen muss. Das Minus nimmt entweder eine Zahl (−x) oder zwei (x − x). Welches ist gemeint?', hinweisEn: 'The stack holds what still has to come. The minus takes either one number (−x) or two (x − x). Which one is meant?',
    pda: 'start: q0\nkeller: S\nakzeptanz: leer\nlayout: q0@150,150\nq0 - S -> q0 S\nq0 - S -> q0 SS\nq0 x S -> q0 eps',
    ja: ['-x', '-xx', '--xx', '-x-x', '--xxx', '-x--xx', '---xx'], nein: ['xx', '-xxx', '-', '--xxxx', 'x-x', '-x-'] },
  { de: 'Welches c ist die Mitte?', en: 'Which c is the middle?', spracheDe: 'Wörter ungerader Länge über {a, c}, deren mittleres Zeichen ein c ist', spracheEn: 'words of odd length over {a, c} whose middle symbol is a c',
    hinweisDe: 'Vor der Mitte legt jedes Zeichen eine Kiste ab, danach holt jedes eine weg. Den Wechsel musst du an der richtigen Stelle raten.', hinweisEn: 'Before the middle every symbol puts down a crate, afterwards every symbol takes one away. You have to guess the right moment to switch.',
    pda: 'start: q0\nkeller: Z0\nakzeptanz: leer\nlayout: q0@100,170 q1@350,170\nq0 a Z0 -> q0 AZ0\nq0 c Z0 -> q0 AZ0\nq0 a A -> q0 AA\nq0 c A -> q0 AA\nq0 c Z0 -> q1 Z0\nq0 c A -> q1 A\nq1 a A -> q1 eps\nq1 c A -> q1 eps\nq1 eps Z0 -> q1 eps',
    ja: ['acc', 'cca', 'cacac', 'ccccc', 'accca', 'cacccca'], nein: ['cac', 'acca', 'ccacc', 'cccacca', 'acaca'] },
  { de: 'Spiegelware', en: 'Mirror goods', spracheDe: 'Wörter der Form wwᴿ über {a, b} mit w ≠ ε', spracheEn: 'words of the form wwᴿ over {a, b} with w ≠ ε',
    hinweisDe: 'Dieser Automat entsteht aus einer Grammatik in Greibach-Normalform. Solange S oben liegt, wächst das Wort noch. Wann ist die Mitte erreicht?', hinweisEn: 'This automaton comes from a grammar in Greibach normal form. As long as S is on top, the word is still growing. When is the middle reached?',
    pda: 'start: q0\nkeller: S\nakzeptanz: leer\nlayout: q0@150,190\nq0 a S -> q0 SA\nq0 b S -> q0 SB\nq0 a S -> q0 A\nq0 b S -> q0 B\nq0 a A -> q0 eps\nq0 b B -> q0 eps',
    ja: ['bb', 'abba', 'aaaa', 'baab', 'aabbaa', 'abaaba'], nein: ['ab', 'aba', 'abab', 'aabaa', 'abbb'] },
  { de: 'Zu wem gehört das else?', en: 'Whose else is it?', spracheDe: 'verschachtelte Anweisungen: S → iSeS | iS | x (i = if, e = else, x = Anweisung)', spracheEn: 'nested statements: S → iSeS | iS | x (i = if, e = else, x = statement)',
    hinweisDe: 'Vor diesem Rätsel steht jeder Compiler: Schon beim if musst du festlegen, ob später noch ein else kommt.', hinweisEn: 'Every compiler faces this puzzle: already at the if you have to decide whether an else will follow later.',
    pda: 'start: q0\nkeller: S\nakzeptanz: leer\nlayout: q0@150,170\nq0 i S -> q0 SES\nq0 i S -> q0 S\nq0 x S -> q0 eps\nq0 e E -> q0 eps',
    ja: ['ix', 'ixex', 'iixex', 'iixexex', 'ixeix', 'ixeixex', 'iiixex'], nein: ['ixe', 'ixexex', 'xex', 'iixexexex', 'iex', 'ixx'] },
  { de: 'Entweder oder', en: 'Either or', spracheDe: 'aⁱ bʲ cᵏ mit i ≥ 1 und (i = j oder i = k)', spracheEn: 'aⁱ bʲ cᵏ with i ≥ 1 and (i = j or i = k)',
    hinweisDe: 'Schon beim ersten a entscheidest du, womit die a verglichen werden: mit den b (über q1) oder mit den c (über q3).', hinweisEn: 'With the very first a you decide what the a are compared with: the b (via q1) or the c (via q3).',
    pda: 'start: q0\nkeller: Z0\nakzeptanz: leer\nlayout: q0@80,190 q1@240,80 q2@440,80 q3@240,300 q4@440,300 q5@620,190\nq0 a Z0 -> q1 AZ0\nq0 a Z0 -> q3 AZ0\nq1 a A -> q1 AA\nq1 b A -> q2 eps\nq2 b A -> q2 eps\nq2 c Z0 -> q2 Z0\nq2 eps Z0 -> q5 eps\nq3 a A -> q3 AA\nq3 b A -> q4 A\nq4 b A -> q4 A\nq3 c A -> q5 eps\nq4 c A -> q5 eps\nq5 c A -> q5 eps\nq5 eps Z0 -> q5 eps',
    ja: ['aabbc', 'aabcc', 'abccc', 'abbbc', 'aacc', 'aabb', 'aabbbcc'], nein: ['aabccc', 'aabbbc', 'aabc', 'abbcc', 'aaabbcc'] },
  { de: 'Meisterstück: das verspätete Palindrom', en: 'Masterpiece: the late palindrome', spracheDe: 'Wörter über {a, b}, die auf ein Teilwort wwᴿ mit |w| ≥ 2 enden', spracheEn: 'words over {a, b} that end in a part wwᴿ with |w| ≥ 2',
    hinweisDe: 'Hier rätst du zweimal: Wo beginnt der gespiegelte Teil, und wo ist seine Mitte?', hinweisEn: 'Here you guess twice: where does the mirrored part begin, and where is its middle?',
    pda: 'start: q0\nkeller: Z0\nakzeptanz: leer\nlayout: q0@80,170 q1@280,170 q2@480,170 q3@680,170\nq0 a Z0 -> q0 Z0\nq0 b Z0 -> q0 Z0\nq0 a Z0 -> q1 AZ0\nq0 b Z0 -> q1 BZ0\nq1 a A -> q2 AA\nq1 a B -> q2 AB\nq1 b A -> q2 BA\nq1 b B -> q2 BB\nq2 a A -> q2 AA\nq2 a B -> q2 AB\nq2 b A -> q2 BA\nq2 b B -> q2 BB\nq2 a A -> q3 eps\nq2 b B -> q3 eps\nq3 a A -> q3 eps\nq3 b B -> q3 eps\nq3 eps Z0 -> q3 eps',
    ja: ['babba', 'aabaab', 'bbabba', 'abbaab', 'aaaaa', 'abaabbaa'], nein: ['abbab', 'aabb', 'babaa', 'abab', 'bbaaa', 'abaabbab'] },
];

/** Vier Lieferungen: ein oder zwei davon nimmt der Automat nicht an. */
export function lieferung(a: Auftrag, zufall = Math.random): string[] {
  const misch = <T>(x: T[]) => x.map((v) => [zufall(), v] as const).sort((p, q) => p[0] - q[0]).map(([, v]) => v);
  const nein = Math.min(LIEFERUNGEN - 1, 1 + Math.floor(zufall() * 2));
  return misch([...misch(a.nein).slice(0, nein), ...misch(a.ja).slice(0, LIEFERUNGEN - nein)]);
}
export const sterne = (fehler: number) => (fehler === 0 ? 3 : fehler <= 2 ? 2 : 1);
