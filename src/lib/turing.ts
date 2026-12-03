// Turing-Maschinen für Kapitel 6: Einlesen, Rechnen (auch nichtdeterministisch), Konfigurationen, Zustandsdiagramm, Gödelisierung.
//
// Textformat (eine Angabe pro Zeile; Kommentare mit // oder %, denn # ist das Blank):
//   start: q0
//   layout: q0@60,80 q1@200,80 h@200,200      (optional)
//   q0 # -> q1 L           oder  q0, # -> q1, L    oder  δ(q0, #) = (q1, L)
// Rechts steht der neue Zustand (h = Haltezustand) und die Bandoperation: L, R oder ein zu schreibendes Zeichen.
// Gibt es zu (q, a) mehrere Zeilen, ist die Maschine nichtdeterministisch.
// Bandzeichen sind einzelne Zeichen oder Namen wie x_a, Y1. Das Blank ist #.

import { symHtml } from './kontextfrei';
import { tl } from './i18n';
import { layout as autoLayout } from './automat';

export { symHtml };

export const BLANK = '#';
export const HALT = 'h';

export type Ueb = { von: string; liest: string; nach: string; tut: string; nr: number };
export type TM = { start: string; zustaende: string[]; delta: Ueb[]; pos: Record<string, [number, number]>; alphabet: string[]; det: boolean };
/** Konfiguration: band[i] ist die Zelle mit der Nummer basis + i (basis ≤ 0 nur beim beidseitig unendlichen Band). */
export type Konf = { q: string; band: string[]; basis: number; kopf: number };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function zeilenTeile(z: string): [string, string, string, string] | null {
  const s = z.replace(/δ|delta|Δ/gi, ' ').replace(/[(),]/g, ' ').replace(/=|→|⊢/g, '->');
  const m = /^(.*?)->(.*)$/.exec(s);
  if (!m) return null;
  const l = m[1].trim().split(/\s+/), r = m[2].trim().split(/\s+/);
  if (l.length !== 2 || r.length !== 2) return null;
  return [l[0], l[1], r[0], r[1]];
}

export function lies(text: string): TM {
  let start = '';
  const delta: Ueb[] = [], zustaende: string[] = [], pos: Record<string, [number, number]> = {};
  const alphabet = new Set<string>([BLANK]);
  const merke = (q: string) => { if (q !== HALT && !zustaende.includes(q)) zustaende.push(q); };
  text.split('\n').map((z) => z.replace(/(\/\/|%).*$/, '').trim()).forEach((z, i) => {
    if (!z) return;
    let m = /^start\s*:\s*(\S+)$/i.exec(z);
    if (m) { start = m[1]; merke(start); return; }
    m = /^layout\s*:\s*(.*)$/i.exec(z);
    if (m) { for (const t of m[1].split(/\s+/)) { const p = /^(\S+)@(-?\d+),(-?\d+)$/.exec(t); if (p) pos[p[1]] = [+p[2], +p[3]]; } return; }
    const t = zeilenTeile(z);
    if (!t) throw new Error(tl(`Zeile ${i + 1}: „${z}“ verstehe ich nicht. Erwartet wird etwa „q0 a -> q1 R“ (Zustand, gelesenes Zeichen -> neuer Zustand, L/R oder zu schreibendes Zeichen).`, `Line ${i + 1}: I do not understand “${z}”. Expected is something like “q0 a -> q1 R” (state, symbol read -> new state, L/R or symbol to write).`));
    const [von, liest, nach, tut] = t;
    if (von === HALT) throw new Error(tl(`Zeile ${i + 1}: Aus dem Haltezustand h führt kein Übergang heraus.`, `Line ${i + 1}: no transition leads out of the halting state h.`));
    merke(von); merke(nach);
    alphabet.add(liest); if (tut !== 'L' && tut !== 'R') alphabet.add(tut);
    delta.push({ von, liest, nach, tut, nr: delta.length + 1 });
  });
  if (!start) start = delta[0]?.von ?? '';
  if (!start) throw new Error(tl('Es gibt noch keine Übergänge.', 'There are no transitions yet.'));
  if (!zustaende.includes(start)) zustaende.unshift(start);
  const det = !delta.some((d, i) => delta.some((e, j) => j < i && e.von === d.von && e.liest === d.liest));
  // fehlende Positionen automatisch
  const alle = [...zustaende, ...(delta.some((d) => d.nach === HALT) ? [HALT] : [])];
  if (alle.some((q) => !pos[q])) {
    const auto = autoLayout(alle, delta.map((d) => [d.von, d.nach] as [string, string]), start, 170, 120);
    for (const q of alle) if (!pos[q]) pos[q] = auto[q];
  }
  return { start, zustaende, delta, pos, alphabet: [...alphabet], det };
}

/** Eingabe: Bandinhalt zwischen dem führenden # und dem Kopf, z. B. „aabb“ oder „|||#||||“. „ε“ = leeres Wort. */
export function eingabeZeichen(roh: string, alphabet: string[] = []): string[] {
  const t = roh.trim();
  if (t === '' || t === 'ε' || t === 'eps') return [];
  if (/\s/.test(t)) return t.split(/\s+/).flatMap((w, i) => (i ? [BLANK, ...eingabeZeichen(w, alphabet)] : eingabeZeichen(w, alphabet)));
  // längere Bandzeichen (x_a, Y1) zuerst erkennen
  const lang = alphabet.filter((a) => a.length > 1).sort((a, b) => b.length - a.length);
  const out: string[] = [];
  for (let i = 0; i < t.length;) {
    const l = lang.find((a) => t.startsWith(a, i));
    if (l) { out.push(l); i += l.length; } else { const c = [...t.slice(i)][0]; out.push(c); i += c.length; }
  }
  return out;
}

/** Startkonfiguration s, #w#̲ (Kopf rechts neben der Eingabe) oder mit dem Kopf auf dem ersten Zeichen. */
export type Kopf = 'rechts' | 'erstes' | 'lba';
/** lba: Band $ w ¢ ohne Blanks, Kopf auf dem letzten Eingabezeichen (bei ε auf dem # zwischen den Markern). */
export function startKonf(M: TM, w: string[], kopf: Kopf = 'rechts'): Konf {
  if (kopf === 'lba') { const band = ['$', ...(w.length ? w : [BLANK]), '¢']; return { q: M.start, band, basis: 0, kopf: band.length - 2 }; }
  return { q: M.start, band: [BLANK, ...w, BLANK], basis: 0, kopf: kopf === 'rechts' ? w.length + 1 : 1 };
}

export const zeichen = (k: Konf, p = k.kopf) => k.band[p - k.basis] ?? BLANK;

export function passende(M: TM, k: Konf): Ueb[] {
  if (k.q === HALT) return [];
  const a = zeichen(k);
  return M.delta.filter((d) => d.von === k.q && d.liest === a);
}

/** Ein Schritt mit Übergang d. null bedeutet: Die Maschine hängt (Linksschritt am linken Bandende). */
export function schritt(k: Konf, d: Ueb, zweiseitig = false): Konf | null {
  let band = k.band.slice(), basis = k.basis, kopf = k.kopf;
  if (d.tut === 'L') {
    if (kopf === 0 && !zweiseitig) return null;
    kopf--;
    if (kopf < basis) { band.unshift(BLANK); basis--; }
  } else if (d.tut === 'R') {
    kopf++;
    if (kopf - basis >= band.length) band.push(BLANK);
  } else band[kopf - basis] = d.tut;
  return { q: d.nach, band, basis, kopf };
}

export type Ende = 'halt' | 'haengt' | 'stecken' | 'schleife' | 'grenze';
export type Lauf = { konf: Konf[]; via: (Ueb | undefined)[]; ende: Ende };

const schl = (k: Konf) => `${k.q}|${k.kopf}|${trimm(k).join(' ')}`;
function trimm(k: Konf): string[] {
  // Band ohne Blanks am Rand, mit der Kopfposition eingerechnet
  let a = 0, b = k.band.length - 1;
  while (a < b && k.band[a] === BLANK && a + k.basis < k.kopf && a + k.basis < 0) a++;
  while (b > a && k.band[b] === BLANK && b + k.basis > k.kopf) b--;
  return [String(a + k.basis), ...k.band.slice(a, b + 1)];
}

/** Deterministischer Lauf (bei mehreren passenden Übergängen wird der erste genommen). */
export function lauf(M: TM, w: string[], o: { kopf?: Kopf; zweiseitig?: boolean; max?: number; start?: Konf } = {}): Lauf {
  const max = o.max ?? 3000;
  let k = o.start ?? startKonf(M, w, o.kopf);
  const konf = [k], via: (Ueb | undefined)[] = [undefined];
  const gesehen = new Set([schl(k)]);
  for (let i = 0; i < max; i++) {
    if (k.q === HALT) return { konf, via, ende: 'halt' };
    const d = passende(M, k)[0];
    if (!d) return { konf, via, ende: 'stecken' };
    const n = schritt(k, d, o.zweiseitig);
    if (!n) return { konf, via, ende: 'haengt' };
    k = n; konf.push(k); via.push(d);
    const s = schl(k);
    if (gesehen.has(s)) return { konf, via, ende: 'schleife' };
    gesehen.add(s);
  }
  return { konf, via, ende: k.q === HALT ? 'halt' : 'grenze' };
}

/** Konfiguration in Skriptschreibweise q, w a̲ u (u ohne Blanks am Ende; beim zweiseitigen Band auch w ohne Blanks am Anfang). */
export function konfTeile(k: Konf, zweiseitig = false): { q: string; w: string[]; a: string; u: string[] } {
  const i = k.kopf - k.basis;
  let w = k.band.slice(0, Math.max(0, i));
  if (zweiseitig) { while (w.length && w[0] === BLANK) w = w.slice(1); }
  let u = k.band.slice(i + 1);
  while (u.length && u[u.length - 1] === BLANK) u = u.slice(0, -1);
  return { q: k.q, w, a: zeichen(k), u };
}
const zeichenHtml = (s: string) => (s.length > 1 ? symHtml(s) : esc(s));
export const bandHtml = (w: string[]) => w.map(zeichenHtml).join('');
export function konfHtml(k: Konf, zweiseitig = false): string {
  const t = konfTeile(k, zweiseitig);
  return `${symHtml(t.q)}, ${bandHtml(t.w)}<u class="tt-kopf">${zeichenHtml(t.a)}</u>${bandHtml(t.u)}`;
}
export const tutHtml = (s: string) => (s === 'L' || s === 'R' ? s : zeichenHtml(s));
export const uebHtml = (d: Ueb) => `δ(${symHtml(d.von)}, ${zeichenHtml(d.liest)}) = (${symHtml(d.nach)}, ${tutHtml(d.tut)})`;
export const uebText = (d: Ueb) => `${d.von} ${d.liest} -> ${d.nach} ${d.tut}`;

/* ---------- Nichtdeterminismus: Konfigurationsbaum ---------- */
export type Knoten = { k: Konf; via?: Ueb; eltern?: number; tiefe: number; weg: number[]; ende?: Ende };
/** Baum aller Rechnungen bis zur Tiefe t (Breitensuche). Kinder in der Reihenfolge der Übergänge. */
export function baum(M: TM, w: string[], tiefe: number, o: { kopf?: Kopf; maxKnoten?: number } = {}): Knoten[] {
  const max = o.maxKnoten ?? 400;
  const knoten: Knoten[] = [{ k: startKonf(M, w, o.kopf), tiefe: 0, weg: [] }];
  for (let i = 0; i < knoten.length && knoten.length < max; i++) {
    const v = knoten[i];
    if (v.k.q === HALT) { v.ende = 'halt'; continue; }
    const ps = passende(M, v.k);
    if (!ps.length) { v.ende = 'stecken'; continue; }
    if (v.tiefe >= tiefe) continue;
    ps.forEach((d, j) => {
      const n = schritt(v.k, d);
      if (!n) { if (ps.length === 1) v.ende = 'haengt'; return; }
      if (knoten.length < max) knoten.push({ k: n, via: d, eltern: i, tiefe: v.tiefe + 1, weg: [...v.weg, j + 1] });
    });
  }
  return knoten;
}
/** Höchstzahl möglicher Nachfolger r = max |Δ(q, a)|. */
export const verzweigung = (M: TM) => Math.max(1, ...M.delta.map((d) => M.delta.filter((e) => e.von === d.von && e.liest === d.liest).length));

/* ---------- Zustandsdiagramm ---------- */
export function tmSvg(M: TM, o: { aktiv?: string; kante?: Ueb; beschriftung?: string } = {}): string {
  const alle = [...M.zustaende, ...(M.delta.some((d) => d.nach === HALT) || M.pos[HALT] ? [HALT] : [])];
  const pos = M.pos;
  const R = 22;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const box = (x: number, y: number) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
  const teile: string[] = [], labels: string[] = [];
  const gruppen = new Map<string, Ueb[]>();
  for (const d of M.delta) { const k = `${d.von}\u0001${d.nach}`; gruppen.set(k, [...(gruppen.get(k) ?? []), d]); }
  const id = `tm${Math.random().toString(36).slice(2, 7)}`;
  const zeile = (d: Ueb) => `${d.liest.length > 1 ? symHtml(d.liest, true) : esc(d.liest)}, ${d.tut.length > 1 ? symHtml(d.tut, true) : esc(d.tut)}`;
  const textBlock = (ds: Ueb[], x: number, y0: number, oben: boolean) => {
    const h = 17;
    ds.forEach((d, i) => {
      const y = oben ? y0 - (ds.length - 1 - i) * h : y0 + i * h;
      const akt = o.kante === d;
      labels.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="14" fill="${akt ? 'var(--ti-neu, #e8590c)' : 'currentColor'}"${akt ? ' font-weight="700"' : ''} paint-order="stroke" stroke="var(--sl-color-bg, #fff)" stroke-width="4" data-nr="${d.nr}">${zeile(d)}</text>`);
      const b = (d.liest.length + d.tut.length + 2) * 4.5 + 4; box(x - b, y - 13); box(x + b, y + 4);
    });
  };
  for (const [k, ds] of gruppen) {
    const [a, b] = k.split('\u0001');
    const [x1, y1] = pos[a], [x2, y2] = pos[b];
    const akt = !!o.kante && ds.includes(o.kante);
    const farbe = akt ? 'var(--ti-neu, #e8590c)' : 'currentColor';
    const pfeil = `marker-end="url(#${id}${akt ? 'n' : 'p'})"`;
    if (a === b) {
      // Schleife nach oben, bei Zuständen mit Nachbarn oben nach unten
      // (auch bei weiter entfernten Nachbarn, wenn eine Kante senkrecht nach oben bzw. unten führt)
      const verbunden = (q: string) => gruppen.has(`${a}\u0001${q}`) || gruppen.has(`${q}\u0001${a}`);
      const nah = (q: string, oben: boolean) => q !== a && Math.abs(pos[q][0] - x1) < 60 && (oben ? pos[q][1] < y1 : pos[q][1] > y1) && (Math.abs(pos[q][1] - y1) < 130 || verbunden(q));
      const unten = alle.some((q) => nah(q, true)) && !alle.some((q) => nah(q, false));
      const s = unten ? 1 : -1;
      const d = `M ${x1 - 10} ${y1 + s * (R - 2)} C ${x1 - 38} ${y1 + s * (R + 52)}, ${x1 + 38} ${y1 + s * (R + 52)}, ${x1 + 10} ${y1 + s * (R - 2)}`;
      teile.push(`<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${akt ? 2.2 : 1.4}" ${pfeil}/>`);
      box(x1 - 40, y1 + s * (R + 48));
      textBlock(ds, x1, unten ? y1 + R + 62 : y1 - R - 50, !unten);
      continue;
    }
    const gegen = gruppen.has(`${b}\u0001${a}`);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
    const imWeg = alle.some((q) => q !== a && q !== b && Math.abs((pos[q][0] - x1) * nx + (pos[q][1] - y1) * ny) < R + 8 && (pos[q][0] - x1) * dx + (pos[q][1] - y1) * dy > 0 && (pos[q][0] - x1) * dx + (pos[q][1] - y1) * dy < len * len);
    const bend = gegen ? 0.22 : imWeg ? 0.3 : 0;
    const s = -1;
    const mx = (x1 + x2) / 2 + s * nx * bend * len, my = (y1 + y2) / 2 + s * ny * bend * len;
    const qx = 2 * mx - (x1 + x2) / 2, qy = 2 * my - (y1 + y2) / 2;
    const u1x = qx - x1, u1y = qy - y1, l1 = Math.hypot(u1x, u1y) || 1, u2x = x2 - qx, u2y = y2 - qy, l2 = Math.hypot(u2x, u2y) || 1;
    const sx = x1 + (u1x / l1) * R, sy = y1 + (u1y / l1) * R, ex = x2 - (u2x / l2) * (R + 2), ey = y2 - (u2y / l2) * (R + 2);
    teile.push(`<path d="M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="${farbe}" stroke-width="${akt ? 2.2 : 1.4}" ${pfeil}/>`);
    box(mx, my);
    // Beschriftung neben die Kurvenmitte, auf die Außenseite der Biegung bzw. über waagerechte Kanten
    const senkrecht = Math.abs(dx) < Math.abs(dy) * 0.5;
    if (senkrecht) {
      const rechts = bend ? (s * nx > 0) : true;
      const x = mx + (rechts ? 1 : -1) * (12 + Math.max(...ds.map((d) => (d.liest.length + d.tut.length + 2) * 4.5)));
      textBlock(ds, x, my - (ds.length - 1) * 8.5 + 5, false);
    } else {
      const oben = bend ? s * ny < 0 : true;
      textBlock(ds, mx, oben ? my - 7 : my + 17, oben);
    }
  }
  const knoten = alle.map((q) => {
    const [x, y] = pos[q]; box(x - R - (q === M.start ? 30 : 0), y - R); box(x + R, y + R);
    const akt = o.aktiv === q;
    const start = q === M.start ? `<path d="M ${x - R - 30} ${y} L ${x - R - 3} ${y}" stroke="currentColor" stroke-width="1.4" marker-end="url(#${id}p)"/>` : '';
    return `${start}<g data-q="${esc(q)}"><circle cx="${x}" cy="${y}" r="${R}" fill="${akt ? 'var(--ti-neu-bg, #ffe8cc)' : 'var(--sl-color-bg, #fff)'}" stroke="${akt ? 'var(--ti-neu, #e8590c)' : 'currentColor'}" stroke-width="${akt ? 2.4 : 1.4}"/>${q === HALT ? `<circle cx="${x}" cy="${y}" r="${R - 4}" fill="none" stroke="${akt ? 'var(--ti-neu, #e8590c)' : 'currentColor'}" stroke-width="1.2"/>` : ''}<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="15" font-style="italic" fill="currentColor">${symHtml(q, true)}</text></g>`;
  });
  const pad = 12;
  minX -= pad; minY -= pad; maxX += pad; maxY += pad;
  const mk = (n: string, f: string) => `<marker id="${id}${n}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${f}"/></marker>`;
  return `<svg viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}" width="${(maxX - minX).toFixed(0)}" style="max-width:100%;height:auto" role="img" aria-label="${esc(o.beschriftung ?? tl('Zustandsdiagramm einer Turing-Maschine', 'State diagram of a Turing machine'))}"><defs>${mk('p', 'currentColor')}${mk('n', 'var(--ti-neu, #e8590c)')}</defs>${teile.join('')}${knoten.join('')}${labels.join('')}</svg>`;
}

/* ---------- Gödelisierung (Definition im Skript) ---------- */
export type GoedelEintrag = { i: number; j: number; text: string; d?: Ueb };
export type Goedel = { zeilen: { i: number; q: string; eintraege: GoedelEintrag[] }[]; wort: string; nummer: Record<string, number>; index: Record<string, number>; l: number };

/**
 * g(M) nach dem Skript. zustandsNr: Reihenfolge der Zustände (Startzustand = q1), index: Bandzeichen → j mit a_j (# = a0).
 * Schreibweise: α β ρ λ a |
 */
export function goedel(M: TM, index: Record<string, number>, reihenfolge?: string[]): Goedel {
  const qs = reihenfolge ?? [M.start, ...M.zustaende.filter((q) => q !== M.start)];
  if (qs[0] !== M.start) throw new Error('Der Startzustand muss die Nummer 1 bekommen.');
  const nummer: Record<string, number> = { [HALT]: 0 };
  qs.forEach((q, k) => { nummer[q] = k + 1; });
  for (const a of M.alphabet) if (index[a] === undefined) throw new Error(tl(`Für das Zeichen „${a}“ fehlt die Nummer j mit ${a} = a_j.`, `The number j with ${a} = a_j is missing for the symbol “${a}”.`));
  if (index[BLANK] !== 0) throw new Error('Das Blank # muss a₀ sein.');
  const l = Math.max(...M.alphabet.map((a) => index[a]));
  const zeichenZu = new Map(Object.entries(index).map(([a, j]) => [j, a]));
  const zeilen = qs.map((q, k) => {
    const eintraege: GoedelEintrag[] = [];
    for (let j = 0; j <= l; j++) {
      const a = zeichenZu.get(j);
      const d = a !== undefined && M.alphabet.includes(a) ? M.delta.find((e) => e.von === q && e.liest === a) : undefined;
      let text = '';
      if (d) {
        const t = '|'.repeat(nummer[d.nach]);
        text = d.tut === 'L' ? `${t}λ` : d.tut === 'R' ? `${t}ρ` : `${t}a${'|'.repeat(index[d.tut] + 1)}`;
      }
      eintraege.push({ i: k + 1, j, text, d });
    }
    return { i: k + 1, q, eintraege };
  });
  const wort = zeilen.map((z) => `αβ${z.eintraege.map((e) => e.text).join('β')}`).join('');
  return { zeilen, wort, nummer, index, l };
}

/** g(w) = a|^(j1+1) … a|^(jm+1) */
export const goedelWort = (w: string[], index: Record<string, number>) => w.map((a) => `a${'|'.repeat(index[a] + 1)}`).join('');

/** Gödelwort wieder lesen: liefert die Übergänge δ(q_i, a_j) = (q_t, op) mit op = 'L' | 'R' | j. */
export function dekodiere(g: string): { i: number; j: number; t: number; op: string }[] {
  const s = g.replace(/\s+/g, '').replace(/A/g, 'α').replace(/B/g, 'β').replace(/r/g, 'ρ').replace(/l/g, 'λ');
  if (!s.startsWith('αβ')) throw new Error(tl('Ein Gödelwort beginnt mit αβ (Beginn der ersten Zeile).', 'A Gödel word starts with αβ (start of the first row).'));
  if (/[^αβρλa|]/.test(s)) throw new Error(tl('Erlaubt sind nur die Zeichen α β ρ λ a | (oder A B r l a |).', 'Only the symbols α β ρ λ a | (or A B r l a |) are allowed.'));
  const out: { i: number; j: number; t: number; op: string }[] = [];
  s.split('α').slice(1).forEach((zeile, k) => {
    if (!zeile.startsWith('β')) throw new Error(`Zeile ${k + 1}: Nach α muss β folgen.`);
    zeile.slice(1).split('β').forEach((e, j) => {
      if (!e) return;
      const m = /^(\|*)(λ|ρ|a(\|+))$/.exec(e);
      if (!m) throw new Error(tl(`Eintrag E(${k + 1},${j}) „${e}“ hat nicht die Form |^t λ, |^t ρ oder |^t a|^(r+1).`, `Entry E(${k + 1},${j}) “${e}” does not have the form |^t λ, |^t ρ or |^t a|^(r+1).`));
      out.push({ i: k + 1, j, t: m[1].length, op: m[2] === 'λ' ? 'L' : m[2] === 'ρ' ? 'R' : String(m[3].length - 1) });
    });
  });
  return out;
}
