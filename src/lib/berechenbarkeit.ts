// Kapitel 8 (Berechenbarkeit): Collatz, Dovetailing, Post'sches Korrespondenzproblem.

import { tl } from './i18n';

// ---------- Algorithmus A und B (Collatz) ----------

export type CollatzVariante = 'a' | 'b' | 'skript';
export type CollatzLauf = { folge: number[]; haelt: boolean; abbruch: boolean };

/** Führt Algorithmus A (X := X − 2), B (Collatz mit if/else) oder B in der Skriptfassung (zwei getrennte if) aus. */
export function collatz(x: number, variante: CollatzVariante, max = 1000): CollatzLauf {
  const folge = [x];
  let X = x;
  for (let schritt = 0; schritt < max; schritt++) {
    if (X === 1) return { folge, haelt: true, abbruch: false };
    if (variante === 'a') X = X - 2;
    else if (variante === 'b') X = X % 2 === 0 ? X / 2 : 3 * X + 1;
    else {
      // while X ≠ 1 do { if even(X) then X := X/2;  if odd(X) then X := 3X+1 }
      if (X % 2 === 0) X = X / 2;
      if (Math.abs(X % 2) === 1) X = 3 * X + 1;
    }
    folge.push(X);
    // Algorithmus A mit gerader Eingabe: läuft ins Negative, hält nie
    if (variante === 'a' && X < -40) return { folge, haelt: false, abbruch: true };
  }
  return { folge, haelt: X === 1, abbruch: X !== 1 };
}

// ---------- Dovetailing (akzeptierbar ⇒ rekursiv aufzählbar) ----------

export type DTSchritt = {
  durchlauf: number; // p = 1, 2, …
  wort: number; // i = 1 … p
  schritte: number; // p − i + 1 Schritte von M_L auf w_i
  haelt: boolean; // M_L hält auf w_i nach höchstens so vielen Schritten
  neu: boolean; // erstmals gefunden
};

/** haltezeit[i] = Anzahl Schritte, nach denen M_L auf w_{i+1} hält (null = hält nie). */
export function dovetailing(haltezeit: (number | null)[], durchlaeufe: number): DTSchritt[] {
  const out: DTSchritt[] = [];
  const gefunden = new Set<number>();
  for (let p = 1; p <= durchlaeufe; p++) {
    for (let i = 1; i <= Math.min(p, haltezeit.length); i++) {
      const k = p - i + 1;
      const t = haltezeit[i - 1];
      const haelt = t !== null && t <= k;
      const neu = haelt && !gefunden.has(i);
      if (haelt) gefunden.add(i);
      out.push({ durchlauf: p, wort: i, schritte: k, haelt, neu });
    }
  }
  return out;
}

// ---------- Post'sches Korrespondenzproblem ----------

export type Pcp = { oben: string[]; unten: string[] };

/** Liest „a/ab, b/ca, ca/a“ (Steine durch Komma, Semikolon oder Zeilenumbruch getrennt). */
export function pcpAusText(text: string): Pcp {
  const teile = text.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
  if (!teile.length) throw new Error(tl('Bitte mindestens einen Stein angeben, etwa „a/ab, b/ca“.', 'Please give at least one tile, e.g. “a/ab, b/ca”.'));
  const oben: string[] = [], unten: string[] = [];
  for (const t of teile) {
    const m = /^(\S+)\s*\/\s*(\S+)$/.exec(t);
    if (!m) throw new Error(tl(`„${t}“ ist kein Stein. Ein Stein hat die Form oben/unten, etwa „a/ab“.`, `“${t}” is not a tile. A tile has the form top/bottom, e.g. “a/ab”.`));
    oben.push(m[1]); unten.push(m[2]);
  }
  return { oben, unten };
}

export const pcpText = (p: Pcp) => p.oben.map((o, i) => `${o}/${p.unten[i]}`).join(', ');

export type PcpPruefung = { oben: string; unten: string; passt: boolean; geloest: boolean; fehlerBei: number };

/** Legt die Steine der Indexfolge (1-basiert) nebeneinander und vergleicht oben und unten. */
export function pcpLege(p: Pcp, folge: number[]): PcpPruefung {
  const oben = folge.map((i) => p.oben[i - 1] ?? '').join('');
  const unten = folge.map((i) => p.unten[i - 1] ?? '').join('');
  let k = 0;
  while (k < oben.length && k < unten.length && oben[k] === unten[k]) k++;
  const passt = k === Math.min(oben.length, unten.length);
  return { oben, unten, passt, geloest: folge.length > 0 && passt && oben.length === unten.length, fehlerBei: passt ? -1 : k };
}

export type PcpSuche = { status: 'geloest' | 'keine' | 'offen'; loesung?: number[]; zustaende: number; grund: string };

/**
 * Breitensuche nach einer kürzesten Lösung. Zustand = Überhang (was oben bzw. unten noch vorsteht).
 * „keine“ heißt: Es gibt beweisbar keine Lösung (alle erreichbaren Überhänge sind durchsucht).
 * „offen“ heißt: Bis zur Schranke nichts gefunden – über größere Längen sagt das nichts.
 */
export function pcpSuche(p: Pcp, maxLaenge = 30, maxZustaende = 200000): PcpSuche {
  const n = p.oben.length;
  if (p.oben.every((o, i) => o.length > p.unten[i].length) || p.oben.every((o, i) => o.length < p.unten[i].length))
    return { status: 'keine', zustaende: 0, grund: tl('Bei jedem Stein ist eine Seite länger als die andere, und zwar immer dieselbe. Die längere Seite bleibt also immer vorn.', 'On every tile one side is longer than the other, and always the same side. So the longer side always stays ahead.') };
  type Z = { ov: string; seite: 0 | 1 };
  const key = (z: Z) => `${z.seite}:${z.ov}`;
  const pfad = new Map<string, number[]>();
  let schicht: Z[] = [];
  const schritt = (z: Z, i: number): Z | null => {
    const o = z.seite === 0 ? z.ov + p.oben[i] : p.oben[i];
    const u = z.seite === 1 ? z.ov + p.unten[i] : p.unten[i];
    if (o.startsWith(u)) return { ov: o.slice(u.length), seite: 0 };
    if (u.startsWith(o)) return { ov: u.slice(o.length), seite: 1 };
    return null;
  };
  const start: Z = { ov: '', seite: 0 };
  let abgeschnitten = false;
  for (let i = 0; i < n; i++) {
    const z = schritt(start, i);
    if (!z) continue;
    if (z.ov === '') return { status: 'geloest', loesung: [i + 1], zustaende: 1, grund: '' };
    if (!pfad.has(key(z))) { pfad.set(key(z), [i + 1]); schicht.push(z); }
  }
  for (let laenge = 1; schicht.length; laenge++) {
    if (laenge >= maxLaenge || pfad.size > maxZustaende) { abgeschnitten = true; break; }
    const neu: Z[] = [];
    for (const z of schicht) {
      const weg = pfad.get(key(z))!;
      for (let i = 0; i < n; i++) {
        const y = schritt(z, i);
        if (!y) continue;
        if (y.ov === '') return { status: 'geloest', loesung: [...weg, i + 1], zustaende: pfad.size, grund: '' };
        const k = key(y);
        if (!pfad.has(k)) { pfad.set(k, [...weg, i + 1]); neu.push(y); }
      }
    }
    schicht = neu;
  }
  if (abgeschnitten)
    return { status: 'offen', zustaende: pfad.size, grund: tl(`Bis zur Länge ${maxLaenge} gibt es keine Lösung. Ob es eine längere gibt, sagt die Suche nicht. Genau das ist die Unentscheidbarkeit: Kein Verfahren weiß für jede Instanz, wann es aufhören darf zu suchen.`, `There is no solution up to length ${maxLaenge}. Whether there is a longer one, the search cannot tell. That is exactly the undecidability: no procedure knows for every instance when it may stop searching.`) };
  return { status: 'keine', zustaende: pfad.size, grund: tl(`Alle ${pfad.size} möglichen Überhänge sind durchsucht, keiner lässt sich schließen. Diese Instanz hat also beweisbar keine Lösung.`, `All ${pfad.size} possible overhangs have been searched, none can be closed. So this instance provably has no solution.`) };
}

// ---------- Lösungsprüfung (Abgabe): Indexfolge für eine PCP-Instanz ----------

export type PcpMeldung = { art: 'ok' | 'fehler' | 'hinweis' | 'info'; text: string };

/** Prüft eine eingegebene Indexfolge wie „1 3 2“ oder „1,3,2“ für die Steine (Text wie „a/aa, aaa/abb“). */
export function pruefePcp(eingabe: string, steine: string): PcpMeldung[] {
  const p = pcpAusText(steine);
  const t = eingabe.trim();
  if (!t) return [{ art: 'hinweis', text: tl('Gib zuerst deine Indexfolge ein, zum Beispiel «1 3 2».', 'First enter your index sequence, for example «1 3 2».') }];
  const teile = /^\d+$/.test(t) && p.oben.length < 10 ? t.split('') : t.split(/[\s,;·]+/).filter(Boolean);
  const folge = teile.map(Number);
  const falsch = teile.find((x, i) => !Number.isInteger(folge[i]) || folge[i] < 1 || folge[i] > p.oben.length);
  if (falsch !== undefined) return [{ art: 'fehler', text: tl(`«${falsch}» ist keine Steinnummer. Erlaubt sind 1 bis ${p.oben.length}.`, `«${falsch}» is not a tile number. Allowed are 1 to ${p.oben.length}.`) }];
  const r = pcpLege(p, folge);
  if (r.geloest) return [{ art: 'ok', text: tl(`Richtig, das ist eine Lösung mit ${folge.length} Steinen: Oben und unten steht ${r.oben}.`, `Correct, that is a solution with ${folge.length} tiles: top and bottom both read ${r.oben}.`) }];
  if (!r.passt) return [{ art: 'fehler', text: tl(`Oben steht ${r.oben}, unten ${r.unten}. An Stelle ${r.fehlerBei + 1} unterscheiden sie sich (${r.oben[r.fehlerBei]} gegen ${r.unten[r.fehlerBei]}).`, `The top reads ${r.oben}, the bottom ${r.unten}. They differ at position ${r.fehlerBei + 1} (${r.oben[r.fehlerBei]} versus ${r.unten[r.fehlerBei]}).`) }];
  const lang = r.oben.length > r.unten.length ? 'oben' : 'unten';
  const rest = (lang === 'oben' ? r.oben : r.unten).slice(Math.min(r.oben.length, r.unten.length));
  return [{ art: 'fehler', text: tl(`Bis hierhin passt es (oben ${r.oben}, unten ${r.unten}), aber ${lang} steht noch «${rest}» über. Die Folge ist noch nicht fertig.`, `It matches so far (top ${r.oben}, bottom ${r.unten}), but «${rest}» still sticks out at the ${lang === 'oben' ? 'top' : 'bottom'}. The sequence is not finished yet.`) }];
}
