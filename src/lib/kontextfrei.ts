// Algorithmen für kontextfreie Grammatiken (Kapitel 5), jeweils mit Zwischenschritten für die Animationen.
// Grammatiken werden mit parse() aus grammatik.ts eingelesen: Großbuchstabe (+ Ziffern/Strich) = Variable.

import { type Grammatik, type Regel, type Sym, istVariable, parse } from './grammatik';
import { tl } from './i18n';

export { parse };
export type { Grammatik, Regel, Sym };

const schluessel = (r: Regel) => `${r.l.join(' ')}→${r.r.join(' ')}`;
export const sym = (w: Sym[]) => (w.length ? (w.some((s) => s.length > 1) ? w.join(' ') : w.join('')) : 'ε');
export const regelStr = (r: Regel) => `${r.l.join('')} → ${sym(r.r)}`;

const escH = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Ein Symbol als HTML bzw. SVG-Text: X1 → X₁, V_a → V mit Index a, A' → unterstrichenes A. */
export function symHtml(s: string, svg = false): string {
  if (s === '') return 'ε';
  const m = /^([A-Za-z])(\d+)$/.exec(s) ?? /^([A-Za-z])_([a-z0-9]+)$/.exec(s);
  if (m) return svg ? `${m[1]}<tspan font-size="72%" dy="3">${escH(m[2])}</tspan><tspan dy="-3">\u200a</tspan>` : `${m[1]}<sub>${escH(m[2])}</sub>`;
  if (/^[A-Z]'$/.test(s)) return svg ? `<tspan text-decoration="underline">${s[0]}</tspan>` : `<u>${s[0]}</u>`;
  return escH(s);
}
/** Satzform als HTML (ε für das leere Wort). */
export const formHtml = (w: Sym[], svg = false) => (w.length ? w.map((x) => symHtml(x, svg)).join('') : 'ε');
/** Regel als HTML. */
export const regelHtml = (r: Regel) => `${formHtml(r.l)} → ${formHtml(r.r)}`;
/** Grammatik als HTML, eine Zeile je linker Seite. hl: Regeln (als regelStr), die hervorgehoben werden. */
export function grammatikHtml(g: Grammatik, hl: Set<string> = new Set()): string {
  const links = [g.S, ...g.V.filter((v) => v !== g.S)];
  return links.filter((v) => g.R.some((r) => r.l[0] === v)).map((v) => `${symHtml(v)} → ${g.R.filter((r) => r.l[0] === v).map((r) => { const t = formHtml(r.r); return hl.has(regelStr(r)) ? `<mark>${t}</mark>` : t; }).join(' | ')}`).join('<br>');
}

export function istKontextfrei(g: Grammatik): string | null {
  const b = g.R.find((r) => r.l.length !== 1 || !istVariable(r.l[0]));
  return b ? tl(`Die Regel ${regelStr(b)} ist nicht kontextfrei: Links muss genau eine Variable stehen.`, `The rule ${regelStr(b)} is not context-free: the left-hand side must be exactly one variable.`) : null;
}

/** Regeln gruppiert nach linker Seite als Text, z. B. „S → aSb | ε“. Reihenfolge: Startsymbol zuerst. */
export function alsText(g: Grammatik, sep = '\n'): string {
  const links = [g.S, ...g.V.filter((v) => v !== g.S)];
  const zeilen: string[] = [];
  for (const v of links) {
    const rs = g.R.filter((r) => r.l[0] === v);
    if (rs.length) zeilen.push(`${v} → ${rs.map((r) => sym(r.r)).join(' | ')}`);
  }
  return zeilen.join(sep);
}

function neu(g: Grammatik, R: Regel[], S = g.S): Grammatik {
  const seen = new Set<string>();
  const R2 = R.filter((r) => { const k = schluessel(r); if (seen.has(k)) return false; seen.add(k); return true; });
  const V = new Set<Sym>([S]), T = new Set<Sym>();
  for (const { l, r } of R2) for (const s of [...l, ...r]) (istVariable(s) ? V : T).add(s);
  // Reihenfolge der alten Grammatik beibehalten
  const ordV = [...g.V.filter((v) => V.has(v)), ...[...V].filter((v) => !g.V.includes(v))];
  if (ordV[0] !== S) { ordV.splice(ordV.indexOf(S), 1); ordV.unshift(S); }
  return { V: ordV, T: [...T], R: R2, S };
}

function frischerName(g: Grammatik, basis: string, vergeben: Set<string>): string {
  for (let i = basis.length > 1 ? 0 : 1; ; i++) {
    const n = i === 0 ? basis : `${basis}${i}`;
    if (!g.V.includes(n) && !vergeben.has(n)) { vergeben.add(n); return n; }
  }
}

// ------------------------------------------------------------------ Fixpunkt-Iterationen

export type Runde = { menge: Sym[]; neu: Sym[]; gruende: Record<Sym, string> };

/** Co-erreichbare (erzeugende) Variablen: Alt/Neu-Iteration wie im Skript. */
export function erzeugend(g: Grammatik): Runde[] {
  const runden: Runde[] = [];
  let alt = new Set<Sym>();
  for (;;) {
    const neuM = new Set(alt), gruende: Record<Sym, string> = {};
    for (const r of g.R) {
      const A = r.l[0];
      if (neuM.has(A)) continue;
      if (r.r.every((s) => !istVariable(s) || alt.has(s))) { neuM.add(A); gruende[A] = regelStr(r); }
    }
    const dazu = [...neuM].filter((v) => !alt.has(v));
    if (!dazu.length) break;
    runden.push({ menge: g.V.filter((v) => neuM.has(v)), neu: dazu, gruende });
    alt = neuM;
  }
  return runden;
}

/** Erreichbare Symbole ab S. */
export function erreichbar(g: Grammatik): Runde[] {
  const runden: Runde[] = [{ menge: [g.S], neu: [g.S], gruende: { [g.S]: tl('Startsymbol', 'start symbol') } }];
  let alt = new Set<Sym>([g.S]);
  for (;;) {
    const neuM = new Set(alt), gruende: Record<Sym, string> = {};
    for (const r of g.R) if (alt.has(r.l[0])) for (const s of r.r) if (!neuM.has(s)) { neuM.add(s); gruende[s] = regelStr(r); }
    const dazu = [...neuM].filter((v) => !alt.has(v));
    if (!dazu.length) break;
    runden.push({ menge: [...g.V, ...g.T].filter((v) => neuM.has(v)), neu: dazu, gruende });
    alt = neuM;
  }
  return runden;
}

/** Nullbare Variablen (A ⇒* ε). */
export function nullbar(g: Grammatik): Runde[] {
  const runden: Runde[] = [];
  let alt = new Set<Sym>();
  for (;;) {
    const neuM = new Set(alt), gruende: Record<Sym, string> = {};
    for (const r of g.R) {
      const A = r.l[0];
      if (neuM.has(A)) continue;
      if (r.r.every((s) => alt.has(s))) { neuM.add(A); gruende[A] = regelStr(r); }
    }
    const dazu = [...neuM].filter((v) => !alt.has(v));
    if (!dazu.length) break;
    runden.push({ menge: g.V.filter((v) => neuM.has(v)), neu: dazu, gruende });
    alt = neuM;
  }
  return runden;
}
const letzte = (r: Runde[]) => new Set(r.length ? r[r.length - 1].menge : []);

// ------------------------------------------------------------------ Umformungen

export type Umformung = { titel: string; text: string; g: Grammatik; neu?: string[]; weg?: string[]; runden?: { name: string; r: Runde[] } };

export function ohneNutzlose(g: Grammatik): Umformung[] {
  const s: Umformung[] = [];
  const er = erzeugend(g), E = letzte(er);
  if (!E.has(g.S)) {
    s.push({ titel: tl('Co-erreichbare Variablen', 'Co-reachable variables'), text: tl(`Das Startsymbol ${g.S} ist nicht co-erreichbar. Damit ist L(G) = ∅, und es gibt keine äquivalente Grammatik ohne nutzlose Symbole.`, `The start symbol ${g.S} is not co-reachable. Hence L(G) = ∅, and there is no equivalent grammar without useless symbols.`), g, runden: { name: 'co-erreichbar', r: er } });
    return s;
  }
  const R1 = g.R.filter((r) => E.has(r.l[0]) && r.r.every((x) => !istVariable(x) || E.has(x)));
  const weg1 = g.R.filter((r) => !R1.includes(r)).map(regelStr);
  const g1 = neu(g, R1);
  s.push({ titel: tl('Schritt 1: co-erreichbare Variablen', 'Step 1: co-reachable variables'), text: tl(`Co-erreichbar sind ${[...E].join(', ')}. ${weg1.length ? `Regeln mit anderen Variablen fallen weg: ${weg1.join(', ')}.` : 'Es fällt keine Regel weg.'}`, `Co-reachable: ${[...E].join(', ')}. ${weg1.length ? `Rules with other variables are removed: ${weg1.join(', ')}.` : 'No rule is removed.'}`), g: g1, weg: weg1, runden: { name: 'co-erreichbar', r: er } });
  const rr = erreichbar(g1), Rb = letzte(rr);
  const R2 = g1.R.filter((r) => Rb.has(r.l[0]));
  const weg2 = g1.R.filter((r) => !R2.includes(r)).map(regelStr);
  s.push({ titel: tl('Schritt 2: erreichbare Symbole', 'Step 2: reachable symbols'), text: tl(`Von ${g.S} aus erreichbar sind ${[...Rb].join(', ')}. ${weg2.length ? `Regeln nicht erreichbarer Variablen fallen weg: ${weg2.join(', ')}.` : 'Es fällt keine weitere Regel weg.'}`, `Reachable from ${g.S}: ${[...Rb].join(', ')}. ${weg2.length ? `Rules of unreachable variables are removed: ${weg2.join(', ')}.` : 'No further rule is removed.'}`), g: neu(g1, R2), weg: weg2, runden: { name: 'erreichbar', r: rr } });
  return s;
}

/** ε-Regeln entfernen (Satz „cfg ohne nullbare Variablen“). */
export function ohneEpsilon(g: Grammatik): Umformung[] {
  const s: Umformung[] = [];
  const nr = nullbar(g), N = letzte(nr);
  let G = g;
  const vergeben = new Set<string>();
  if (N.has(g.S) && g.R.some((r) => r.r.includes(g.S))) {
    const S0 = frischerName(g, `${g.S}0`, vergeben);
    G = { ...g, V: [S0, ...g.V], S: S0, R: [{ l: [S0], r: [g.S] }, ...g.R] };
    s.push({ titel: tl('Neues Startsymbol', 'New start symbol'), text: tl(`${g.S} ist nullbar und kommt auf rechten Seiten vor. Deshalb wird ein neues Startsymbol ${S0} mit der Regel ${S0} → ${g.S} eingeführt.`, `${g.S} is nullable and occurs on right-hand sides. Therefore a new start symbol ${S0} with the rule ${S0} → ${g.S} is introduced.`), g: G, neu: [`${S0} → ${g.S}`] });
  }
  const R: Regel[] = [], neuR: string[] = [];
  const alt = new Set(G.R.map(schluessel));
  for (const r of G.R) {
    const pos = r.r.map((x, i) => (N.has(x) ? i : -1)).filter((i) => i >= 0);
    for (let mask = 0; mask < 1 << pos.length; mask++) {
      const weg = new Set(pos.filter((_, j) => mask & (1 << j)));
      const rechts = r.r.filter((_, i) => !weg.has(i));
      const regel = { l: r.l, r: rechts };
      if (!rechts.length && r.l[0] !== G.S) continue;
      R.push(regel);
      if (!alt.has(schluessel(regel))) neuR.push(regelStr(regel));
    }
  }
  const epsS = N.has(g.S);
  const R2 = R.filter((r) => r.r.length > 0 || (r.l[0] === G.S && epsS));
  const weg = G.R.filter((r) => r.r.length === 0 && !(r.l[0] === G.S && epsS)).map(regelStr);
  s.push({ titel: tl('ε-Regeln entfernen', 'Removing ε-rules'), text: tl(`Nullbar sind ${N.size ? [...N].join(', ') : 'keine Variablen'}. In jeder Regel werden nullbare Variablen in allen Kombinationen weggelassen. Danach werden die ε-Regeln gestrichen${epsS ? ` (außer ${G.S} → ε, denn ε ∈ L(G))` : ''}.`, `Nullable: ${N.size ? [...N].join(', ') : 'no variables'}. In every rule, nullable variables are omitted in all combinations. Then the ε-rules are deleted${epsS ? ` (except ${G.S} → ε, since ε ∈ L(G))` : ''}.`), g: neu(G, R2, G.S), neu: [...new Set(neuR)], weg, runden: { name: 'nullbar', r: nr } });
  return s;
}

/** Kettenproduktionen A → B entfernen. */
export function ohneKetten(g: Grammatik): Umformung[] {
  const ketten = (A: Sym) => {
    const erreicht = new Set<Sym>([A]), q = [A];
    while (q.length) { const X = q.shift()!; for (const r of g.R) if (r.l[0] === X && r.r.length === 1 && istVariable(r.r[0]) && !erreicht.has(r.r[0])) { erreicht.add(r.r[0]); q.push(r.r[0]); } }
    erreicht.delete(A); return [...erreicht];
  };
  const istKette = (r: Regel) => r.r.length === 1 && istVariable(r.r[0]);
  const R: Regel[] = g.R.filter((r) => !istKette(r)), neuR: string[] = [], erkl: string[] = [];
  const alt = new Set(R.map(schluessel));
  for (const A of g.V) {
    const Bs = ketten(A);
    if (Bs.length) erkl.push(`${A} ⇒* ${Bs.join(', ')}`);
    for (const B of Bs) for (const r of g.R) if (r.l[0] === B && !istKette(r)) {
      const regel = { l: [A], r: r.r };
      if (!alt.has(schluessel(regel))) { alt.add(schluessel(regel)); R.push(regel); neuR.push(regelStr(regel)); }
    }
  }
  const weg = g.R.filter(istKette).map(regelStr);
  return [{ titel: tl('Kettenproduktionen entfernen', 'Removing unit productions'), text: weg.length ? tl(`Über Ketten erreichbar: ${erkl.join('; ')}. Jede Variable übernimmt die Nicht-Ketten-Regeln der Variablen, die sie über Ketten erreicht. Danach werden alle Kettenproduktionen gestrichen.`, `Reachable via unit chains: ${erkl.join('; ')}. Every variable takes over the non-unit rules of the variables it reaches via unit chains. Then all unit productions are deleted.`) : tl('Die Grammatik enthält keine Kettenproduktionen.', 'The grammar contains no unit productions.'), g: neu(g, R), neu: neuR, weg }];
}

/** Terminale in langen rechten Seiten durch neue Variablen ersetzen (Satz „Umformung“). */
export function terminaleErsetzen(g: Grammatik, vergeben = new Set<string>()): Umformung[] {
  const tv = new Map<Sym, Sym>();
  const R: Regel[] = [], neuR: string[] = [];
  for (const r of g.R) {
    if (r.r.length <= 1) { R.push(r); continue; }
    R.push({ l: r.l, r: r.r.map((x) => {
      if (istVariable(x)) return x;
      if (!tv.has(x)) {
        const name = `V_${x}`;
        if (/^[a-z]$/.test(x) && !g.V.includes(name) && !vergeben.has(name)) { vergeben.add(name); tv.set(x, name); }
        else tv.set(x, frischerName(g, 'T', vergeben));
      }
      return tv.get(x)!;
    }) });
  }
  for (const [t, v] of tv) { const regel = { l: [v], r: [t] }; R.push(regel); neuR.push(regelStr(regel)); }
  return [{ titel: tl('Terminale ersetzen', 'Replacing terminals'), text: tv.size ? tl(`In rechten Seiten der Länge ≥ 2 wird jedes Terminal t durch eine neue Variable ersetzt, die nur t erzeugt: ${[...tv].map(([t, v]) => `${v} → ${t}`).join(', ')}.`, `In right-hand sides of length ≥ 2, every terminal t is replaced by a new variable that only generates t: ${[...tv].map(([t, v]) => `${v} → ${t}`).join(', ')}.`) : tl('In keiner rechten Seite der Länge ≥ 2 steht ein Terminal.', 'No right-hand side of length ≥ 2 contains a terminal.'), g: neu(g, R), neu: neuR }];
}

/** Rechte Seiten der Länge > 2 aufteilen. */
export function kuerzen(g: Grammatik, vergeben = new Set<string>()): Umformung[] {
  const R: Regel[] = [], neuR: string[] = [];
  for (const r of g.R) {
    if (r.r.length <= 2) { R.push(r); continue; }
    let links = r.l[0];
    const rest = [...r.r];
    while (rest.length > 2) {
      const C = frischerName(g, 'X', vergeben);
      const regel = { l: [links], r: [rest.shift()!, C] };
      R.push(regel); neuR.push(regelStr(regel)); links = C;
    }
    const regel = { l: [links], r: rest };
    R.push(regel); neuR.push(regelStr(regel));
  }
  return [{ titel: tl('Lange rechte Seiten aufteilen', 'Splitting long right-hand sides'), text: neuR.length ? tl('Eine Regel A → A₁A₂…Aₙ mit n ≥ 3 wird ersetzt durch A → A₁X₁, X₁ → A₂X₂, …, Xₙ₋₂ → Aₙ₋₁Aₙ mit neuen Variablen Xᵢ.', 'A rule A → A₁A₂…Aₙ with n ≥ 3 is replaced by A → A₁X₁, X₁ → A₂X₂, …, Xₙ₋₂ → Aₙ₋₁Aₙ with new variables Xᵢ.') : tl('Keine rechte Seite ist länger als 2.', 'No right-hand side is longer than 2.'), g: neu(g, R), neu: neuR }];
}

/** Komplette Umformung in Chomsky-Normalform, Reihenfolge wie im Beweis von Satz „CFG = CNF“. */
export function zuCNF(g: Grammatik): Umformung[] {
  const schritte: Umformung[] = [];
  const vergeben = new Set<string>(g.V);
  let G = g;
  const add = (u: Umformung[]) => { for (const x of u) schritte.push(x); if (u.length) G = u[u.length - 1].g; };
  const nu = ohneNutzlose(G);
  if (!letzte(erzeugend(G)).has(G.S)) return nu;
  add(nu.map((x) => ({ ...x, titel: tl(`Nutzlose Symbole: ${x.titel.replace(/^Schritt \d: /, '')}`, `Useless symbols: ${x.titel.replace(/^Step \d: /, '')}`) })));
  add(ohneEpsilon(G));
  add(terminaleErsetzen(G, vergeben));
  add(ohneKetten(G));
  add(ohneNutzlose(G).map((x) => ({ ...x, titel: tl(`Noch einmal nutzlose Symbole: ${x.titel.replace(/^Schritt \d: /, '')}`, `Useless symbols again: ${x.titel.replace(/^Step \d: /, '')}`) })));
  add(kuerzen(G, vergeben));
  return schritte;
}

export function istCNF(g: Grammatik): string | null {
  const sRechts = g.R.some((r) => r.r.includes(g.S));
  for (const r of g.R) {
    if (r.l.length !== 1 || !istVariable(r.l[0])) return tl(`${regelStr(r)}: links steht nicht genau eine Variable.`, `${regelStr(r)}: the left-hand side is not exactly one variable.`);
    if (r.r.length === 0) { if (r.l[0] !== g.S) return tl(`${regelStr(r)}: ε-Regeln sind nur für das Startsymbol erlaubt.`, `${regelStr(r)}: ε-rules are only allowed for the start symbol.`); if (sRechts) return tl(`${g.S} → ε ist nur erlaubt, wenn ${g.S} auf keiner rechten Seite vorkommt.`, `${g.S} → ε is only allowed if ${g.S} does not occur on any right-hand side.`); continue; }
    if (r.r.length === 1 && !istVariable(r.r[0])) continue;
    if (r.r.length === 2 && r.r.every(istVariable)) continue;
    return tl(`${regelStr(r)} hat nicht die Form A → BC oder A → a.`, `${regelStr(r)} does not have the form A → BC or A → a.`);
  }
  return null;
}

// ------------------------------------------------------------------ CYK

export type Eintrag = { A: Sym; regel: Regel; k: number };
export type CykSchritt = { i: number; j: number; paare: { k: number; links: [number, number]; rechts: [number, number]; neu: Eintrag[] }[] };
export type Cyk = { n: number; w: Sym[]; N: Eintrag[][][]; schritte: CykSchritt[]; enthalten: boolean };

/** CYK mit Rückverweisen. N[i][j] (1-basiert) enthält die Einträge für a_i … a_{i+j-1}. */
export function cyk(g: Grammatik, w: Sym[]): Cyk {
  const n = w.length;
  const N: Eintrag[][][] = Array.from({ length: n + 2 }, () => Array.from({ length: n + 2 }, () => [] as Eintrag[]));
  const schritte: CykSchritt[] = [];
  for (let i = 1; i <= n; i++) {
    const neuE = g.R.filter((r) => r.r.length === 1 && r.r[0] === w[i - 1]).map((r) => ({ A: r.l[0], regel: r, k: 1 }));
    N[i][1] = neuE;
    schritte.push({ i, j: 1, paare: [{ k: 0, links: [i, 1], rechts: [i, 1], neu: neuE }] });
  }
  for (let j = 2; j <= n; j++) for (let i = 1; i <= n + 1 - j; i++) {
    const s: CykSchritt = { i, j, paare: [] };
    const liste: Eintrag[] = [];
    for (let k = 1; k < j; k++) {
      const L = N[i][k], Rz = N[i + k][j - k];
      const neuE: Eintrag[] = [];
      for (const r of g.R) if (r.r.length === 2 && L.some((e) => e.A === r.r[0]) && Rz.some((e) => e.A === r.r[1])) {
        const e = { A: r.l[0], regel: r, k };
        neuE.push(e); liste.push(e);
      }
      s.paare.push({ k, links: [i, k], rechts: [i + k, j - k], neu: neuE });
    }
    N[i][j] = liste;
    schritte.push(s);
  }
  const enthalten = n === 0 ? g.R.some((r) => r.l[0] === g.S && r.r.length === 0) : N[1][n].some((e) => e.A === g.S);
  return { n, w, N, schritte, enthalten };
}
export const cykZelle = (c: Cyk, i: number, j: number) => c.N[i]?.[j] ?? [];

export type Baum = { l: string; c?: Baum[]; id?: string };

/** Ableitungsbaum aus den CYK-Rückverweisen (erster passender Eintrag). */
export function cykBaum(c: Cyk, A: Sym, i: number, j: number, pfad: string[] = []): Baum {
  const e = cykZelle(c, i, j).find((x) => x.A === A)!;
  pfad.push(`${i},${j},${A}`);
  if (j === 1) return { l: A, c: [{ l: c.w[i - 1] }], id: `${i},${j}` };
  return { l: A, id: `${i},${j}`, c: [cykBaum(c, e.regel.r[0], i, e.k, pfad), cykBaum(c, e.regel.r[1], i + e.k, j - e.k, pfad)] };
}

// ------------------------------------------------------------------ Ableitungen und Bäume

/** Alle Linksableitungsbäume für w (begrenzt), für Mehrdeutigkeitsprüfung. Erwartet eine Grammatik ohne ε-Zyklen-Probleme. */
export function linksableitungen(g: Grammatik, w: Sym[], max = 3, limit = 60000): Baum[] {
  const ergebnisse: Baum[] = [];
  let schritte = 0;
  const term = new Set(w);
  const kopie = (b: Baum): Baum => ({ l: b.l, c: b.c?.map(kopie) });
  // Tiefensuche über Linksableitungen; Baumknoten werden mitgeführt
  function dfs(form: { s: Sym; knoten: Baum }[], wurzel: Baum, tiefe: number) {
    if (ergebnisse.length >= max || ++schritte > limit) return;
    // Präfix der Terminale prüfen
    let p = 0;
    while (p < form.length && !istVariable(form[p].s)) { if (form[p].s !== w[p]) return; p++; }
    const terminale = form.filter((f) => !istVariable(f.s)).length;
    if (terminale > w.length) return;
    if (form.length > w.length + 6 || tiefe > 4 * w.length + 8) return;
    if (p === form.length) { if (form.length === w.length) ergebnisse.push(kopie(wurzel)); return; }
    if (form.some((f) => !istVariable(f.s) && !term.has(f.s))) return;
    const X = form[p];
    for (const r of g.R) if (r.l[0] === X.s) {
      const kinder: Baum[] = r.r.length ? r.r.map((s) => ({ l: s, c: istVariable(s) ? [] : undefined })) : [{ l: 'ε' }];
      X.knoten.c = kinder;
      const neuF = [...form.slice(0, p), ...r.r.map((s, i) => ({ s, knoten: kinder[i] })), ...form.slice(p + 1)];
      dfs(neuF, wurzel, tiefe + 1);
      X.knoten.c = [];
      if (ergebnisse.length >= max) return;
    }
  }
  const wurzel: Baum = { l: g.S, c: [] };
  dfs([{ s: g.S, knoten: wurzel }], wurzel, 0);
  return ergebnisse;
}

/** Front eines Baumes. */
export const front = (b: Baum): string => (b.c && b.c.length ? b.c.map(front).join('') : b.l === 'ε' ? '' : b.l);

/** SVG eines Ableitungsbaums (Variablen als Ovale, Terminale fett). markiert: Knoten-ids hervorheben. */
export function baumSvg(b: Baum, o: { spalte?: number; ebene?: number; offen?: Set<Baum>; markiert?: Set<Baum>; beschriftung?: string } = {}): string {
  const spalte = o.spalte ?? 46, ebene = o.ebene ?? 54;
  type P = { b: Baum; x: number; y: number; k: P[] };
  let blatt = 0, tiefe = 0;
  const lay = (k: Baum, d: number): P => {
    tiefe = Math.max(tiefe, d);
    if (!k.c || k.c.length === 0) return { b: k, x: blatt++ * spalte, y: d, k: [] };
    const kinder = k.c.map((c) => lay(c, d + 1));
    return { b: k, x: (kinder[0].x + kinder[kinder.length - 1].x) / 2, y: d, k: kinder };
  };
  const w = lay(b, 0);
  const alle: P[] = [];
  (function s(p: P) { alle.push(p); p.k.forEach(s); })(w);
  const rand = 30, breite = Math.max(1, blatt - 1) * spalte + 2 * rand, hoehe = tiefe * ebene + 44;
  const X = (p: P) => p.x + rand, Y = (p: P) => p.y * ebene + 22;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const linien = alle.flatMap((p) => p.k.map((c) => `<line x1="${X(p)}" y1="${Y(p) + 11}" x2="${X(c)}" y2="${Y(c) - 12}" stroke="currentColor" stroke-width="1.2" opacity=".65"/>`));
  const knoten = alle.map((p) => {
    const istVar = istVariable(p.b.l);
    const mark = o.markiert?.has(p.b), offen = o.offen?.has(p.b);
    if (istVar) {
      const bw = Math.max(26, p.b.l.replace('_', '').length * 9 + 14);
      return `<g><rect x="${X(p) - bw / 2}" y="${Y(p) - 12}" width="${bw}" height="23" rx="11.5" fill="${mark ? 'var(--ti-neu-bg, #ffe8cc)' : 'var(--sl-color-bg, #fff)'}" stroke="${offen ? 'var(--ti-neu, #e8590c)' : 'var(--sl-color-accent, #3b5bdb)'}" stroke-width="${offen ? 2.2 : 1.3}"${offen ? ' stroke-dasharray="4 3"' : ''}/><text x="${X(p)}" y="${Y(p) + 4.5}" text-anchor="middle" font-size="14" font-style="italic" fill="currentColor">${symHtml(p.b.l, true)}</text></g>`;
    }
    return `<text x="${X(p)}" y="${Y(p) + 5}" text-anchor="middle" font-size="15" font-weight="700" fill="${mark ? 'var(--ti-neu, #e8590c)' : 'currentColor'}">${p.b.l ? symHtml(p.b.l, true) : 'ε'}</text>`;
  });
  return `<svg viewBox="0 0 ${breite} ${hoehe}" width="${breite}" style="max-width:100%;height:auto" role="img" aria-label="${esc(o.beschriftung ?? tl('Ableitungsbaum', 'Derivation tree'))}">${linien.join('')}${knoten.join('')}</svg>`;
}

// ------------------------------------------------------------------ Endlichkeit (Graph aus CNF)

export function variablenGraph(g: Grammatik): { kanten: [Sym, Sym][]; kreis: Sym[] | null } {
  const kanten: [Sym, Sym][] = [];
  for (const r of g.R) if (r.r.length === 2) for (const x of r.r) if (istVariable(x) && !kanten.some(([a, b]) => a === r.l[0] && b === x)) kanten.push([r.l[0], x]);
  // Kreissuche per DFS
  const farbe = new Map<Sym, number>(), stack: Sym[] = [];
  let kreis: Sym[] | null = null;
  const dfs = (v: Sym) => {
    farbe.set(v, 1); stack.push(v);
    for (const [a, b] of kanten) if (a === v && !kreis) {
      if (farbe.get(b) === 1) kreis = [...stack.slice(stack.indexOf(b)), b];
      else if (!farbe.get(b)) dfs(b);
    }
    stack.pop(); farbe.set(v, 2);
  };
  for (const v of g.V) if (!farbe.get(v) && !kreis) dfs(v);
  return { kanten, kreis };
}

/** Wörter der Sprache bis Länge n (über CYK auf der CNF). */
export function woerterBis(g: Grammatik, n: number, max = 80): string[] {
  const cnf = zuCNF(g);
  const G = cnf.length ? cnf[cnf.length - 1].g : g;
  const T = [...new Set(g.T)].sort();
  const erg: string[] = [];
  if (g.R.length && letzte(nullbar(g)).has(g.S)) erg.push('ε');
  let ebene: Sym[][] = [[]];
  for (let l = 1; l <= n && erg.length < max; l++) {
    const naechste: Sym[][] = [];
    for (const w of ebene) for (const t of T) naechste.push([...w, t]);
    ebene = naechste;
    if (ebene.length > 20000) break;
    for (const w of ebene) if (cyk(G, w).enthalten) { erg.push(w.join('')); if (erg.length >= max) break; }
  }
  return erg;
}
