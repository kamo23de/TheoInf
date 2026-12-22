// PCP-Domino: Level, Begründungen für Unlösbarkeit und Zufallsrätsel für den Endlosmodus.
import { pcpAusText, pcpSuche, type Pcp } from '../berechenbarkeit';

export interface PcpLevel { de: string; en: string; steine: string; best: number } // best = 0: unlösbar
export const LEVEL: PcpLevel[] = [
  { de: 'Zum Aufwärmen', en: 'Warm-up', steine: 'bab/b, aa/aab, b/ba', best: 3 },
  { de: 'Überhang', en: 'Overhang', steine: 'b/ba, bb/b, a/bb', best: 4 },
  { de: 'Eckensteher', en: 'Wallflowers', steine: 'aab/b, aa/baa, abb/aa', best: 0 },
  { de: 'Dreierlei', en: 'Three of a kind', steine: 'aab/b, a/baa, aab/aa', best: 5 },
  { de: 'Oben gut, alles gut?', en: 'All well on top?', steine: 'bb/b, abb/aa, ab/b', best: 0 },
  { de: 'Der lange Anlauf', en: 'The long run-up', steine: 'aaa/b, aab/a, a/aa', best: 6 },
  { de: 'Happy End?', en: 'Happy ending?', steine: 'b/bba, bb/a, aa/aab', best: 0 },
  { de: 'Pendel', en: 'Pendulum', steine: 'b/aa, aaa/a, a/aab', best: 7 },
  { de: 'Irrgarten', en: 'Maze', steine: 'a/abb, ba/bab, aba/a', best: 0 },
  { de: 'Viererbande', en: 'Gang of four', steine: 'a/ab, ba/aab, b/aab, aab/a', best: 8 },
  { de: 'Buchhaltung', en: 'Bookkeeping', steine: 'a/aba, a/aab, bab/aa', best: 0 },
  { de: 'Endgegner', en: 'Final boss', steine: 'a/aba, aaa/ab, baa/aa', best: 12 },
];

/** Gründe, die eine Instanz sofort unlösbar machen. */
export type Grund = 'anfang' | 'ende' | 'laenge' | 'zeichen' | 'sackgasse';
export const GRUENDE: Grund[] = ['anfang', 'ende', 'laenge', 'zeichen', 'sackgasse'];

const immerGleicheSeite = (d: number[]) => d.every((x) => x > 0) || d.every((x) => x < 0);
/** Ein Zeichen, das auf jedem Stein auf derselben Seite häufiger vorkommt. */
export function zaehlzeichen(p: Pcp): string | null {
  const n = (w: string, c: string) => [...w].filter((x) => x === c).length;
  for (const c of new Set([...p.oben, ...p.unten].join(''))) if (immerGleicheSeite(p.oben.map((o, i) => n(o, c) - n(p.unten[i], c)))) return c;
  return null;
}
/** Alle zutreffenden Gründe (leer = keiner der Gründe greift). */
export function gruende(p: Pcp, maxZustaende = 14): Grund[] {
  const g: Grund[] = [], paare = p.oben.map((o, i) => [o, p.unten[i]] as const);
  if (!paare.some(([o, u]) => o.startsWith(u) || u.startsWith(o))) g.push('anfang');
  if (!paare.some(([o, u]) => o.endsWith(u) || u.endsWith(o))) g.push('ende');
  if (immerGleicheSeite(paare.map(([o, u]) => o.length - u.length))) g.push('laenge');
  if (zaehlzeichen(p)) g.push('zeichen');
  if (!g.includes('laenge')) {
    const s = pcpSuche(p, 60, 3000);
    if (s.status === 'keine' && s.zustaende > 0 && s.zustaende <= maxZustaende) g.push('sackgasse');
  }
  return g;
}

/** Steine, die an den bisherigen Überhang passen (1-basiert). */
export function passendeSteine(p: Pcp, oben: string, unten: string): number[] {
  return p.oben.flatMap((o, i) => { const a = oben + o, b = unten + p.unten[i]; return a.startsWith(b) || b.startsWith(a) ? [i + 1] : []; });
}

/** Zufallsrätsel: lösbar (3 bis 8 Steine lang) oder nachweislich unlösbar. */
export function zufall(rnd: () => number = Math.random): { p: Pcp; best: number } {
  const wort = () => Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => (rnd() < 0.5 ? 'a' : 'b')).join('');
  const loesbar = rnd() < 0.55;
  for (;;) {
    const steine = Array.from({ length: 3 }, () => `${wort()}/${wort()}`);
    if (new Set(steine).size < 3 || steine.some((s) => { const [o, u] = s.split('/'); return o === u; })) continue;
    const p = pcpAusText(steine.join(', '));
    const s = pcpSuche(p, 9, 2000);
    if (loesbar) { if (s.status === 'geloest' && s.loesung!.length >= 3 && s.loesung!.length <= 8) return { p, best: s.loesung!.length }; continue; }
    if (s.status !== 'keine') continue;
    const g = gruende(p);
    // Der triviale Fall „kein Stein kann beginnen“ soll nicht ständig vorkommen
    if (g.length && (!g.includes('anfang') || rnd() < 0.25)) return { p, best: 0 };
  }
}
export const sterne = (best: number, n: number, fehler: number) => Math.max(1, (best === 0 || n <= best ? 3 : n <= best + 2 ? 2 : 1) - fehler);
