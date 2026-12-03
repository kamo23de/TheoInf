// Flussdiagramme für Turing-Maschinen (Kapitel 6): Einlesen, Ausführen (Makro für Makro oder Einzelschritt), Zeichnen.
//
// Textformat (Kommentare mit //):
//   baender: 2                      (optional, Standard 1)
//   start: A
//   A: L_# R @40,40                 Knoten = Folge von Maschinen, @x,y = Position der linken Kante (Mitte)
//   A -σ≠#-> B                      bedingter Pfeil (Bedingung = Zeichen unter dem Kopf nach Ende von A)
//   B -> A  bogen=-50               unbedingter Pfeil; bogen < 0 nach oben, > 0 nach unten
//   A -#-> C  von=1  zu=0           Pfeil startet unter/über Maschine Nr. 1 von A und endet an Maschine Nr. 0 von C
// Maschinen: L, R, L_x, R_x (bis zum nächsten x), L_!x, R_!x (bis zum nächsten Zeichen ≠ x), σ (gemerktes Zeichen schreiben),
//            jedes andere Wort schreibt dieses Zeichen. Bei mehreren Bändern: Index ^i, z. B. R^2, L_#^1, σ^2.
// Bedingungen: a | a,b | σ (jedes Zeichen, merken) | σ≠# | !# (≠ #, ohne merken) | mit Band: σ^1≠#, #^2.

import { symHtml } from './kontextfrei';
import { tl } from './i18n';

export const BLANK = '#';
export type Masch = { art: 'L' | 'R' | 'LS' | 'RS' | 'W'; x: string; nicht: boolean; band: number; text: string };
export type FKnoten = { name: string; m: Masch[]; x: number; y: number; notiz?: string };
export type Bed = { art: 'immer' | 'zeichen' | 'var' | 'nicht'; zeichen: string[]; band: number; text: string };
export type FKante = { von: string; nach: string; bed: Bed; bogen: number; vonM?: number; zuM?: number };
export type Fluss = { baender: number; start: string; knoten: FKnoten[]; kanten: FKante[] };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function bandIndex(t: string): [string, number] {
  const m = /^(.*?)(?:\^\(?(\d)\)?|([¹²³]))$/.exec(t);
  if (!m) return [t, 1];
  return [m[1], m[2] ? +m[2] : '¹²³'.indexOf(m[3]) + 1];
}
function lesM(t: string): Masch {
  const [k, band] = bandIndex(t);
  let m = /^([LR])$/.exec(k);
  if (m) return { art: m[1] as 'L' | 'R', x: '', nicht: false, band, text: t };
  m = /^([LR])_(!|¬)?(.+)$/.exec(k);
  if (m) return { art: (m[1] + 'S') as 'LS' | 'RS', x: m[3], nicht: !!m[2], band, text: t };
  return { art: 'W', x: k, nicht: false, band, text: t };
}
function lesBed(t: string): Bed {
  const s = t.trim();
  if (!s) return { art: 'immer', zeichen: [], band: 1, text: '' };
  let m = /^σ(?:\^\(?(\d)\)?)?\s*(?:≠|!=)\s*(.+)$/.exec(s);
  if (m) return { art: 'var', zeichen: m[2].split(','), band: m[1] ? +m[1] : 1, text: s };
  m = /^σ(?:\^\(?(\d)\)?)?$/.exec(s);
  if (m) return { art: 'var', zeichen: [], band: m[1] ? +m[1] : 1, text: s };
  m = /^(?:!|¬)(.+)$/.exec(s);
  if (m) { const [x, band] = bandIndex(m[1]); return { art: 'nicht', zeichen: [x], band, text: s }; }
  const teile = s.split(',').map((x) => bandIndex(x.trim()));
  return { art: 'zeichen', zeichen: teile.map((x) => x[0]), band: teile[0][1], text: s };
}

export function liesFluss(text: string): Fluss {
  let baender = 1, start = '';
  const knoten: FKnoten[] = [], kanten: FKante[] = [];
  text.split('\n').map((z) => z.replace(/\/\/.*$/, '').trim()).forEach((z, i) => {
    if (!z) return;
    let m = /^b(?:ae|ä)nder\s*:\s*(\d)$/i.exec(z);
    if (m) { baender = +m[1]; return; }
    m = /^start\s*:\s*(\S+)$/i.exec(z);
    if (m) { start = m[1]; return; }
    m = /^(\S+?)\s+(?:-(.*?))?->\s*(\S+)(.*)$/.exec(z);
    if (m && !/^\S+:/.test(z)) {
      const opt = m[4];
      const zahl = (n: string) => { const r = new RegExp(`${n}=(-?\\d+)`).exec(opt); return r ? +r[1] : undefined; };
      kanten.push({ von: m[1], nach: m[3], bed: lesBed(m[2] ?? ''), bogen: zahl('bogen') ?? 0, vonM: zahl('von'), zuM: zahl('zu') });
      return;
    }
    const nm = /^(.*?)\s+"([^"]*)"\s*$/.exec(z);
    const [haupt, notiz] = nm ? [nm[1], nm[2]] : [z, undefined];
    m = /^(\S+?)\s*:\s*(.*?)\s*@(-?\d+),(-?\d+)\s*$/.exec(haupt) ?? /^(\S+?)\s*:\s*(.*)$/.exec(haupt);
    if (m) {
      knoten.push({ name: m[1], m: m[2].trim().split(/\s+/).filter(Boolean).map(lesM), x: m[3] ? +m[3] : 40 + knoten.length * 160, y: m[4] ? +m[4] : 40, notiz });
      return;
    }
    throw new Error(tl(`Zeile ${i + 1}: „${z}“ verstehe ich nicht.`, `Line ${i + 1}: I do not understand “${z}”.`));
  });
  if (!knoten.length) throw new Error(tl('Es gibt noch keine Knoten.', 'There are no nodes yet.'));
  if (!start) start = knoten[0].name;
  for (const k of kanten) for (const n of [k.von, k.nach]) if (!knoten.some((x) => x.name === n)) throw new Error(tl(`Der Knoten „${n}“ ist nicht definiert.`, `The node “${n}” is not defined.`));
  return { baender, start, knoten, kanten };
}

/* ---------- Ausführen ---------- */
export type Band = { z: string[]; kopf: number };
export type FZustand = {
  knoten: string; m: number; gestartet: boolean;   // gestartet: Suchmaschine hat schon den ersten Schritt gemacht
  baender: Band[]; sigma: string; schritte: number; ende?: 'halt' | 'haengt' | 'grenze' | 'schleife'; info: string; kante?: FKante;
};

export function startZustand(F: Fluss, eingaben: string[][], kopf: 'rechts' | 'erstes' | number = 'rechts'): FZustand {
  const baender: Band[] = [];
  for (let i = 0; i < F.baender; i++) {
    const w = eingaben[i] ?? [];
    if (i > 0 && !w.length) { baender.push({ z: [BLANK], kopf: 0 }); continue; }
    baender.push({ z: [BLANK, ...w, BLANK], kopf: typeof kopf === 'number' && i === 0 ? kopf : kopf === 'erstes' ? 1 : w.length + 1 });
  }
  return { knoten: F.start, m: 0, gestartet: false, baender, sigma: '', schritte: 0, info: 'Start.' };
}
const kopie = (s: FZustand): FZustand => ({ ...s, baender: s.baender.map((b) => ({ z: b.z.slice(), kopf: b.kopf })), kante: undefined });
const lesen = (b: Band) => b.z[b.kopf] ?? BLANK;

function bedPasst(b: Bed, s: FZustand): boolean {
  const c = lesen(s.baender[b.band - 1]);
  if (b.art === 'immer') return true;
  if (b.art === 'zeichen') return b.zeichen.includes(c);
  if (b.art === 'nicht') return !b.zeichen.includes(c);
  return !b.zeichen.includes(c);
}
export const bedText = (b: Bed) => b.text;

/** Ein Einzelschritt (eine Kopfbewegung oder ein Schreibvorgang) bzw. ein Verzweigungsschritt am Ende eines Knotens. */
export function einzel(F: Fluss, s0: FZustand): FZustand {
  if (s0.ende) return s0;
  const s = kopie(s0);
  const k = F.knoten.find((x) => x.name === s.knoten)!;
  if (s.m >= k.m.length) {
    // Knoten fertig: Pfeil wählen
    const ks = F.kanten.filter((e) => e.von === k.name);
    const e = ks.find((x) => bedPasst(x.bed, s));
    if (!e) { s.ende = 'halt'; s.info = ks.length ? tl(`Kein Pfeil passt zum Zeichen ${zeichenHtml(lesen(s.baender[(ks[0]?.bed.band ?? 1) - 1]))}: Die Maschine hält.`, `No arrow matches the symbol ${zeichenHtml(lesen(s.baender[(ks[0]?.bed.band ?? 1) - 1]))}: the machine halts.`) : tl('Hier endet das Diagramm: Die Maschine hält.', 'The diagram ends here: the machine halts.'); return s; }
    if (e.bed.art === 'var') s.sigma = lesen(s.baender[e.bed.band - 1]);
    s.knoten = e.nach; s.m = e.zuM ?? 0; s.gestartet = false; s.kante = e;
    s.info = e.bed.art === 'immer' ? tl('Weiter zur nächsten Maschine.', 'On to the next machine.') : tl(`Unter dem Kopf steht ${zeichenHtml(lesen(s.baender[e.bed.band - 1]))}, also gilt der Pfeil ${bedHtml(e.bed)}${e.bed.art === 'var' ? ` und die Maschine merkt sich σ = ${zeichenHtml(s.sigma)}` : ''}.`, `The head reads ${zeichenHtml(lesen(s.baender[e.bed.band - 1]))}, so the arrow ${bedHtml(e.bed)} applies${e.bed.art === 'var' ? ` and the machine remembers σ = ${zeichenHtml(s.sigma)}` : ''}.`);
    return s;
  }
  const m = k.m[s.m];
  const b = s.baender[m.band - 1];
  const links = () => { if (b.kopf === 0) { s.ende = 'haengt'; s.info = tl('Linksschritt am linken Bandende: Die Maschine hängt.', 'Left move at the left end of the tape: the machine hangs.'); return false; } b.kopf--; return true; };
  const rechts = () => { b.kopf++; if (b.kopf >= b.z.length) b.z.push(BLANK); };
  s.schritte++;
  if (m.art === 'L') { if (links()) { s.info = `${maschHtml(m)}: ${tl('ein Schritt nach links.', 'one step to the left.')}`; s.m++; } return s; }
  if (m.art === 'R') { rechts(); s.info = `${maschHtml(m)}: ${tl('ein Schritt nach rechts.', 'one step to the right.')}`; s.m++; return s; }
  if (m.art === 'W') {
    const c = m.x === 'σ' ? s.sigma : m.x;
    b.z[b.kopf] = c; s.info = `${maschHtml(m)}: ${tl('schreibt', 'writes')} ${zeichenHtml(c)}.`; s.m++; return s;
  }
  // Suchmaschine: erst ein Schritt, dann so lange weiter, bis das gesuchte Zeichen gefunden ist
  if (m.art === 'LS') { if (!links()) return s; } else rechts();
  const c = lesen(b);
  const gefunden = m.nicht ? c !== m.x : c === m.x;
  s.gestartet = !gefunden;
  if (gefunden) { s.m++; s.info = `${maschHtml(m)}: ${zeichenHtml(c)} ${tl('gefunden, fertig.', 'found, done.')}`; }
  else s.info = tl(`${maschHtml(m)}: ${zeichenHtml(c)} ist ${m.nicht ? 'noch' : 'nicht'} ${m.nicht ? zeichenHtml(m.x) : 'das gesuchte Zeichen'}, weiter.`, `${maschHtml(m)}: ${zeichenHtml(c)} is ${m.nicht ? 'still ' + zeichenHtml(m.x) : 'not the symbol searched for'}, continue.`);
  return s;
}

/** Eine ganze Maschine des Knotens (Makroschritt) bzw. einen Verzweigungsschritt. */
export function makro(F: Fluss, s0: FZustand, max = 5000): FZustand {
  let s = einzel(F, s0);
  let n = 0;
  while (!s.ende && s.gestartet && n++ < max) s = einzel(F, s);
  if (n >= max) s.ende = 'grenze';
  const k = F.knoten.find((x) => x.name === s0.knoten)!;
  if (s0.m < k.m.length && !s.ende) {
    const m = k.m[s0.m];
    if (m.art === 'LS' || m.art === 'RS') s.info = tl(`${maschHtml(m)}: läuft nach ${m.art === 'LS' ? 'links' : 'rechts'} bis zum ersten ${m.nicht ? `Zeichen ≠ ${zeichenHtml(m.x)}` : zeichenHtml(m.x)}.`, `${maschHtml(m)}: runs to the ${m.art === 'LS' ? 'left' : 'right'} up to the first ${m.nicht ? `symbol ≠ ${zeichenHtml(m.x)}` : zeichenHtml(m.x)}.`);
  }
  return s;
}

export function ausfuehren(F: Fluss, start: FZustand, modus: 'makro' | 'einzel', max = 4000): FZustand[] {
  const out = [start];
  let s = start;
  const schl = (x: FZustand) => `${x.knoten}|${x.m}|${x.gestartet}|${x.sigma}|${x.baender.map((b) => `${b.kopf}:${b.z.join(' ').replace(/( #)+$/, '')}`).join('/')}`;
  const gesehen = new Set([schl(s)]);
  while (!s.ende && out.length < max) {
    s = modus === 'makro' ? makro(F, s) : einzel(F, s); out.push(s);
    const k = schl(s);
    if (!s.ende && gesehen.has(k)) { s = { ...s, ende: 'schleife', info: `${s.info} ${tl('Diese Situation gab es schon einmal: Die Maschine läuft endlos und hält nie.', 'This situation has occurred before: the machine runs forever and never halts.')}` }; out[out.length - 1] = s; break; }
    gesehen.add(k);
  }
  if (!s.ende) out[out.length - 1] = { ...s, ende: 'grenze', info: `Nach ${max} Schritten abgebrochen.` };
  return out;
}

/* ---------- Darstellung ---------- */
export const zeichenHtml = (c: string) => (c.length > 1 ? symHtml(c) : esc(c));
const sub = (s: string, svg: boolean) => (svg ? `<tspan font-size="70%" dy="4">${s}</tspan><tspan dy="-4"> </tspan>` : `<sub>${s}</sub>`);
const sup = (s: string, svg: boolean) => (svg ? `<tspan font-size="65%" dy="-7">(${s})</tspan><tspan dy="7"> </tspan>` : `<sup>(${s})</sup>`);
const ueber = (s: string, svg: boolean) => (svg ? `<tspan text-decoration="overline">${s}</tspan>` : `<span style="text-decoration:overline">${s}</span>`);
function xHtml(x: string, svg: boolean) {
  const m = /^([A-Za-z])_([a-z0-9]+)$/.exec(x);
  if (m) return `${m[1]}${sub(m[2], svg)}`;
  return esc(x);
}
export function maschHtml(m: Masch, svg = false, baender = 1): string {
  const b = baender > 1 ? sup(String(m.band), svg) : '';
  if (m.art === 'L' || m.art === 'R') return `${m.art}${b}`;
  if (m.art === 'LS' || m.art === 'RS') { const x = xHtml(m.x, svg); return `${m.art[0]}${sub(m.nicht ? ueber(x, svg) : x, svg)}${b}`; }
  return `${xHtml(m.x, svg)}${b}`;
}
export function bedHtml(b: Bed, svg = false, baender = 1): string {
  const idx = baender > 1 ? sup(String(b.band), svg) : '';
  if (b.art === 'immer') return '';
  if (b.art === 'var') return b.zeichen.length ? `σ${idx} ≠ ${b.zeichen.map((x) => xHtml(x, svg)).join(',')}` : `σ${idx}`;
  if (b.art === 'nicht') return `${ueber(xHtml(b.zeichen[0], svg), svg)}${idx}`;
  return b.zeichen.map((x) => xHtml(x, svg)).join(',') + idx;
}
const breite = (m: Masch) => (m.art === 'L' || m.art === 'R' ? 14 : m.art === 'W' ? (/^[A-Za-z]_[a-z0-9]+$/.test(m.x) ? 20 : 6 + 9.5 * m.x.length) : /_[A-Za-z]_/.test(m.text) ? 34 : 26) + 4;

/** Flussdiagramm als SVG; aktiv = [Knoten, Maschinenindex], kante = gerade benutzter Pfeil. */
export function flussSvg(F: Fluss, o: { aktiv?: [string, number]; kante?: FKante; beschriftung?: string } = {}): string {
  const id = `fl${Math.random().toString(36).slice(2, 7)}`;
  const G = 18, H = 30;
  const pos = new Map<string, { x0: number; xs: number[]; ws: number[]; x1: number; y: number }>();
  for (const k of F.knoten) {
    const ws = k.m.map((m) => breite(m) + (F.baender > 1 && m.art !== 'W' ? 10 : F.baender > 1 ? 10 : 0));
    const xs: number[] = []; let x = k.x;
    ws.forEach((w) => { xs.push(x + w / 2); x += w + G; });
    pos.set(k.name, { x0: k.x - 4, xs, ws, x1: x - G + 4, y: k.y });
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const box = (x: number, y: number) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
  const teile: string[] = [], texte: string[] = [];
  const farbe = (a: boolean) => (a ? 'var(--ti-neu, #e8590c)' : 'currentColor');
  // Pfeile innerhalb eines Knotens: Maschinen stehen einfach nebeneinander (kein Pfeil nötig)
  for (const e of F.kanten) {
    const a = pos.get(e.von)!, b = pos.get(e.nach)!;
    const akt = o.kante === e;
    const f = farbe(akt), sw = akt ? 2.2 : 1.3, pf = `marker-end="url(#${id}${akt ? 'n' : 'p'})"`;
    const lab = bedHtml(e.bed, true, F.baender);
    const xa = e.vonM !== undefined ? a.xs[e.vonM] : a.xs[a.xs.length - 1] ?? a.x0;
    const xb = e.zuM !== undefined ? b.xs[e.zuM] : b.xs[0] ?? b.x0;
    let d = '', lx = 0, ly = 0, anker = 'middle';
    if (e.von === e.nach && !e.bogen) {
      // Schleife über der letzten bzw. gewählten Maschine
      const xz = e.zuM !== undefined ? b.xs[e.zuM] : xa;
      d = `M ${xa + 4} ${a.y - 11} C ${xa + 30} ${a.y - 52}, ${xz - 30} ${a.y - 52}, ${xz - 4} ${a.y - 12}`;
      lx = (xa + xz) / 2; ly = a.y - 46;
    } else if (e.bogen) {
      const yy = (e.bogen < 0 ? Math.min(a.y, b.y) : Math.max(a.y, b.y)) + e.bogen;
      const s = e.bogen < 0 ? -1 : 1;
      d = `M ${xa} ${a.y + s * 12} L ${xa} ${yy} L ${xb} ${yy} L ${xb} ${b.y + s * 13}`;
      lx = (xa + xb) / 2; ly = yy - 5;
    } else if (Math.abs(b.y - a.y) < 5) {
      const x1 = e.vonM !== undefined ? xa + a.ws[e.vonM] / 2 : a.x1, x2 = e.zuM !== undefined ? xb - b.ws[e.zuM] / 2 : b.x0;
      d = `M ${x1 + 2} ${a.y} L ${x2 - 4} ${b.y}`;
      lx = (x1 + x2) / 2; ly = a.y - 8;
    } else {
      // senkrecht bzw. schräg nach unten/oben von der Maschine aus
      const s = b.y > a.y ? 1 : -1;
      if (Math.abs(xb - xa) < 8) { d = `M ${xa} ${a.y + s * 12} L ${xb} ${b.y - s * 15}`; lx = xa + 8; ly = (a.y + b.y) / 2 + 4; anker = 'start'; }
      else {
        const x2 = xb > xa ? b.x0 : b.x1;
        d = `M ${xa} ${a.y + s * 12} L ${xa} ${b.y} L ${x2 + (xb > xa ? -4 : 4)} ${b.y}`;
        lx = xa + 8; ly = (a.y + b.y) / 2 + 4; anker = 'start';
      }
    }
    teile.push(`<path d="${d}" fill="none" stroke="${f}" stroke-width="${sw}" ${pf}/>`);
    if (lab) texte.push(`<text x="${lx}" y="${ly}" text-anchor="${anker}" font-size="14" font-style="italic" fill="${f}"${akt ? ' font-weight="700"' : ''} paint-order="stroke" stroke="var(--sl-color-bg, #fff)" stroke-width="4">${lab}</text>`);
    for (const p of d.match(/-?\d+(\.\d+)?/g)!.map(Number).reduce<number[][]>((acc, v, i) => (i % 2 ? (acc[acc.length - 1].push(v), acc) : [...acc, [v]]), [])) box(p[0], p[1]);
    box(lx - 20, ly - 14); box(lx + 30, ly + 4);
  }
  for (const k of F.knoten) {
    const p = pos.get(k.name)!;
    k.m.forEach((m, i) => {
      const akt = !!o.aktiv && o.aktiv[0] === k.name && o.aktiv[1] === i;
      if (akt) teile.push(`<rect x="${p.xs[i] - p.ws[i] / 2 - 2}" y="${p.y - 15}" width="${p.ws[i] + 4}" height="26" rx="5" fill="var(--ti-neu-bg, #ffe8cc)" stroke="var(--ti-neu, #e8590c)" stroke-width="1.5"/>`);
      texte.push(`<text x="${p.xs[i]}" y="${p.y + 5}" text-anchor="middle" font-size="16" font-style="${m.art === 'W' ? 'normal' : 'normal'}" fill="currentColor"${akt ? ' font-weight="700"' : ''}>${maschHtml(m, true, F.baender)}</text>`);
    });
    if (k.notiz) { texte.push(`<text x="${(p.x0 + p.x1) / 2}" y="${p.y + 30}" text-anchor="middle" font-size="12.5" font-style="italic" fill="var(--sl-color-gray-3, #888)">${esc(k.notiz)}</text>`); box(p.x0 - 20, p.y + 34); box(p.x1 + 20, p.y + 34); }
    if (k.name === F.start) texte.push(`<text x="${p.x0 - 6}" y="${p.y + 5}" text-anchor="end" font-size="16" fill="currentColor">&gt;</text>`);
    box(p.x0 - 18, p.y - 18); box(p.x1, p.y + 14);
  }
  const pad = 10;
  minX -= pad; minY -= pad; maxX += pad; maxY += pad;
  const mk = (n: string, f: string) => `<marker id="${id}${n}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${f}"/></marker>`;
  void H;
  return `<svg viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}" width="${(maxX - minX).toFixed(0)}" style="max-width:100%;height:auto" role="img" aria-label="${esc(o.beschriftung ?? tl('Flussdiagramm einer Turing-Maschine', 'Flowchart of a Turing machine'))}"><defs>${mk('p', 'currentColor')}${mk('n', 'var(--ti-neu, #e8590c)')}</defs>${teile.join('')}${texte.join('')}</svg>`;
}

/** Bandinhalt in Skriptschreibweise w a̲ u (ohne Zustand). */
export function bandText(b: Band): string {
  let u = b.z.slice(b.kopf + 1);
  while (u.length && u[u.length - 1] === BLANK) u = u.slice(0, -1);
  return `${b.z.slice(0, b.kopf).map(zeichenHtml).join('')}<u>${zeichenHtml(lesen(b))}</u>${u.map(zeichenHtml).join('')}`;
}
