// Kellerautomaten (PDA) für Kapitel 5: Einlesen, Rechnung suchen (Breitensuche über Konfigurationen), Zeichnen.
//
// Textformat (eine Angabe pro Zeile, # leitet Kommentare ein):
//   start: q0
//   keller: Z0            (unterstes Kellersymbol)
//   final: q2             (nur bei Akzeptanz über Endzustand)
//   akzeptanz: leer | final
//   layout: q0@80,90 q1@300,90     (optional)
//   q0 a Z0 -> q0 AZ0      bzw. (q0, a, Z0) -> (q0, AZ0)
// ε als „ε“ oder „eps“. Kellersymbole: Großbuchstabe mit Ziffern oder Strich (Z0, A') oder ein einzelnes Zeichen.

import { type Grammatik, istVariable, tokens } from './grammatik';
import { symHtml } from './kontextfrei';
import { tl } from './i18n';

export { symHtml };

export type Uebergang = { von: string; ein: string; oben: string; nach: string; push: string[]; nr: number };
export type PDA = { start: string; Z0: string; F: string[]; leer: boolean; zustaende: string[]; delta: Uebergang[]; pos: Record<string, [number, number]> };
export type Konf = { q: string; pos: number; keller: string[]; via?: Uebergang; vor?: Konf; tiefe: number };

const EPS = /^(ε|eps|e_|)$/;

export function lies(text: string): PDA {
  let start = '', Z0 = 'Z0', leer = true;
  const F: string[] = [], delta: Uebergang[] = [], zustaende: string[] = [];
  const pos: Record<string, [number, number]> = {};
  const merke = (q: string) => { if (!zustaende.includes(q)) zustaende.push(q); };
  let akzGesetzt = false;
  text.split('\n').map((z) => z.replace(/#.*$/, '').trim()).forEach((z, i) => {
    if (!z) return;
    let m = /^start\s*:\s*(\S+)$/i.exec(z);
    if (m) { start = m[1]; merke(start); return; }
    m = /^keller\s*:\s*(\S+)$/i.exec(z);
    if (m) { Z0 = m[1]; return; }
    m = /^(?:final|ende|F)\s*:\s*(.*)$/i.exec(z);
    if (m) { (m[1].match(/\([^)]*\)|[^\s,{}]+/g) ?? []).forEach((q) => F.push(q)); if (!akzGesetzt) leer = false; return; }
    m = /^akzeptanz\s*:\s*(\S+)$/i.exec(z);
    if (m) { leer = /^leer/i.test(m[1]); akzGesetzt = true; return; }
    m = /^layout\s*:\s*(.*)$/i.exec(z);
    if (m) { for (const t of m[1].split(/\s+/)) { const p = /^(\S+)@(-?\d+),(-?\d+)$/.exec(t); if (p) pos[p[1]] = [+p[2], +p[3]]; } return; }
    const pf = /^(.*?)(?:->|→|Δ)(.*)$/.exec(z);
    if (!pf) throw new Error(tl(`Zeile ${i + 1}: Erwartet wird „q0 a Z0 -> q1 AZ0“ (Zustand, Eingabe, oberstes Kellersymbol -> Zustand, neuer Kellerinhalt).`, `Line ${i + 1}: expected “q0 a Z0 -> q1 AZ0” (state, input, top stack symbol -> state, new stack content).`));
    // Tupelform „(q0, a, Z0) -> (q0, AZ0)“ oder Leerzeichenform „q0 a Z0 -> q0 AZ0“ (dort dürfen auch Klammern Zeichen sein)
    const tl = /^\(\s*([^,]+?)\s*,\s*([^,]*?)\s*,\s*([^,]+?)\s*\)$/.exec(pf[1].trim());
    const tr = /^\(\s*([^,]+?)\s*,\s*([^,]*?)\s*\)$/.exec(pf[2].trim());
    const links = tl ? [tl[1], tl[2] || 'ε', tl[3]] : pf[1].trim().split(/\s+/);
    const rechts = tr ? [tr[1], tr[2] || 'ε'] : pf[2].trim().split(/\s+/);
    if (links.length !== 3 || rechts.length < 1 || rechts.length > 2) throw new Error(tl(`Zeile ${i + 1}: „${z}“ verstehe ich nicht. Links stehen Zustand, Eingabezeichen und Kellersymbol, rechts Zustand und neuer Kellerinhalt.`, `Line ${i + 1}: cannot read “${z}”. On the left: state, input symbol and stack symbol; on the right: state and new stack content.`));
    const [von, ein, oben] = links;
    const [nach, push = 'ε'] = rechts;
    if (!EPS.test(ein) && [...ein].length !== 1) throw new Error(tl(`Zeile ${i + 1}: Das Eingabezeichen „${ein}“ muss ein einzelnes Zeichen oder ε sein.`, `Line ${i + 1}: the input symbol “${ein}” must be a single character or ε.`));
    merke(von); merke(nach);
    delta.push({ von, ein: EPS.test(ein) ? '' : ein, oben, nach, push: EPS.test(push) ? [] : tokens(push), nr: delta.length + 1 });
  });
  F.forEach(merke);
  if (!start) throw new Error(tl('Es fehlt die Zeile „start: q0“.', 'The line “start: q0” is missing.'));
  if (!delta.length) throw new Error(tl('Es gibt noch keine Übergänge.', 'There are no transitions yet.'));
  if (!leer && !F.length) throw new Error(tl('Bei Akzeptanz über Endzustand braucht es eine Zeile „final: …“.', 'Acceptance by final state needs a line “final: …”.'));
  return { start, Z0, F, leer, zustaende, delta, pos };
}

export function anwendbar(M: PDA, k: Konf, w: string[]): Uebergang[] {
  const oben = k.keller[0];
  if (oben === undefined) return [];
  return M.delta.filter((d) => d.von === k.q && d.oben === oben && (d.ein === '' || d.ein === w[k.pos]));
}

export function nachfolger(M: PDA, k: Konf, d: Uebergang): Konf {
  return { q: d.nach, pos: k.pos + (d.ein ? 1 : 0), keller: [...d.push, ...k.keller.slice(1)], via: d, vor: k, tiefe: k.tiefe + 1 };
}

export const akzeptiert = (M: PDA, k: Konf, n: number) => k.pos === n && (M.leer ? k.keller.length === 0 : M.F.includes(k.q));

export type Suche = { akzeptiert: boolean; pfad: Konf[]; ebenen: Konf[][]; besucht: number; abgebrochen: boolean };

/** Breitensuche über alle Rechnungen. Liefert eine kürzeste akzeptierende Rechnung oder die am weitesten gekommene. */
export function suche(M: PDA, wort: string, o: { maxKonf?: number; maxKeller?: number } = {}): Suche {
  const w = [...wort];
  const maxKonf = o.maxKonf ?? 40000, maxKeller = o.maxKeller ?? 2 * w.length + 12;
  const start: Konf = { q: M.start, pos: 0, keller: [M.Z0], tiefe: 0 };
  const key = (k: Konf) => `${k.q}|${k.pos}|${k.keller.join(' ')}`;
  const besucht = new Set([key(start)]);
  const ebenen: Konf[][] = [[start]];
  let beste = start, abgebrochen = false;
  const pfadVon = (k: Konf) => { const p: Konf[] = []; for (let x: Konf | undefined = k; x; x = x.vor) p.unshift(x); return p; };
  if (akzeptiert(M, start, w.length)) return { akzeptiert: true, pfad: [start], ebenen, besucht: 1, abgebrochen };
  while (ebenen[ebenen.length - 1].length) {
    const naechste: Konf[] = [];
    for (const k of ebenen[ebenen.length - 1]) for (const d of anwendbar(M, k, w)) {
      const n = nachfolger(M, k, d);
      if (n.keller.length > maxKeller) { abgebrochen = true; continue; }
      const s = key(n);
      if (besucht.has(s)) continue;
      besucht.add(s);
      if (akzeptiert(M, n, w.length)) { ebenen.push([...naechste, n]); return { akzeptiert: true, pfad: pfadVon(n), ebenen, besucht: besucht.size, abgebrochen }; }
      if (n.pos > beste.pos || (n.pos === beste.pos && n.tiefe > beste.tiefe)) beste = n;
      naechste.push(n);
      if (besucht.size > maxKonf) { abgebrochen = true; ebenen.push(naechste); return { akzeptiert: false, pfad: pfadVon(beste), ebenen, besucht: besucht.size, abgebrochen }; }
    }
    ebenen.push(naechste);
  }
  return { akzeptiert: false, pfad: pfadVon(beste), ebenen: ebenen.filter((e) => e.length), besucht: besucht.size, abgebrochen };
}

/** PDA aus einer kontextfreien Grammatik in Greibach-Normalform (Konstruktion aus dem Beweis von „PDA = ℒ₂“). */
export function ausGrammatik(g: Grammatik): { text: string; gnf: boolean } {
  const falsch = g.R.find((r) => !((r.r.length >= 1 && !istVariable(r.r[0]) && r.r.slice(1).every(istVariable)) || (r.r.length === 0 && r.l[0] === g.S)));
  if (falsch) throw new Error(tl(`Die Regel ${falsch.l.join('')} → ${falsch.r.join('') || 'ε'} ist nicht in Greibach-Normalform (A → aα mit einem Terminal a und nur Variablen in α).`, `The rule ${falsch.l.join('')} → ${falsch.r.join('') || 'ε'} is not in Greibach normal form (A → aα with a terminal a and only variables in α).`));
  const zeilen = ['start: q0', `keller: ${g.S}`, 'akzeptanz: leer'];
  for (const r of g.R) zeilen.push(`q0 ${r.r.length ? r.r[0] : 'ε'} ${r.l[0]} -> q0 ${r.r.length > 1 ? r.r.slice(1).join('') : 'ε'}`);
  return { text: zeilen.join('\n'), gnf: true };
}

// ------------------------------------------------------------------ Darstellung

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const wortHtml = (w: string[], svg = false) => (w.length ? w.map((s) => symHtml(s, svg)).join('') : 'ε');
export const uebergangText = (d: Uebergang) => `(${d.von}, ${d.ein || 'ε'}, ${d.oben}) Δ (${d.nach}, ${d.push.join('') || 'ε'})`;
export const uebergangHtml = (d: Uebergang) => `(${symHtml(d.von)}, ${d.ein || 'ε'}, ${symHtml(d.oben)}) Δ (${symHtml(d.nach)}, ${wortHtml(d.push)})`;

/** Zustandsdiagramm des PDA. aktiv: hervorgehobener Zustand, kante: hervorgehobener Übergang. */
export function pdaSvg(M: PDA, o: { aktiv?: string; kante?: Uebergang; beschriftung?: string } = {}): string {
  const pos: Record<string, [number, number]> = {};
  M.zustaende.forEach((q, i) => { pos[q] = M.pos[q] ?? [70 + i * 210, 150]; });
  const R = Math.max(22, ...M.zustaende.map((q) => (/^[A-Za-z]\d*$/.test(q) ? 0 : q.length * 4.4 + 8)));
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const box = (x: number, y: number) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
  const teile: string[] = [], labels: string[] = [];
  const zeile = (d: Uebergang) => `${d.ein ? esc(d.ein) : 'ε'}, ${wortHtml([d.oben], true)} / ${wortHtml(d.push, true)}`;
  const breite = (d: Uebergang) => 7.2 * (`${d.ein || 'ε'}, ${d.oben} / ${d.push.join('') || 'ε'}`.length) + 4;
  const gruppen = new Map<string, Uebergang[]>();
  for (const d of M.delta) { const k = `${d.von}\u0001${d.nach}`; gruppen.set(k, [...(gruppen.get(k) ?? []), d]); }
  const id = `pk${Math.random().toString(36).slice(2, 7)}`;
  const textBlock = (ds: Uebergang[], x: number, yUnten: number, oben: boolean) => {
    const h = 17;
    ds.forEach((d, i) => {
      const y = oben ? yUnten - (ds.length - 1 - i) * h : yUnten + i * h;
      const akt = o.kante && o.kante === d;
      labels.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="13.5" font-style="italic" fill="${akt ? 'var(--ti-neu, #e8590c)' : 'currentColor'}"${akt ? ' font-weight="700"' : ''} paint-order="stroke" stroke="var(--sl-color-bg, #fff)" stroke-width="4">${zeile(d)}</text>`);
      const b = breite(d) / 2; box(x - b, y - 12); box(x + b, y + 4);
    });
  };
  for (const [k, ds] of gruppen) {
    const [a, b] = k.split('\u0001');
    const [x1, y1] = pos[a], [x2, y2] = pos[b];
    const akt = o.kante && ds.includes(o.kante);
    const farbe = akt ? 'var(--ti-neu, #e8590c)' : 'currentColor';
    const pfeil = `marker-end="url(#${id}${akt ? 'n' : 'p'})"`;
    if (a === b) {
      const d = `M ${x1 - 10} ${y1 - R + 2} C ${x1 - 38} ${y1 - R - 52}, ${x1 + 38} ${y1 - R - 52}, ${x1 + 10} ${y1 - R + 2}`;
      teile.push(`<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${akt ? 2.2 : 1.4}" ${pfeil}/>`);
      box(x1 - 40, y1 - R - 48);
      textBlock(ds, x1, y1 - R - 50, true);
      continue;
    }
    const gegen = gruppen.has(`${b}\u0001${a}`);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
    const vorwaerts = dx > 0 || (dx === 0 && dy > 0);
    const bend = gegen ? 0.28 : M.zustaende.some((q) => q !== a && q !== b && Math.abs((pos[q][0] - x1) * nx + (pos[q][1] - y1) * ny) < R + 6 && (pos[q][0] - x1) * dx + (pos[q][1] - y1) * dy > 0 && (pos[q][0] - x1) * dx + (pos[q][1] - y1) * dy < len * len) ? 0.35 : 0;
    // Bogen: s = -1 biegt Vorwärtskanten nach oben, Rückwärtskanten nach unten
    const s = -1;
    const mx = (x1 + x2) / 2 + s * nx * bend * len, my = (y1 + y2) / 2 + s * ny * bend * len;
    const qx = 2 * mx - (x1 + x2) / 2, qy = 2 * my - (y1 + y2) / 2;
    const u1x = qx - x1, u1y = qy - y1, l1 = Math.hypot(u1x, u1y) || 1, u2x = x2 - qx, u2y = y2 - qy, l2 = Math.hypot(u2x, u2y) || 1;
    const sx = x1 + (u1x / l1) * R, sy = y1 + (u1y / l1) * R, ex = x2 - (u2x / l2) * (R + 2), ey = y2 - (u2y / l2) * (R + 2);
    teile.push(`<path d="M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="${farbe}" stroke-width="${akt ? 2.2 : 1.4}" ${pfeil}/>`);
    box(mx, my);
    const oben = my <= (y1 + y2) / 2 + 0.1 && !(bend && !vorwaerts);
    textBlock(ds, mx, oben ? my - 8 : my + 18, oben);
  }
  const knoten = M.zustaende.map((q) => {
    const [x, y] = pos[q]; box(x - R - 30, y - R); box(x + R, y + R);
    const akt = o.aktiv === q, fin = M.F.includes(q);
    const start = q === M.start ? `<path d="M ${x - R - 30} ${y} L ${x - R - 3} ${y}" stroke="currentColor" stroke-width="1.4" marker-end="url(#${id}p)"/>` : '';
    return `${start}<circle cx="${x}" cy="${y}" r="${R}" fill="${akt ? 'var(--ti-neu-bg, #ffe8cc)' : 'var(--sl-color-bg, #fff)'}" stroke="${akt ? 'var(--ti-neu, #e8590c)' : 'currentColor'}" stroke-width="${akt ? 2.4 : 1.4}"/>${fin ? `<circle cx="${x}" cy="${y}" r="${R - 4}" fill="none" stroke="currentColor" stroke-width="1.2"/>` : ''}<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="15" font-style="italic" fill="currentColor">${symHtml(q, true)}</text>`;
  });
  const pad = 12;
  minX -= pad; minY -= pad; maxX += pad; maxY += pad;
  const mk = (n: string, f: string) => `<marker id="${id}${n}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${f}"/></marker>`;
  return `<svg viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}" width="${(maxX - minX).toFixed(0)}" style="max-width:100%;height:auto" role="img" aria-label="${esc(o.beschriftung ?? tl('Zustandsdiagramm eines Kellerautomaten', 'State diagram of a pushdown automaton'))}"><defs>${mk('p', 'currentColor')}${mk('n', 'var(--ti-neu, #e8590c)')}</defs>${teile.join('')}${knoten.join('')}${labels.join('')}</svg>`;
}
