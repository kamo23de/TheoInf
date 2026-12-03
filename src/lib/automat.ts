/**
 * Endliche Automaten: Beschreibung, Zeichnung (SVG) und Algorithmen.
 * Wird zur Build-Zeit (Automat.astro) und im Browser (Simulatoren) verwendet.
 *
 * Kurzschreibweise für Zustände (durch ; getrennt):
 *   "q0@60,80 s e; q1@200,80; Q|[ε]@130,180 neu"
 *   id[|Beschriftung]@x,y  Flags: s (Start, Pfeil von links), s:oben|s:unten|s:rechts, e (Endzustand),
 *   neu (orange), grau, rect (Rechteck), wolke=rx,ry (Ellipse), text (nur Beschriftung), r=Radius
 * Kurzschreibweise für Kanten (durch ; getrennt):
 *   "q0 >a> q1; q1 >a,b> q1 | loop=unten; q1 >b> q0 | bend=0.3 neu strich"
 *   Optionen: bend=Zahl (Krümmung), loop=oben|unten|links|rechts, neu, grau, strich (gestrichelt), ohnepfeil
 */
import { tl } from './i18n';

export type Form = 'kreis' | 'rect' | 'wolke' | 'text';
export interface Zustand {
  id: string; x: number; y: number; label: string;
  start?: 'links' | 'oben' | 'unten' | 'rechts'; end?: boolean;
  neu?: boolean; grau?: boolean; form: Form; r: number; rx?: number; ry?: number; w?: number; h?: number;
}
export interface Kante {
  von: string; nach: string; labels: string[];
  bend?: number; loop?: 'oben' | 'unten' | 'links' | 'rechts';
  neu?: boolean; grau?: boolean; strich?: boolean; ohnepfeil?: boolean;
}
export interface Automat { zustaende: Zustand[]; kanten: Kante[] }

const EPS = new Set(['ε', 'eps', 'e_', '']);
export const istEps = (s: string) => EPS.has(s.trim());

/* ---------- Beschriftungen mit Index ---------- */
export function teile(label: string): { base: string; sub: string } {
  const u = label.indexOf('_');
  if (u > 0) {
    let sub = label.slice(u + 1);
    if (sub.startsWith('{') && sub.endsWith('}')) sub = sub.slice(1, -1);
    return { base: label.slice(0, u), sub };
  }
  const m = label.match(/^([A-Za-z]+)([\d,.]+)$/);
  return m ? { base: m[1], sub: m[2] } : { base: label, sub: '' };
}
const textBreite = (s: string) => [...s.replace(/[_^{}]/g, '')].length * 7.4;

/* ---------- Parser ---------- */
export function parse(zustaende: string, kanten: string): Automat {
  const zs: Zustand[] = [];
  for (const roh of zustaende.split(';').map((s) => s.trim()).filter(Boolean)) {
    const m = roh.match(/^(.+?)@\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*(.*)$/);
    if (!m) throw new Error(tl(`Zustand nicht lesbar: ${roh}`, `Cannot read state: ${roh}`));
    let [id, label] = m[1].split('|');
    id = id.trim(); label = (label ?? id).trim();
    const z: Zustand = { id, label, x: +m[2], y: +m[3], form: 'kreis', r: 20 };
    for (const f of m[4].split(/\s+/).filter(Boolean)) {
      if (f === 's') z.start = 'links';
      else if (f.startsWith('s:')) z.start = f.slice(2) as Zustand['start'];
      else if (f === 'e') z.end = true;
      else if (f === 'neu') z.neu = true;
      else if (f === 'grau') z.grau = true;
      else if (f === 'rect') z.form = 'rect';
      else if (f === 'text') z.form = 'text';
      else if (f.startsWith('r=')) z.r = +f.slice(2);
      else if (f.startsWith('wolke=')) { z.form = 'wolke'; const [rx, ry] = f.slice(6).split(',').map(Number); z.rx = rx; z.ry = ry; }
    }
    const { base, sub } = teile(z.label);
    const tb = textBreite(base) + textBreite(sub) * 0.75;
    if (z.form === 'kreis' && tb > 2 * z.r - 8) z.form = 'rect';
    if (z.form === 'rect') { z.w = Math.max(44, tb + 18); z.h = 36; }
    if (z.form === 'text') { z.w = tb + 4; z.h = 18; }
    zs.push(z);
  }
  const ks: Kante[] = [];
  for (const roh of kanten.split(';').map((s) => s.trim()).filter(Boolean)) {
    const [haupt, opt = ''] = roh.split('|');
    const teileK = haupt.split('>');
    if (teileK.length < 3) throw new Error(tl(`Kante nicht lesbar: ${roh}`, `Cannot read edge: ${roh}`));
    const von = teileK[0].trim(), nach = teileK[teileK.length - 1].trim();
    const label = teileK.slice(1, -1).join('>').trim();
    const k: Kante = { von, nach, labels: [label] };
    for (const f of opt.split(/\s+/).filter(Boolean)) {
      if (f.startsWith('bend=')) k.bend = +f.slice(5);
      else if (f.startsWith('loop=')) k.loop = f.slice(5) as Kante['loop'];
      else if (f === 'neu') k.neu = true;
      else if (f === 'grau') k.grau = true;
      else if (f === 'strich') k.strich = true;
      else if (f === 'ohnepfeil') k.ohnepfeil = true;
    }
    const gleich = ks.find((x) => x.von === von && x.nach === nach && x.bend === k.bend && x.loop === k.loop && !!x.neu === !!k.neu && !!x.strich === !!k.strich);
    if (gleich) gleich.labels.push(label); else ks.push(k);
  }
  for (const k of ks) for (const id of [k.von, k.nach]) if (!zs.some((z) => z.id === id)) throw new Error(tl(`Unbekannter Zustand in Kante: ${id}`, `Unknown state in edge: ${id}`));
  return { zustaende: zs, kanten: ks };
}

/* ---------- Geometrie ---------- */
function rand(z: Zustand, ux: number, uy: number): number {
  // Abstand vom Mittelpunkt bis zum Rand in Richtung (ux, uy)
  if (z.form === 'kreis') return z.r;
  if (z.form === 'wolke') return 1 / Math.sqrt((ux * ux) / (z.rx! * z.rx!) + (uy * uy) / (z.ry! * z.ry!));
  const hw = z.w! / 2 + 1, hh = z.h! / 2 + 1;
  const tx = Math.abs(ux) > 1e-9 ? hw / Math.abs(ux) : Infinity;
  const ty = Math.abs(uy) > 1e-9 ? hh / Math.abs(uy) : Infinity;
  return Math.min(tx, ty);
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Text mit _x / _{..} (Index) und ^x / ^{..} (Exponent) in tspans zerlegen */
function reich(label: string, size: number): string {
  const auto = label.match(/^([A-Za-z]+)([\d,.]+)$/);
  if (auto) label = `${auto[1]}_{${auto[2]}}`;
  let out = '', i = 0, puffer = '';
  const klein = Math.round(size * 0.68);
  const flush = () => { if (puffer) { out += `<tspan>${esc(puffer)}</tspan>`; puffer = ''; } };
  while (i < label.length) {
    const c = label[i];
    if ((c === '_' || c === '^') && i + 1 < label.length && i > 0) {
      let teil: string;
      if (label[i + 1] === '{') { const e = label.indexOf('}', i + 2); teil = label.slice(i + 2, e < 0 ? undefined : e); i = e < 0 ? label.length : e + 1; }
      else { const m = label.slice(i + 1).match(/^[A-Za-z0-9]+/); teil = m ? m[0] : label[i + 1]; i += 1 + teil.length; }
      flush();
      const dy = c === '_' ? size * 0.28 : -size * 0.38;
      out += `<tspan font-size="${klein}" dy="${dy.toFixed(1)}">${esc(teil)}</tspan><tspan dy="${(-dy).toFixed(1)}">&#8203;</tspan>`;
      continue;
    }
    puffer += c; i++;
  }
  flush();
  return out;
}
function labelSvg(label: string, x: number, y: number, attrs: string, size = 15, kante = false) {
  const { base } = teile(label);
  const kursiv = kante ? /^[a-zε,\s]+$/.test(label) || /^[a-z](_|\^)/.test(label) : /^[A-Za-z]{1,2}$/.test(base);
  return `<text x="${x.toFixed(1)}" y="${(y + size / 3).toFixed(1)}" text-anchor="middle" font-size="${size}"${kursiv ? ' font-style="italic"' : ''} ${attrs}>${reich(label, size)}</text>`;
}
const RICHTUNG: Record<string, number> = { oben: -Math.PI / 2, unten: Math.PI / 2, links: Math.PI, rechts: 0 };

export interface SvgOptionen { aktiv?: string[]; beschriftung?: string; idPrefix?: string; skala?: number }

export function svg(a: Automat, o: SvgOptionen = {}): string {
  const id = o.idPrefix ?? `ta${Math.random().toString(36).slice(2, 8)}`;
  const zmap = new Map(a.zustaende.map((z) => [z.id, z]));
  const cx = a.zustaende.reduce((s, z) => s + z.x, 0) / Math.max(1, a.zustaende.length);
  const cy = a.zustaende.reduce((s, z) => s + z.y, 0) / Math.max(1, a.zustaende.length);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const box = (x: number, y: number) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
  const teileSvg: string[] = [];
  const labelsSvg: string[] = [];

  const farbe = (k: { neu?: boolean; grau?: boolean }) => (k.neu ? 'var(--ti-neu, #e8590c)' : k.grau ? 'var(--sl-color-gray-4, #999)' : 'currentColor');
  const marker = (k: { neu?: boolean; grau?: boolean }) => (k.neu ? `${id}-n` : k.grau ? `${id}-g` : `${id}-p`);

  for (const k of a.kanten) {
    const z1 = zmap.get(k.von)!, z2 = zmap.get(k.nach)!;
    const lab = k.labels.map((l) => (l.trim() === 'eps' || l.trim() === 'e_' ? 'ε' : l.trim())).filter(Boolean).join(', ');
    const stroke = `stroke="${farbe(k)}" stroke-width="1.6" fill="none"${k.strich ? ' stroke-dasharray="6 4"' : ''}${k.ohnepfeil ? '' : ` marker-end="url(#${marker(k)})"`}`;
    let lx: number, ly: number, d: string;
    if (z1 === z2) {
      let ang: number;
      if (k.loop) ang = RICHTUNG[k.loop];
      else {
        // Standard: oben, bei Zuständen unterhalb der Mitte unten
        ang = z1.y > cy + 10 ? Math.PI / 2 : -Math.PI / 2;
      }
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const R = rand(z1, ux, uy);
      const p = (w: number, dist: number) => [z1.x + Math.cos(ang + w) * dist, z1.y + Math.sin(ang + w) * dist];
      const rr = z1.form === 'kreis' ? z1.r : R;
      const [ax, ay] = p(-0.45, rr), [bx, by] = p(0.45, rr + 3);
      const [c1x, c1y] = p(-0.75, rr + 58), [c2x, c2y] = p(0.75, rr + 58);
      d = `M ${ax.toFixed(1)} ${ay.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}`;
      lx = z1.x + ux * (rr + 44); ly = z1.y + uy * (rr + 44) + (uy > 0.5 ? 4 : 0);
      box(z1.x + ux * (rr + 36) - 22, z1.y + uy * (rr + 36) - 22); box(z1.x + ux * (rr + 36) + 22, z1.y + uy * (rr + 36) + 22);
      if (Math.abs(uy) < 0.5) lx += ux * (textBreite(lab) / 2 - 4);
      box(lx - textBreite(lab) / 2, ly - 10); box(lx + textBreite(lab) / 2, ly + 10);
    } else {
      const gegen = a.kanten.some((x) => x.von === k.nach && x.nach === k.von);
      // Läuft die gerade Kante mitten durch einen anderen Zustand, wird sie automatisch gebogen
      const durch = () => a.zustaende.some((z) => {
        if (z === z1 || z === z2) return false;
        const ex = z2.x - z1.x, ey = z2.y - z1.y, t = ((z.x - z1.x) * ex + (z.y - z1.y) * ey) / (ex * ex + ey * ey);
        return t > 0.05 && t < 0.95 && Math.hypot(z1.x + t * ex - z.x, z1.y + t * ey - z.y) < (z.r || 20) + 10;
      });
      const bend = k.bend ?? (gegen ? 0.18 : durch() ? 0.35 : 0);
      const dx = z2.x - z1.x, dy = z2.y - z1.y, len = Math.hypot(dx, dy);
      const nx = -dy / len, ny = dx / len; // Normale (links von der Laufrichtung)
      const mx = (z1.x + z2.x) / 2 + nx * bend * len, my = (z1.y + z2.y) / 2 + ny * bend * len;
      // Kontrollpunkt der quadratischen Kurve so, dass sie durch (mx, my) läuft
      const qx = 2 * mx - (z1.x + z2.x) / 2, qy = 2 * my - (z1.y + z2.y) / 2;
      const u1x = bend ? qx - z1.x : dx, u1y = bend ? qy - z1.y : dy, l1 = Math.hypot(u1x, u1y);
      const u2x = bend ? z2.x - qx : dx, u2y = bend ? z2.y - qy : dy, l2 = Math.hypot(u2x, u2y);
      const r1 = rand(z1, u1x / l1, u1y / l1), r2 = rand(z2, u2x / l2, u2y / l2) + (k.ohnepfeil ? 0 : 2);
      const sx = z1.x + (u1x / l1) * r1, sy = z1.y + (u1y / l1) * r1;
      const ex = z2.x - (u2x / l2) * r2, ey = z2.y - (u2y / l2) * r2;
      if (bend) box(mx, my);
      d = bend ? `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}` : `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      // Beschriftung neben die Kurvenmitte, auf die Außenseite der Krümmung
      const seite = bend === 0 ? (ny > 0.01 || (Math.abs(ny) <= 0.01 && nx < 0) ? -1 : 1) : Math.sign(bend);
      const off = 11 + Math.abs(nx) * textBreite(lab) / 2;
      lx = mx + nx * off * seite; ly = my + ny * off * seite;
    }
    box(lx - textBreite(lab) / 2, ly - 10); box(lx + textBreite(lab) / 2, ly + 10);
    const kd = `data-von="${esc(k.von)}" data-nach="${esc(k.nach)}"`;
    teileSvg.push(`<path class="ta-e" ${kd} d="${d}" ${stroke}/>`);
    if (lab) labelsSvg.push(labelSvg(lab, lx, ly, `fill="${farbe(k)}" class="ta-kl" ${kd} paint-order="stroke" stroke="var(--sl-color-bg, #fff)" stroke-width="5" stroke-linejoin="round"`, 14, true));
  }

  const knoten: string[] = [];
  for (const z of a.zustaende) {
    const st = farbe(z);
    const fill = z.neu ? 'var(--ti-neu-low, rgba(232,89,12,.12))' : 'var(--sl-color-bg, #fff)';
    let form = '';
    if (z.form === 'kreis') {
      form = `<circle class="ta-k" cx="${z.x}" cy="${z.y}" r="${z.r}" fill="${fill}" stroke="${st}" stroke-width="1.6"/>`;
      if (z.end) form += `<circle cx="${z.x}" cy="${z.y}" r="${z.r - 4}" fill="none" stroke="${st}" stroke-width="1.4"/>`;
      box(z.x - z.r, z.y - z.r); box(z.x + z.r, z.y + z.r);
    } else if (z.form === 'rect') {
      form = `<rect class="ta-k" x="${z.x - z.w! / 2}" y="${z.y - z.h! / 2}" width="${z.w}" height="${z.h}" rx="14" fill="${fill}" stroke="${st}" stroke-width="1.6"/>`;
      if (z.end) form += `<rect x="${z.x - z.w! / 2 + 4}" y="${z.y - z.h! / 2 + 4}" width="${z.w! - 8}" height="${z.h! - 8}" rx="10" fill="none" stroke="${st}" stroke-width="1.4"/>`;
      box(z.x - z.w! / 2, z.y - z.h! / 2); box(z.x + z.w! / 2, z.y + z.h! / 2);
    } else if (z.form === 'wolke') {
      form = `<ellipse class="ta-k" cx="${z.x}" cy="${z.y}" rx="${z.rx}" ry="${z.ry}" fill="none" stroke="${st}" stroke-width="1.4" stroke-dasharray="7 5"/>`;
      box(z.x - z.rx!, z.y - z.ry!); box(z.x + z.rx!, z.y + z.ry!);
    } else {
      box(z.x - z.w! / 2, z.y - 10); box(z.x + z.w! / 2, z.y + 10);
    }
    const ly = z.form === 'wolke' ? z.y - z.ry! + 18 : z.y;
    const lab = labelSvg(z.label, z.x, ly, `fill="${st}"`, z.form === 'text' ? 18 : 15);
    let pfeil = '';
    if (z.start) {
      const ang = RICHTUNG[z.start] ?? Math.PI;
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const R = rand(z, ux, uy);
      const x1 = z.x + ux * (R + 30), y1 = z.y + uy * (R + 30), x2 = z.x + ux * (R + 2), y2 = z.y + uy * (R + 2);
      pfeil = `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${st}" stroke-width="1.6" marker-end="url(#${marker(z)})"/>`;
      box(x1, y1);
    }
    knoten.push(`<g class="ta-z" data-z="${esc(z.id)}">${pfeil}${form}${lab}</g>`);
  }
  const pad = 10;
  minX -= pad; minY -= pad; maxX += pad; maxY += pad;
  const w = maxX - minX, h = maxY - minY;
  const mk = (mid: string, f: string) => `<marker id="${mid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${f}"/></marker>`;
  const sk = o.skala ?? 1;
  return `<svg class="ta-svg" viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" width="${(w * sk).toFixed(0)}" role="img" aria-label="${esc(o.beschriftung ?? tl('Zustandsdiagramm eines Automaten', 'State diagram of an automaton'))}"><defs>${mk(`${id}-p`, 'currentColor')}${mk(`${id}-n`, 'var(--ti-neu, #e8590c)')}${mk(`${id}-g`, 'var(--sl-color-gray-4, #999)')}</defs>${teileSvg.join('')}${knoten.join('')}${labelsSvg.join('')}</svg>`;
}

/* ---------- Semantik (NDEA mit ε-Kanten und Wortkanten) ---------- */
export interface Maschine {
  zustaende: string[]; start: string[]; final: Set<string>;
  // Übergänge: Zustand -> Liste [Wort, Ziel]; Wort '' = ε
  delta: Map<string, [string, string][]>;
  alphabet: string[];
}
export function maschine(a: Automat): Maschine {
  const delta = new Map<string, [string, string][]>();
  const alpha = new Set<string>();
  const echt = a.zustaende.filter((z) => z.form === 'kreis' || z.form === 'rect');
  for (const z of echt) delta.set(z.id, []);
  for (const k of a.kanten) {
    for (const lab of k.labels) for (const teil of lab.split(',').map((s) => s.trim())) {
      const wort = istEps(teil) ? '' : teil;
      [...wort].forEach((c) => alpha.add(c));
      delta.get(k.von)?.push([wort, k.nach]);
    }
  }
  return {
    zustaende: echt.map((z) => z.id), start: echt.filter((z) => z.start).map((z) => z.id),
    final: new Set(echt.filter((z) => z.end).map((z) => z.id)), delta, alphabet: [...alpha].sort(),
  };
}
/** Ausführungszustand: Menge von (Zustand, Rest eines Wortkanten-Labels) */
type Konf = string; // "q\u0000rest"
const konf = (q: string, rest: string) => `${q}\u0000${rest}`;
const auf = (k: Konf) => k.split('\u0000') as [string, string];
export function huelle(m: Maschine, menge: Iterable<Konf>): Set<Konf> {
  const erg = new Set(menge), stapel = [...erg];
  while (stapel.length) {
    const [q, rest] = auf(stapel.pop()!);
    if (rest) continue;
    for (const [w, z] of m.delta.get(q) ?? []) if (w === '') { const k = konf(z, ''); if (!erg.has(k)) { erg.add(k); stapel.push(k); } }
  }
  return erg;
}
export function startKonf(m: Maschine): Set<Konf> { return huelle(m, m.start.map((q) => konf(q, ''))); }
export function schritt(m: Maschine, menge: Set<Konf>, c: string): Set<Konf> {
  const neu: Konf[] = [];
  for (const k of menge) {
    const [q, rest] = auf(k);
    if (rest) { if (rest[0] === c) neu.push(rest.length === 1 ? konf(q, '') : konf(q, rest.slice(1))); continue; }
    for (const [w, z] of m.delta.get(q) ?? []) if (w && w[0] === c) neu.push(w.length === 1 ? konf(z, '') : konf(z, w.slice(1)));
  }
  return huelle(m, neu);
}
/** Zustände, in denen der Automat "steht" (mitten in Wortkanten zählt der Zielzustand nicht) */
export function aktiveZustaende(menge: Set<Konf>): string[] {
  return [...new Set([...menge].map(auf).filter(([, r]) => !r).map(([q]) => q))];
}
export function akzeptiert(m: Maschine, wort: string): boolean {
  let s = startKonf(m);
  for (const c of wort) s = schritt(m, s, c);
  return aktiveZustaende(s).some((q) => m.final.has(q));
}
export function istDeterministisch(m: Maschine): { det: boolean; vollstaendig: boolean; grund?: string } {
  if (m.start.length !== 1) return { det: false, vollstaendig: false, grund: tl(`${m.start.length} Startzustände`, `${m.start.length} start states`) };
  let vollst = true;
  for (const q of m.zustaende) {
    const ue = m.delta.get(q) ?? [];
    if (ue.some(([w]) => w.length !== 1)) return { det: false, vollstaendig: false, grund: tl(`${q} hat ε- oder Wortkanten`, `${q} has ε- or word edges`) };
    for (const a of m.alphabet) {
      const n = ue.filter(([w]) => w === a).length;
      if (n > 1) return { det: false, vollstaendig: false, grund: tl(`${q} hat mehrere ${a}-Kanten`, `${q} has several ${a}-edges`) };
      if (n === 0) vollst = false;
    }
  }
  return { det: true, vollstaendig: vollst };
}
/** Alle akzeptierten Wörter bis zur Länge n (höchstens max Stück) */
export function woerter(m: Maschine, n: number, max = 60): string[] {
  const erg: string[] = [];
  let ebene: [string, Set<Konf>][] = [['', startKonf(m)]];
  for (let l = 0; l <= n && erg.length < max; l++) {
    for (const [w, s] of ebene) if (aktiveZustaende(s).some((q) => m.final.has(q))) { erg.push(w || 'ε'); if (erg.length >= max) break; }
    if (l === n) break;
    const naechste: [string, Set<Konf>][] = [];
    for (const [w, s] of ebene) for (const c of m.alphabet) { const t = schritt(m, s, c); if (t.size) naechste.push([w + c, t]); }
    ebene = naechste;
    if (ebene.length > 20000) break;
  }
  return erg;
}

/* ---------- Potenzmengenkonstruktion ---------- */
export interface PmkSchritt { menge: string[]; ziele: Record<string, string[]> }
export interface Pmk { schritte: PmkSchritt[]; start: string[]; final: string[][]; alphabet: string[] }
const mname = (m: string[]) => (m.length ? `{${m.join(',')}}` : '∅');
export function potenzmenge(m: Maschine): Pmk {
  // erst Wortkanten in Einzelzeichen zerlegen, dann ε-Hülle
  const sortiere = (s: string[]) => [...new Set(s)].sort((a, b) => m.zustaende.indexOf(a) - m.zustaende.indexOf(b));
  const start = sortiere(aktiveZustaende(startKonf(m)));
  const gesehen = new Map<string, string[]>([[mname(start), start]]);
  const warte = [start];
  const schritte: PmkSchritt[] = [];
  while (warte.length) {
    const M = warte.shift()!;
    const ziele: Record<string, string[]> = {};
    for (const a of m.alphabet) {
      const t = sortiere(aktiveZustaende(schritt(m, huelle(m, M.map((q) => konf(q, ''))), a)));
      ziele[a] = t;
      if (!gesehen.has(mname(t))) { gesehen.set(mname(t), t); warte.push(t); }
    }
    schritte.push({ menge: M, ziele });
  }
  return { schritte, start, final: [...gesehen.values()].filter((M) => M.some((q) => m.final.has(q))), alphabet: m.alphabet };
}
export const mengenName = mname;

/* ---------- Minimierung (Verfeinerung der Partition) ---------- */
export interface MinRunde { klassen: string[][]; tabelle: Record<string, Record<string, number>> }
export function minimiere(m: Maschine): { erreichbar: string[]; runden: MinRunde[] } | { fehler: string } {
  const det = istDeterministisch(m);
  if (!det.det) return { fehler: tl(`Der Automat ist nicht deterministisch (${det.grund}). Wandle ihn zuerst mit der Potenzmengenkonstruktion um.`, `The automaton is not deterministic (${det.grund}). Convert it with the subset construction first.`) };
  if (!det.vollstaendig) return { fehler: tl('Der Automat ist nicht vollständig. Ergänze zuerst einen Fangzustand für die fehlenden Übergänge.', 'The automaton is not complete. First add a trap state for the missing transitions.') };
  const d = (q: string, a: string) => (m.delta.get(q) ?? []).find(([w]) => w === a)![1];
  const erreichbar: string[] = [m.start[0]];
  for (let i = 0; i < erreichbar.length; i++) for (const a of m.alphabet) { const z = d(erreichbar[i], a); if (!erreichbar.includes(z)) erreichbar.push(z); }
  const K = m.zustaende.filter((q) => erreichbar.includes(q));
  let klassen = [K.filter((q) => m.final.has(q)), K.filter((q) => !m.final.has(q))].filter((k) => k.length);
  const runden: MinRunde[] = [];
  for (;;) {
    const idx = (q: string) => klassen.findIndex((k) => k.includes(q));
    const tabelle: Record<string, Record<string, number>> = {};
    for (const q of K) { tabelle[q] = {}; for (const a of m.alphabet) tabelle[q][a] = idx(d(q, a)); }
    runden.push({ klassen, tabelle });
    const neu: string[][] = [];
    for (const k of klassen) {
      const gruppen = new Map<string, string[]>();
      for (const q of k) { const sig = m.alphabet.map((a) => tabelle[q][a]).join(','); gruppen.set(sig, [...(gruppen.get(sig) ?? []), q]); }
      neu.push(...gruppen.values());
    }
    if (neu.length === klassen.length) break;
    klassen = neu;
  }
  return { erreichbar: K, runden };
}

/* ---------- Automatisches Layout für erzeugte Automaten ---------- */
export function layout(ids: string[], kanten: [string, string][], start: string, dx = 130, dy = 90): Record<string, [number, number]> {
  const tiefe = new Map<string, number>([[start, 0]]);
  const q = [start];
  while (q.length) { const v = q.shift()!; for (const [a, b] of kanten) if (a === v && !tiefe.has(b)) { tiefe.set(b, tiefe.get(v)! + 1); q.push(b); } }
  let max = Math.max(0, ...tiefe.values());
  for (const v of ids) if (!tiefe.has(v)) tiefe.set(v, ++max);
  const spalten = new Map<number, string[]>();
  for (const v of ids) { const t = tiefe.get(v)!; spalten.set(t, [...(spalten.get(t) ?? []), v]); }
  const hoechste = Math.max(...[...spalten.values()].map((s) => s.length));
  const pos: Record<string, [number, number]> = {};
  for (const [t, vs] of spalten) vs.forEach((v, i) => { pos[v] = [60 + t * dx, 60 + (i + (hoechste - vs.length) / 2) * dy]; });
  return pos;
}
