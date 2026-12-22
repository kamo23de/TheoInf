// Wort-Golf: neun Bahnen (Grammatik + Zielwort) und der „Caddie“, der von jeder Satzform aus den kürzesten Restweg kennt.
import { parse, schritte, istVariable, type Grammatik, type Sym } from '../grammatik';

export interface Bahn { de: string; en: string; regeln: string; ziel: string; par: number; best: number; maxLen: number; tippDe: string; tippEn: string }

/** best = kürzeste Ableitung (per Breitensuche bestimmt, geprüft in scripts/spiele-pruefen.mjs), par = etwas großzügiger. */
export const BAHNEN: Bahn[] = [
  { de: 'Abschlag', en: 'Tee off', regeln: 'S -> aS | aaS | b', ziel: 'aaaaab', par: 5, best: 4, maxLen: 9,
    tippDe: 'Große Schritte zuerst: Wie viele a schafft eine Regel höchstens?', tippEn: 'Big steps first: how many a can one rule produce at most?' },
  { de: 'Doppelschlag', en: 'Double stroke', regeln: 'S -> aS | Sb | aSb | SS | ab', ziel: 'aababb', par: 5, best: 4, maxLen: 10,
    tippDe: 'Schau das Zielwort von außen nach innen an.', tippEn: 'Look at the target word from the outside in.' },
  { de: 'Spiegelteich', en: 'Mirror pond', regeln: 'S -> SS | aSa | bSb | a | b | aba', ziel: 'abaabaaba', par: 6, best: 4, maxLen: 13,
    tippDe: 'Das Zielwort liest sich vorwärts wie rückwärts. Was bleibt in der Mitte übrig?', tippEn: 'The target word reads the same forwards and backwards. What is left in the middle?' },
  { de: 'Umwege', en: 'Detours', regeln: 'S -> A | B | aSb; A -> aA | B | a; B -> bB | A | S | b', ziel: 'aabbb', par: 6, best: 4, maxLen: 9,
    tippDe: 'Kettenregeln wie S → A kosten einen Schlag und bringen kein Zeichen.', tippEn: 'Chain rules such as S → A cost a stroke and produce no symbol.' },
  { de: 'Rangierbahnhof', en: 'Marshalling yard', regeln: 'S -> ABS | BS | A; AB -> BA; A -> a; B -> b', ziel: 'bbabaa', par: 14, best: 12, maxLen: 6,
    tippDe: 'Jedes Tauschen kostet. Hol die B, die weit links stehen sollen, mit der richtigen Regel.', tippEn: 'Every swap costs. Fetch the Bs that belong far left with the right rule.' },
  { de: 'Fusion', en: 'Merger', regeln: 'S -> AS | A; AA -> B; BB -> C; C -> CC; C -> c', ziel: 'cc', par: 12, best: 10, maxLen: 12,
    tippDe: 'Ein C ist teuer. Muss man es wirklich zweimal bezahlen?', tippEn: 'A C is expensive. Do you really have to pay for it twice?' },
  { de: 'Verdoppler', en: 'Doubler', regeln: 'S -> LaR; L -> LD | aL | ε; Da -> aaD; DR -> R; R -> ε', ziel: 'aaaaaa', par: 10, best: 8, maxLen: 13,
    tippDe: 'D läuft nach rechts und verdoppelt jedes a. Wo stehen die a am besten, die nicht verdoppelt werden?', tippEn: 'D walks to the right and doubles every a. Where should the a be that are not doubled?' },
  { de: 'Bunker', en: 'Bunker', regeln: 'S -> aSBC | aBC | SBC; CB -> BC; BC -> ε; aB -> ab; bB -> bb; bC -> bc; cC -> cc', ziel: 'aabbcc', par: 9, best: 7, maxLen: 12,
    tippDe: 'Wer ein C zu früh in c verwandelt, sitzt im Sand: Dahinter kommt kein B mehr vorbei.', tippEn: 'Turn a C into c too early and you are in the sand: no B gets past it any more.' },
  { de: 'Labyrinth', en: 'Labyrinth', regeln: 'S -> XS | X; XX -> Y; XY -> Z; YY -> bZ; X -> a; Y -> b; Z -> aba', ziel: 'ababa', par: 12, best: 10, maxLen: 12,
    tippDe: 'Rechne rückwärts: Aus welchen Symbolen kann das Ende des Zielworts entstanden sein?', tippEn: 'Work backwards: from which symbols can the end of the target word have come?' },
];

export const grammatik = (b: Bahn): Grammatik => parse(b.regeln);

/** Kürzester Weg von einer Satzform zum Zielwort (Breitensuche). null = von hier nicht mehr erreichbar (innerhalb der Längenschranke). */
export function restweg(g: Grammatik, von: Sym[], ziel: string, maxLen: number, limit = 150000): Sym[][] | null | 'offen' {
  const key = (w: Sym[]) => w.join('');
  if (key(von) === ziel) return [von];
  const vor = new Map<string, { w: Sym[]; p: string | null }>([[key(von), { w: von, p: null }]]);
  let front = [von];
  while (front.length) {
    const neu: Sym[][] = [];
    for (const w of front) for (const s of schritte(g, w)) {
      const e = s.ergebnis, k = key(e);
      if (e.length > maxLen || vor.has(k)) continue;
      vor.set(k, { w: e, p: key(w) });
      if (k === ziel) {
        const pfad: Sym[][] = [];
        for (let c: string | null = k; c !== null; c = vor.get(c)!.p) pfad.unshift(vor.get(c)!.w);
        return pfad;
      }
      if (vor.size > limit) return 'offen';
      if (e.some(istVariable)) neu.push(e);
    }
    front = neu;
  }
  return null;
}
export const sterne = (b: Bahn, n: number) => (n <= b.best ? 3 : n <= b.par ? 2 : 1);
