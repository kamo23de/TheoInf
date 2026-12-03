// Prüfen von Turing-Maschinen und Konfigurationsfolgen (Kapitel 6).
// Die Testfälle entstehen aus der Aufgabenstellung (gesuchte Funktion oder Sprache), nie aus einer Musterlösung.

import { BLANK, HALT, lauf, lies, konfTeile, passende, type Konf, type TM } from './turing';
import type { Meldung } from './abgabe';

const ok = (text: string): Meldung => ({ art: 'ok', text });
const fehler = (text: string): Meldung => ({ art: 'fehler', text });
const hinweis = (text: string): Meldung => ({ art: 'hinweis', text });
const info = (text: string): Meldung => ({ art: 'info', text });

/** Ein Testfall: Startband und Kopfposition, dazu das erwartete Verhalten. */
export type TmFall = {
  band: string[];
  kopf: number;
  /** halt: Endband (ohne Blanks am Ende) und Kopfposition; nicht: Die Maschine darf nicht halten. */
  soll: { halt: true; band: string[]; kopf: number } | { halt: false } | { halt: true; akzeptiert: true };
  /** kurze Beschreibung des Falls, z. B. „n = 2, m = 3“ */
  text: string;
};
/** lba: Die Maschine muss zwischen den Randmarkern $ und ¢ bleiben und darf sie nicht überschreiben. */
export type TmSpec = { faelle: () => TmFall[]; max?: number; erlaubt?: string[]; lba?: boolean };

/** LBA-Fall: Band $ w ¢, Kopf auf dem letzten Zeichen (bei ε auf dem # zwischen den Markern). */
export function lbaFall(w: string[], akzeptiert: boolean, text: string): TmFall {
  const band = ['$', ...(w.length ? w : [BLANK]), '¢'];
  return { band, kopf: band.length - 2, soll: akzeptiert ? { halt: true, akzeptiert: true } : { halt: false }, text };
}

/** Erste Konfiguration, in der ein LBA seinen Bereich verlässt oder einen Randmarker überschreibt. */
function lbaVerstoss(konf: Konf[], laenge: number): string | null {
  for (const k of konf) {
    if (k.kopf < 0 || k.kopf > laenge - 1) return `In ${konfText(k)} steht der Kopf außerhalb des Bereichs zwischen $ und ¢. Ein LBA darf über die Randmarker nicht hinaus.`;
    const b = k.band.slice(-k.basis);
    if (b[0] !== '$' || b[laenge - 1] !== '¢') return `In ${konfText(k)} wurde ein Randmarker überschrieben. Ein LBA schreibt nie auf $ oder ¢.`;
  }
  return null;
}

const anz = (n: number, eins: string, mehr: string) => `${n} ${n === 1 ? eins : mehr}`;
const schritte = (n: number) => anz(n, 'Schritt', 'Schritten');
const ohneBlanksAmEnde = (b: string[]) => { const r = [...b]; while (r.length && r[r.length - 1] === BLANK) r.pop(); return r; };

/** Konfiguration als Text q, w[a]u (der Kopf steht auf dem Zeichen in eckigen Klammern). */
export const konfText = (k: Konf) => { const t = konfTeile(k); return `${t.q}, ${t.w.join('')}[${t.a}]${t.u.join('')}`; };
const sollText = (band: string[], kopf: number, q = HALT) =>
  konfText({ q, band: [...band, BLANK], basis: 0, kopf });

/** Standardfall: Eingabe #w₁#…#wₘ#̲, erwartete Ausgabe #u₁#…#uₙ#̲ (oder null: darf nicht halten). */
export function standardFall(ein: string[][], aus: string[][] | null, text: string): TmFall {
  const band = [BLANK, ...ein.flatMap((w, i) => (i ? [BLANK, ...w] : w)), BLANK];
  if (!aus) return { band, kopf: band.length - 1, soll: { halt: false }, text };
  const ziel = [BLANK, ...aus.flatMap((w, i) => (i ? [BLANK, ...w] : w)), BLANK];
  return { band, kopf: band.length - 1, soll: { halt: true, band: ohneBlanksAmEnde(ziel), kopf: ziel.length - 1 }, text };
}

export function pruefeTm(text: string, spec: TmSpec): Meldung[] {
  let M: TM;
  try { M = lies(text); } catch (e) { return [fehler((e as Error).message)]; }
  if (!M.delta.length) return [hinweis('Gib mindestens einen Übergang an, z. B. «q0 # -> q1 L».')];
  const m: Meldung[] = [info(`${anz(M.zustaende.length, 'Zustand', 'Zustände')}, ${anz(M.delta.length, 'Übergang', 'Übergänge')}, Startzustand ${M.start}. Der Kopf steht in den Meldungen auf dem Zeichen in [ ].`)];
  if (!M.det) m.push(hinweis('Deine Maschine ist nichtdeterministisch (zwei Übergänge für dasselbe Paar aus Zustand und Zeichen). Geprüft wird nur der jeweils erste passende Übergang.'));
  if (spec.erlaubt) {
    const fremd = M.alphabet.filter((a) => !spec.erlaubt!.includes(a));
    if (fremd.length) m.push(info(`Hilfszeichen: ${fremd.join(', ')}. Das ist erlaubt, am Ende dürfen sie aber nicht mehr auf dem Band stehen.`));
  }
  const falsch: Meldung[] = [];
  let unsicher = 0;
  const faelle = spec.faelle();
  for (const f of faelle) {
    const start: Konf = { q: M.start, band: [...f.band], basis: 0, kopf: f.kopf };
    const r = lauf(M, [], { start, max: spec.max ?? 20000 });
    const ende = r.konf[r.konf.length - 1];
    const vonText = `Start ${konfText(start)} (${f.text})`;
    if (spec.lba) {
      const v = lbaVerstoss(r.konf, f.band.length);
      if (v) { falsch.push(fehler(`${vonText}: ${v}`)); if (falsch.length >= 3) break; continue; }
    }
    if (!f.soll.halt) {
      if (r.ende === 'halt') falsch.push(fehler(`${vonText}: Deine Maschine hält nach ${schritte(r.konf.length - 1)} in ${konfText(ende)}, sie darf hier aber nicht halten.`));
      else if (r.ende === 'grenze') unsicher++;
      continue;
    }
    const soll = f.soll;
    if (r.ende === 'halt' && 'akzeptiert' in soll) continue;
    if (r.ende === 'halt' && !('akzeptiert' in soll)) {
      const ist = ohneBlanksAmEnde(ende.basis < 0 ? ende.band.slice(-ende.basis) : ende.band);
      if (ist.join('\u0000') === soll.band.join('\u0000') && ende.kopf === soll.kopf) continue;
      falsch.push(fehler(`${vonText}: Deine Maschine hält in ${konfText(ende)}, erwartet ist ${sollText(soll.band, soll.kopf)}.`));
    } else if (r.ende === 'stecken') {
      const a = konfTeile(ende).a;
      falsch.push(fehler(`${vonText}: Deine Maschine bleibt nach ${schritte(r.konf.length - 1)} in ${konfText(ende)} stecken, denn es gibt keinen Übergang für (${ende.q}, ${a}).`));
    } else if (r.ende === 'haengt') {
      falsch.push(fehler(`${vonText}: Deine Maschine hängt nach ${schritte(r.konf.length - 1)}: In ${konfText(ende)} soll sie über das linke Bandende hinaus nach links gehen.`));
    } else if (r.ende === 'schleife') {
      falsch.push(fehler(`${vonText}: Deine Maschine gerät in eine Endlosschleife, die Konfiguration ${konfText(ende)} kommt zum zweiten Mal vor.`));
    } else {
      falsch.push(fehler(`${vonText}: Deine Maschine hält nach ${spec.max ?? 20000} Schritten noch nicht. Zuletzt: ${konfText(ende)}.`));
    }
    if (falsch.length >= 3) break;
  }
  if (falsch.length) return [...m, ...falsch];
  m.push(ok(`Deine Maschine besteht alle ${faelle.length} Testfälle. Das ist ein gutes Zeichen, aber noch kein Beweis.`));
  if (unsicher) m.push(hinweis(`In ${unsicher} Fällen, in denen sie nicht halten darf, lief sie nach ${spec.max ?? 20000} Schritten noch. Dort ist nicht sicher, ob sie wirklich nie hält.`));
  return m;
}

// ---------------------------------------------------------------------------
// Konfigurationsfolge einer gegebenen Maschine aufschreiben (z. B. C6_1A12)
// ---------------------------------------------------------------------------

export type RechnungSpec = { tm: string; wort: string; startText: string };

/** Normalisiert eine eingegebene Konfiguration: Kopf als [x], _x oder x̲; ohne Leerzeichen und ohne Blanks am Ende. */
export function leseKonf(z: string): string | null {
  const s = z.replace(/\s+/g, '').replace(/^(\*|_M\*?|\|-\*?)/, '').replace(/[()]/g, '');
  const komma = s.indexOf(',');
  if (komma < 1) return null;
  const q = s.slice(0, komma).replace(/_/g, '');
  const band = s.slice(komma + 1).replace(/(.)̲/g, '[$1]').replace(/_(.)/g, '[$1]');
  const m = /^([^[\]]*)\[(.)\]([^[\]]*)$/.exec(band);
  if (!m) return null;
  return `${q},${m[1]}[${m[2]}]${m[3].replace(/#+$/, '')}`;
}
const norm = (k: Konf) => { const t = konfTeile(k); return `${t.q},${t.w.join('')}[${t.a}]${t.u.join('')}`; };

export function pruefeRechnung(text: string, spec: RechnungSpec): Meldung[] {
  const M = lies(spec.tm);
  const r = lauf(M, [...spec.wort]);
  const soll = r.konf.map(norm);
  const zeilen = text.split(/\n|⊢/).map((z) => z.trim()).filter(Boolean);
  if (!zeilen.length) return [hinweis('Schreib eine Konfiguration pro Zeile, den Kopf in eckigen Klammern, z. B. «q0, #|||#||||[#]».')];
  for (let i = 0; i < zeilen.length; i++) {
    const k = leseKonf(zeilen[i]);
    if (!k) return [fehler(`Zeile ${i + 1} («${zeilen[i]}») verstehe ich nicht. Schreib sie als «Zustand, Bandinhalt» und setze das Zeichen unter dem Kopf in eckige Klammern, z. B. «q1, #|||#|||[|]».`)];
    if (i === 0) {
      if (k !== soll[0]) return [fehler(`Die erste Zeile muss die Startkonfiguration «${spec.startText}» sein.`)];
      continue;
    }
    if (i >= soll.length) return [fehler(`Nach Zeile ${soll.length} ist die Maschine schon im Haltezustand, da folgt keine Konfiguration mehr.`)];
    if (k !== soll[i]) {
      const d = r.via[i]!;
      return [fehler(`Zeile ${i + 1} stimmt nicht. Von Zeile ${i} aus wird der Übergang δ(${d.von}, ${d.liest}) = (${d.nach}, ${d.tut}) angewendet. Wohin kommt der Kopf, was steht danach auf dem Band, und welcher Zustand folgt?`)];
    }
  }
  if (zeilen.length < soll.length) {
    const letzte = r.konf[zeilen.length - 1];
    const naechster = passende(M, letzte)[0];
    return [ok(`Die ersten ${zeilen.length} Konfigurationen stimmen.`), hinweis(`Die Rechnung ist aber noch nicht zu Ende: Im Zustand ${letzte.q} geht es weiter${naechster ? ` mit δ(${naechster.von}, ${naechster.liest})` : ''}.`)];
  }
  return [ok(`Richtig! Alle ${soll.length} Konfigurationen stimmen, die Maschine hält nach ${soll.length - 1} Schritten.`)];
}
