/**
 * Hervorhebungen in einem mit svg() gezeichneten Automaten (Browser).
 * Zustände: <g class="ta-z" data-z="id">, Kanten: <path class="ta-e" data-von data-nach>, Beschriftungen .ta-kl.
 */
export interface Markierung {
  /** Zustand -> CSS-Klassen (z. B. 'aktiv', 'gefunden', 'blass', 'ziel') */
  zustaende?: Record<string, string>;
  /** hervorgehobene Kanten als [von, nach] */
  aktiv?: [string, string][];
  /** Kanten, die blass dargestellt werden */
  blass?: [string, string][];
}
const KLASSEN = ['aktiv', 'gefunden', 'blass', 'ziel', 'fertig-ja', 'fertig-nein'];
export function markiere(root: Element, m: Markierung) {
  root.querySelectorAll<SVGGElement>('.ta-z').forEach((g) => {
    g.classList.remove(...KLASSEN);
    const k = m.zustaende?.[g.dataset.z!];
    if (k) g.classList.add(...k.split(/\s+/).filter(Boolean));
  });
  const hat = (l: [string, string][] | undefined, v: string, n: string) => !!l?.some(([a, b]) => a === v && b === n);
  root.querySelectorAll<SVGElement>('.ta-e, .ta-kl').forEach((e) => {
    const v = e.dataset.von!, n = e.dataset.nach!;
    e.classList.toggle('aktiv', hat(m.aktiv, v, n));
    e.classList.toggle('blass', hat(m.blass, v, n));
  });
}
