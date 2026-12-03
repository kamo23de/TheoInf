// Kapitel 7: Gödelisierung von Grammatiken, Simulation einer TM durch eine Grammatik (Zweispur-Ableitung),
// Konfigurationsanzahl eines LBA.
import { parse, istVariable, type Grammatik, type Sym } from './grammatik';
import { lies, passende, BLANK, HALT, type TM, type Ueb } from './turing';
import { tl } from './i18n';

/* ---------- Gödelisierung von Grammatiken ---------- */

/** Ziffern für Σ_G in der Reihenfolge des Skripts: 'V' 'T' | ( ) , ; → */
export const SIGMA_G = ['V', 'T', '|', '(', ')', ',', ';', '→'] as const;
export const ZIFFER: Record<string, number> = Object.fromEntries(SIGMA_G.map((z, i) => [z, i + 1]));

export type GoedelG = {
  vars: Sym[]; terms: Sym[];
  code: Record<Sym, string>;
  teile: { text: string; was: string }[]; // Gödelwort in Stücken (für die farbige Anzeige)
  wort: string; nummer: string;
};

/** Variablen: Startsymbol zuerst, dann in der Reihenfolge des ersten Auftretens; Terminale ebenso. */
export function goedelGrammatik(g: Grammatik): GoedelG {
  const vars: Sym[] = [g.S], terms: Sym[] = [];
  for (const r of g.R) for (const s of [...r.l, ...r.r]) {
    if (istVariable(s)) { if (!vars.includes(s)) vars.push(s); }
    else if (!terms.includes(s)) terms.push(s);
  }
  const code: Record<Sym, string> = {};
  vars.forEach((v, i) => (code[v] = 'V' + '|'.repeat(i + 1)));
  terms.forEach((t, i) => (code[t] = 'T' + '|'.repeat(i + 1)));
  const teile: { text: string; was: string }[] = [{ text: '(', was: 'klammer' }];
  const liste = [...vars, ...terms];
  liste.forEach((s, i) => { if (i) teile.push({ text: ',', was: 'trenner' }); teile.push({ text: code[s], was: istVariable(s) ? 'var' : 'term' }); });
  teile.push({ text: ';', was: 'trenner' });
  g.R.forEach((r, i) => {
    if (i) teile.push({ text: ',', was: 'trenner' });
    teile.push({ text: r.l.map((s) => code[s]).join(''), was: 'regel' });
    teile.push({ text: '→', was: 'pfeil' });
    teile.push({ text: r.r.map((s) => code[s]).join(''), was: 'regel' });
  });
  teile.push({ text: ')', was: 'klammer' });
  const wort = teile.map((t) => t.text).join('');
  const nummer = [...wort].map((z) => ZIFFER[z]).join('');
  return { vars, terms, code, teile, wort, nummer };
}

export const goedelAusText = (text: string) => goedelGrammatik(parse(text));

const VARNAMEN = ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
const TERMNAMEN = 'abcdefghijklmnopqrstuvwxyz'.split('');

/** Gödelnummer (Ziffernfolge) oder Gödelwort zurück in eine Grammatik. Wirft einen Fehler mit Erklärung. */
export function dekodiereGrammatik(eingabe: string): { wort: string; regeln: string[]; vars: number; terms: number } {
  let t = eingabe.replace(/\s+/g, '').replace(/->/g, '→');
  if (/^\d+$/.test(t)) {
    const falsch = [...t].find((z) => z === '0' || z === '9');
    if (falsch) throw new Error(tl(`Die Ziffer ${falsch} kommt in keiner Gödelnummer vor (nur 1 bis 8).`, `The digit ${falsch} does not occur in any Gödel number (only 1 to 8).`));
    t = [...t].map((z) => SIGMA_G[+z - 1]).join('');
  }
  const wort = t;
  if (!wort.startsWith('(') || !wort.endsWith(')')) throw new Error(tl('Ein Gödelwort beginnt mit „(“ und endet mit „)“ (Ziffern 4 und 5).', 'A Gödel word starts with “(” and ends with “)” (digits 4 and 5).'));
  const innen = wort.slice(1, -1);
  const teile = innen.split(';');
  if (teile.length !== 2) throw new Error('Es muss genau ein „;“ (Ziffer 7) vorkommen: Es trennt die Symbole von den Regeln.');
  const symbole = teile[0].split(',');
  let nv = 0, nt = 0;
  for (const [i, s] of symbole.entries()) {
    const m = /^([VT])(\|+)$/.exec(s);
    if (!m) throw new Error(`„${s || '(leer)'}“ ist kein Symbol der Form V|…| oder T|…|.`);
    const k = m[2].length;
    if (m[1] === 'V') { if (nt) throw new Error(tl('Erst alle Variablen, dann die Terminale.', 'First all variables, then the terminals.')); if (k !== nv + 1) throw new Error(tl(`Die Variablen müssen V|, V||, … der Reihe nach sein; an Stelle ${i + 1} steht ${s}.`, `The variables must be V|, V||, … in order; position ${i + 1} holds ${s}.`)); nv = k; }
    else { if (k !== nt + 1) throw new Error(tl(`Die Terminale müssen T|, T||, … der Reihe nach sein; an Stelle ${i + 1} steht ${s}.`, `The terminals must be T|, T||, … in order; position ${i + 1} holds ${s}.`)); nt = k; }
  }
  if (!nv) throw new Error('Es gibt keine Variable, also auch kein Startsymbol V|.');
  if (nv > VARNAMEN.length || nt > TERMNAMEN.length) throw new Error('So viele Symbole kann die Anzeige nicht benennen.');
  const name = (code: string) => {
    const out: string[] = [];
    const re = /([VT])(\|+)/y;
    let p = 0;
    while (p < code.length) {
      re.lastIndex = p;
      const m = re.exec(code);
      if (!m) throw new Error(tl(`„${code}“ lässt sich nicht in Symbole zerlegen.`, `“${code}” cannot be split into symbols.`));
      const k = m[2].length;
      if (m[1] === 'V') { if (k > nv) throw new Error(`V${m[2]} wurde nicht als Variable vereinbart.`); out.push(VARNAMEN[k - 1]); }
      else { if (k > nt) throw new Error(`T${m[2]} wurde nicht als Terminal vereinbart.`); out.push(TERMNAMEN[k - 1]); }
      p = re.lastIndex;
    }
    return out.join('');
  };
  const regeln = teile[1] === '' ? [] : teile[1].split(',').map((r) => {
    const s = r.split('→');
    if (s.length !== 2) throw new Error(`„${r}“ ist keine Regel P→Q (genau ein Pfeil, Ziffer 8).`);
    if (!s[0]) throw new Error('Eine Regel hat eine leere linke Seite.');
    const l = name(s[0]);
    if (!/[A-Z]/.test(l)) throw new Error(tl(`Die linke Seite von „${r}“ enthält keine Variable.`, `The left-hand side of “${r}” contains no variable.`));
    return `${l} → ${name(s[1]) || 'ε'}`;
  });
  return { wort, regeln, vars: nv, terms: nt };
}

/* ---------- Konfigurationsanzahl eines LBA ---------- */
/** X = (|K|+1) · |Σ|^n · (n+2) als BigInt (kann groß werden). */
export const konfAnzahl = (k: number, s: number, n: number) => BigInt(k + 1) * BigInt(s) ** BigInt(n) * BigInt(n + 2);

/* ---------- TM → Grammatik: Ableitung auf zwei Spuren ---------- */

export type Zelle =
  | { art: 'var'; z: string }                      // S, A1
  | { art: 'rand'; z: '$' | '¢'; q?: string }      // Randmarker, $ evtl. mit Zustand
  | { art: 'spur'; o: string; u: string; q?: string }
  | { art: 'hl'; o: string }                        // obere Spur mit h_L (untere Spur schon gelöscht)
  | { art: 'term'; z: string };

export type GSchritt = { form: Zelle[]; regel: string; phase: 'erzeugen' | 'simulieren' | 'aufraeumen' | 'fertig'; markiert: number[] };

const zc = (z: Zelle[]) => z.map((c) => ({ ...c })) as Zelle[];

/**
 * Baut die Ableitung aus dem Beweis „TM-akzeptierte Sprachen sind in ℒ₀“ für eine Maschine M und ein Wort w (w ≠ ε).
 * Startkonfiguration wie im Beweis: s₀, $ w ¢ mit dem Kopf auf dem letzten Zeichen.
 * Liefert die Schrittfolge und, ob M hält (nur dann gibt es eine terminale Ableitung).
 */
export function tmZuGrammatik(tmText: string, w: string, max = 200): { schritte: GSchritt[]; haelt: boolean; grund?: string } {
  const M: TM = lies(tmText);
  const s0 = M.start;
  const W = [...w];
  const schritte: GSchritt[] = [];
  let f: Zelle[] = [{ art: 'var', z: 'S' }];
  const push = (regel: string, phase: GSchritt['phase'], markiert: number[]) => schritte.push({ form: zc(f), regel, phase, markiert });
  push(tl('Startsymbol', 'start symbol'), 'erzeugen', [0]);
  if (!W.length) return { schritte, haelt: false, grund: tl('Für das leere Wort gibt es die eigene Regel S → $(#,#,s₀)¢; die Animation zeigt nur nichtleere Wörter.', 'For the empty word there is the separate rule S → $(#,#,s₀)¢; the animation only shows nonempty words.') };
  f = [{ art: 'rand', z: '$' }, { art: 'var', z: 'A1' }];
  push('S → $A₁', 'erzeugen', [0, 1]);
  W.forEach((a, i) => {
    const letzte = i === W.length - 1;
    f.pop();
    if (letzte) f.push({ art: 'spur', o: a, u: a, q: s0 }, { art: 'rand', z: '¢' });
    else f.push({ art: 'spur', o: a, u: a }, { art: 'var', z: 'A1' });
    push(letzte ? `A₁ → (${a},${a},${s0})¢` : `A₁ → (${a},${a})A₁`, 'erzeugen', [f.length - 2, f.length - 1]);
  });
  // Simulation: Kopf = Index in f (1 … n) oder 0 für $.
  let kopf = f.length - 2, q = s0;
  const liest = () => (kopf === 0 ? '$' : (f[kopf] as { u: string }).u);
  for (let i = 0; i < max && q !== HALT; i++) {
    const d: Ueb | undefined = passende(M, { q, band: [liest()], basis: 0, kopf: 0 })[0];
    if (!d) return { schritte, haelt: false, grund: tl(`M hat für (${q}, ${liest()}) keinen Übergang und bleibt stecken. Keine Regel der Grammatik passt mehr, die Satzform enthält noch Variablen: Das Wort wird nicht erzeugt.`, `M has no transition for (${q}, ${liest()}) and gets stuck. No rule of the grammar applies any more, the sentential form still contains variables: the word is not generated.`) };
    const qn = d.nach;
    if (kopf === 0) {
      if (d.tut !== 'R') return { schritte, haelt: false, grund: `Auf $ darf M nur nach rechts gehen; (${q}, $) → (${qn}, ${d.tut}) kommt im Beweis nicht vor.` };
      f[0] = { art: 'rand', z: '$' };
      const c = f[1] as { art: 'spur'; o: string; u: string; q?: string };
      c.q = qn; kopf = 1;
      push(`(${q},$) Δ (${qn},R): ($,${q})(${c.o},${c.u}) → $(${c.o},${c.u},${qn})`, 'simulieren', [0, 1]);
    } else {
      const c = f[kopf] as { art: 'spur'; o: string; u: string; q?: string };
      if (d.tut === 'L') {
        delete c.q;
        if (kopf === 1) { f[0] = { art: 'rand', z: '$', q: qn }; push(`(${q},${c.u}) Δ (${qn},L): $(${c.o},${c.u},${q}) → ($,${qn})(${c.o},${c.u})`, 'simulieren', [0, 1]); }
        else { const l = f[kopf - 1] as typeof c; l.q = qn; push(`(${q},${c.u}) Δ (${qn},L): (${l.o},${l.u})(${c.o},${c.u},${q}) → (${l.o},${l.u},${qn})(${c.o},${c.u})`, 'simulieren', [kopf - 1, kopf]); }
        kopf--;
      } else if (d.tut === 'R') {
        delete c.q;
        if (f[kopf + 1].art === 'rand') {
          f.splice(kopf + 1, 0, { art: 'spur', o: BLANK, u: BLANK, q: qn });
          push(`(${q},${c.u}) Δ (${qn},R): (${c.o},${c.u},${q})¢ → (${c.o},${c.u})(#,#,${qn})¢`, 'simulieren', [kopf, kopf + 1, kopf + 2]);
        } else {
          const r = f[kopf + 1] as typeof c; r.q = qn;
          push(`(${q},${c.u}) Δ (${qn},R): (${c.o},${c.u},${q})(${r.o},${r.u}) → (${c.o},${c.u})(${r.o},${r.u},${qn})`, 'simulieren', [kopf, kopf + 1]);
        }
        kopf++;
      } else {
        if (d.tut === '$' || d.tut === '¢') return { schritte, haelt: false, grund: tl('M dürfte $ und ¢ nicht schreiben.', 'M must not write $ and ¢.') };
        const alt = c.u; c.u = d.tut; c.q = qn;
        push(`(${q},${alt}) Δ (${qn},${d.tut}): (${c.o},${alt},${q}) → (${c.o},${d.tut},${qn})`, 'simulieren', [kopf]);
      }
    }
    q = qn;
  }
  if (q !== HALT) return { schritte, haelt: false, grund: tl(`Nach ${max} Schritten hat M noch nicht gehalten. Solange M nicht hält, entsteht kein terminales Wort.`, `After ${max} steps M has still not halted. As long as M does not halt, no terminal word is produced.`) };
  // Aufräumen: nach rechts laufen
  if (kopf === 0) {
    f[0] = { art: 'rand', z: '$' };
    const c = f[1] as { art: 'spur'; o: string; u: string; q?: string }; c.q = HALT; kopf = 1;
    push(`($,h)(${c.o},${c.u}) → $(${c.o},${c.u},h)   ${tl('(Ergänzung: h steht auf $)', '(addition: h is on $)')}`, 'aufraeumen', [0, 1]);
  }
  while (f[kopf + 1].art !== 'rand') {
    const c = f[kopf] as { art: 'spur'; o: string; u: string; q?: string }, r = f[kopf + 1] as typeof c;
    delete c.q; r.q = HALT;
    push(`(${c.o},${c.u},h)(${r.o},${r.u}) → (${c.o},${c.u})(${r.o},${r.u},h)   ${tl('laufe nach rechts', 'run to the right')}`, 'aufraeumen', [kopf, kopf + 1]);
    kopf++;
  }
  {
    const c = f[kopf] as { art: 'spur'; o: string; u: string };
    f[kopf] = { art: 'hl', o: c.o };
    push(`(${c.o},${c.u},h)¢ → (${c.o},h_L)¢   ${tl('lösche untere Spur', 'delete lower track')}`, 'aufraeumen', [kopf, kopf + 1]);
  }
  while (kopf > 1) {
    const l = f[kopf - 1] as { art: 'spur'; o: string; u: string }, c = f[kopf] as { art: 'hl'; o: string };
    f[kopf - 1] = { art: 'hl', o: l.o }; f[kopf] = { art: 'term', z: c.o };
    push(`(${l.o},${l.u})(${c.o},h_L) → (${l.o},h_L)${c.o}   ${tl('laufe nach links, lösche untere Spur', 'run to the left, delete lower track')}`, 'aufraeumen', [kopf - 1, kopf]);
    kopf--;
  }
  {
    const c = f[1] as { art: 'hl'; o: string };
    f[1] = { art: 'term', z: c.o };
    push(`$(${c.o},h_L) → $${c.o}   ${tl('linkes Ende erreicht', 'left end reached')}`, 'aufraeumen', [0, 1]);
  }
  f.shift(); push('$ → ε', 'aufraeumen', []);
  f.pop(); push('¢ → ε', 'aufraeumen', []);
  while (f.some((c) => c.art === 'term' && c.z === BLANK)) {
    const i = f.findIndex((c) => c.art === 'term' && c.z === BLANK);
    f.splice(i, 1); push('# → ε', 'aufraeumen', []);
  }
  schritte[schritte.length - 1].phase = 'fertig';
  return { schritte, haelt: true };
}

/* ---------- Laufvariablen: Ableitung von aⁿbⁿcⁿ ---------- */

/**
 * Ableitung von aⁿbⁿcⁿ mit der beschränkten Grammatik (R1–R7) oder ihrer kontextsensitiven Fassung.
 * Deterministische Strategie: immer die Regel, die die Laufvariable weiterträgt; am linken Rand aX2 → aaX1, bis n erreicht ist.
 */
export const G_BESCHRAENKT = 'S -> abc | aX1bc\nX1b -> bX1\nX1c -> X2bcc\nbX2 -> X2b\naX2 -> aa | aaX1';
export const G_KONTEXTSENSITIV = 'S -> ABC | AX1BC\nX1B -> X1Z1\nX1Z1 -> BZ1\nBZ1 -> BX1\nX1C -> X2BCC\nBX2 -> BZ2\nBZ2 -> X2Z2\nX2Z2 -> X2B\nAX2 -> AA | AAX1\nA -> a\nB -> b\nC -> c';

export type LSchritt = { form: Sym[]; regel: string; pos: number; laenge: number };

export function laufAbleitung(regeln: string, n: number): LSchritt[] {
  const g = parse(regeln);
  const ziel = 'a'.repeat(n) + 'b'.repeat(n) + 'c'.repeat(n);
  const out: LSchritt[] = [{ form: [g.S], regel: '', pos: 0, laenge: 1 }];
  let w: Sym[] = [g.S];
  const wende = (ri: number, pos: number) => {
    const r = g.R[ri];
    w = [...w.slice(0, pos), ...r.r, ...w.slice(pos + r.l.length)];
    out.push({ form: w, regel: `${r.l.join('')} → ${r.r.join('') || 'ε'}`, pos, laenge: r.r.length });
  };
  const such = (l: Sym[]) => { for (let p = 0; p + l.length <= w.length; p++) if (l.every((s, k) => w[p + k] === s)) return p; return -1; };
  let anzahlA = 1;
  // Startregel
  wende(n === 1 ? 0 : 1, 0);
  for (let schutz = 0; schutz < 500 && w.join('') !== ziel; schutz++) {
    // Regeln in fester Reihenfolge der Strategie ausprobieren
    let ok = false;
    // Regeln mit Z auf der linken Seite zuerst: Eine angefangene Vertauschung wird erst zu Ende geführt.
    const reihenfolge = [...g.R.entries()].sort((x, y) => +y[1].l.some((s) => s.startsWith('Z')) - +x[1].l.some((s) => s.startsWith('Z')));
    for (const [ri, r] of reihenfolge) {
      const p = such(r.l);
      if (p < 0) continue;
      const links = r.l.join(' '), rechts = r.r.join(' ');
      // Startregeln überspringen, Terminalregeln erst ganz am Ende, am linken Rand entscheiden: weiter oder fertig
      if (links === 'S') continue;
      if (r.l.length === 1 && r.r.length === 1 && !istVariable(r.r[0])) {
        if (w.some((s) => /^[XZ]/.test(s))) continue;
      }
      if (/^A X2$/.test(links) || /^a X2$/.test(links)) {
        const weiter = rechts.endsWith('X1');
        if (weiter !== anzahlA + 1 < n) continue;
        anzahlA++;
      }
      wende(ri, p); ok = true; break;
    }
    if (!ok) break;
  }
  return out;
}

/* ---------- Abgabe: Gödelnummer einer gegebenen Grammatik ---------- */
type GMeldung = { art: 'ok' | 'fehler' | 'hinweis' | 'info'; text: string };

/**
 * Prüft eine eingegebene Gödelnummer (oder ein Gödelwort) gegen die Grammatik aus der Aufgabenstellung.
 * Die Reihenfolge der Symbole und Regeln steht in der Aufgabenstellung (Startsymbol zuerst, dann in der Reihenfolge des Auftretens).
 */
export function pruefeGoedel(eingabe: string, regeln: string): GMeldung[] {
  const t = eingabe.replace(/\s+/g, '');
  if (!t) return [{ art: 'hinweis', text: tl('Gib zuerst deine Gödelnummer ein (nur Ziffern 1 bis 8).', 'First enter your Gödel number (only digits 1 to 8).') }];
  const soll = goedelAusText(regeln);
  const nr = /^\d+$/.test(t) ? t : (() => { try { return [...t.replace(/->/g, '→')].map((z) => { if (!ZIFFER[z]) throw new Error(z); return ZIFFER[z]; }).join(''); } catch { return ''; } })();
  if (!nr) return [{ art: 'fehler', text: tl('Die Eingabe enthält Zeichen, die weder Ziffern noch Zeichen aus Σ_G sind.', 'The input contains characters that are neither digits nor symbols from Σ_G.') }];
  if (nr === soll.nummer) return [{ art: 'ok', text: tl(`Richtig, das ist die Gödelnummer der Grammatik (${nr.length} Ziffern).`, `Correct, that is the Gödel number of the grammar (${nr.length} digits).`) }];
  const m: GMeldung[] = [];
  try {
    const d = dekodiereGrammatik(nr);
    m.push({ art: 'fehler', text: tl(`Deine Zahl ist zwar die Gödelnummer einer Grammatik, aber einer anderen: «${d.wort}», also ${d.vars} Variable(n), ${d.terms} Terminal(e) und die Regeln «${d.regeln.join(', ') || 'keine'}».`, `Your number is the Gödel number of a grammar, but of a different one: «${d.wort}», i.e. ${d.vars} variable(s), ${d.terms} terminal(s) and the rules «${d.regeln.join(', ') || 'none'}».`) });
  } catch (e) {
    m.push({ art: 'fehler', text: tl(`Das ist keine Gödelnummer einer Grammatik: ${(e as Error).message}`, `That is not the Gödel number of a grammar: ${(e as Error).message}`) });
  }
  // erste abweichende Stelle (verrät nur die Position, nicht die richtige Ziffer)
  let i = 0;
  while (i < nr.length && i < soll.nummer.length && nr[i] === soll.nummer[i]) i++;
  m.push({ art: 'hinweis', text: i === 0 ? tl('Schon die erste Ziffer stimmt nicht. Ein Gödelwort beginnt mit „(“.', 'Even the first digit is wrong. A Gödel word starts with “(”.') : tl(`Die ersten ${i} Ziffern stimmen. Prüfe die Stelle danach.`, `The first ${i} digits are correct. Check the position after that.`) });
  if (nr.length !== soll.nummer.length) m.push({ art: 'info', text: tl(`Deine Zahl hat ${nr.length} Ziffern, die gesuchte ${soll.nummer.length}.`, `Your number has ${nr.length} digits, the one required has ${soll.nummer.length}.`) });
  return m;
}
