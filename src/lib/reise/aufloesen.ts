/**
 * Lernreise, nur beim Build: macht aus den Verweisen in daten.ts Titel, Links und Kartennummern und prüft sie.
 * Fehler brechen den Build ab, damit eine geänderte Skriptseite nicht unbemerkt die Reise verschiebt.
 */
import { getEntry, render } from 'astro:content';
import { AUFGABEN, SCHRITTE, OHNE, WOCHEN, type Art, type Rang } from './daten';
import { link, type Sprache } from '../i18n';

export interface ReiseSchritt {
  id: string; w: number; art: Art; min: number; rang: Rang; titel: string; url: string;
  /** Fokusansicht: diese Seitenteile zeigen */
  teile?: number[];
  aufgabe?: string;
  /** Karten: Positionen im Stapel */
  deck?: string; karten?: number[];
  pool?: string; nr?: number;
}

const decks = import.meta.glob<{ titel: string; karten: { abschnitt?: string }[] }>('../../data/lernkarten/**/*.json', { eager: true, import: 'default' });
const pools = import.meta.glob<{ fragen: { frage: string; thema: string }[] }>('../../data/pruefung/**/*.json', { eager: true, import: 'default' });

type Kopf = { depth: number; text: string };
const seiten = new Map<string, Promise<{ titel: string; h2: string[]; aufgaben: string[]; sterne: Record<string, string> }>>();
function seite(pfad: string, s: Sprache) {
  // Kapitelstartseiten heißen in der Sammlung ohne /index
  const id = (s === 'en' ? 'en/' : '') + pfad.replace(/\/index$/, '');
  if (!seiten.has(id)) seiten.set(id, (async () => {
    const e = await getEntry('docs', id);
    if (!e) throw new Error(`Lernreise: Seite „${id}“ gibt es nicht.`);
    const { headings } = await render(e) as unknown as { headings: Kopf[] };
    const kopf = headings.map((h) => h.text.match(/^(?:Aufgabe|Exercise) ([A-Z]\d+_?\w*)\s*(★*)/)).filter((m) => !!m);
    return {
      titel: e.data.title,
      h2: headings.filter((h) => h.depth === 2).map((h) => h.text),
      aufgaben: kopf.map((m) => m[1]),
      sterne: Object.fromEntries(kopf.map((m) => [m[1], m[2]])),
    };
  })());
  return seiten.get(id)!;
}

/** Formeln in Titeln lesbar machen: Listen und Schrittleiste zeigen nur Text */
const ZEICHEN: Record<string, string> = { epsilon: 'ε', varepsilon: 'ε', L: 'ℒ', P: 'P', NP: 'NP', Sigma: 'Σ', mid: '|', in: '∈', N: 'ℕ', to: '→', cdot: '·', bigO: 'O', No: 'ℕ₀', subset: '⊂', subseteq: '⊆', neq: '≠', le: '≤', ge: '≥', '{': '{', '}': '}' };
function ohneTex(t: string) {
  return t.replace(/\$([^$]*)\$/g, (_, f: string) => f.replace(/_\{?(\d)\}?/g, (_m, d) => '₀₁₂₃₄₅₆₇₈₉'[d]).replace(/\^\{?([a-z0-9*])\}?/g, (_m, c) => ({ '*': '*', n: 'ⁿ', 2: '²' })[c as string] ?? `^${c}`)
    .replace(/\\([A-Za-z]+|[{}])( ?)/g, (m, n, l) => { if (!(n in ZEICHEN)) throw new Error(`Lernreise: LaTeX-Befehl ${m} in „${t}“ in ZEICHEN ergänzen.`); return ZEICHEN[n] + l; }));
}

let geprueft: Promise<void> | undefined;
/** Jeder Abschnitt und jede Aufgabe der benutzten Seiten genau einmal, DE und EN gleich aufgebaut. */
function pruefe() {
  return (geprueft ??= (async () => {
    const fehler: string[] = [];
    const wo = new Map<string, string[]>();
    const merke = (k: string, v: string) => wo.set(k, [...(wo.get(k) ?? []), v]);
    const benutzt = new Set<string>();
    const ids = new Set<string>();
    for (const w of WOCHEN) for (const x of SCHRITTE[w]) {
      if (ids.has(x.id)) fehler.push(`ID ${x.id} doppelt`);
      ids.add(x.id);
      if ('seite' in x) benutzt.add(x.seite);
      if (x.art === 'aufgabe') merke(`${x.seite}#${x.aufgabe}`, x.id);
      if (x.art === 'lesen' || x.art === 'selbsttest') x.teile.forEach((t) => merke(`${x.seite}#${t}`, x.id));
    }
    for (const x of OHNE) x.teile.forEach((t) => merke(`${x.seite}#${t}`, 'ohne'));
    for (const p of new Set([...benutzt, ...OHNE.map((x) => x.seite)])) {
      const de = await seite(p, 'de'), en = await seite(p, 'en');
      const uebung = p.startsWith('uebungen/');
      if (!uebung && de.h2.length !== en.h2.length) fehler.push(`${p}: Deutsch hat ${de.h2.length} ##-Überschriften, Englisch ${en.h2.length}`);
      if (uebung && de.aufgaben.join() !== en.aufgaben.join()) fehler.push(`${p}: Aufgaben in Deutsch und Englisch verschieden`);
      const soll = uebung ? de.aufgaben : ['', ...de.h2].map((_, i) => String(i));
      for (const t of soll) {
        const n = wo.get(`${p}#${t}`) ?? [];
        if (n.length !== 1) fehler.push(`${p}, ${uebung ? 'Aufgabe' : 'Teil'} ${t}: ${n.length ? `mehrfach (${n.join(', ')})` : 'keiner Woche zugeordnet'}`);
        wo.delete(`${p}#${t}`);
      }
    }
    for (const [k, v] of wo) fehler.push(`${k} (${v.join(', ')}) gibt es nicht`);
    if (fehler.length) throw new Error(`Lernreise (src/lib/reise/daten.ts) passt nicht mehr zu den Inhalten:\n- ${fehler.join('\n- ')}`);
  })());
}

export async function reiseSchritte(s: Sprache): Promise<ReiseSchritt[]> {
  await pruefe();
  const tx = (de: string, en: string) => (s === 'en' ? en : de);
  const out: ReiseSchritt[] = [];
  for (const w of WOCHEN) for (const x of SCHRITTE[w]) {
    const basis = { id: x.id, w, art: x.art, min: x.min, rang: x.rang };
    const url = (p: string) => `${link(p.replace(/\/index$/, '') + '/', s)}?reise=${x.id}`;
    if (x.art === 'aufgabe') {
      const name = AUFGABEN[x.aufgabe];
      if (!name) throw new Error(`Lernreise: Aufgabe ${x.aufgabe} hat keinen Namen (AUFGABEN in daten.ts).`);
      const { [x.aufgabe]: sterne } = (await seite(x.seite, s)).sterne;
      const erwartet = x.rang === 5 ? 3 : x.rang === 1 ? 1 : 2;
      if (sterne && sterne.length !== erwartet) throw new Error(`Lernreise: Aufgabe ${x.aufgabe} hat auf der Übungsseite ${sterne.length} Sterne, in daten.ts ${erwartet}.`);
      out.push({ ...basis, titel: `${tx('Aufgabe', 'Exercise')} ${x.aufgabe}${sterne && ` ${sterne}`}: ${tx(...name)}`, url: url(x.seite), aufgabe: x.aufgabe });
    } else if (x.art === 'karten') {
      const d = decks[`../../data/lernkarten/${s === 'en' ? 'en/' : ''}${x.deck}.json`];
      if (!d) throw new Error(`Lernreise: Stapel „${x.deck}“ fehlt (${s}).`);
      const zaehler: Record<string, number> = {};
      const nr: number[] = [];
      d.karten.forEach((k, i) => {
        if (!k.abschnitt || !x.abschnitte.includes(k.abschnitt)) return;
        const n = (zaehler[k.abschnitt] = (zaehler[k.abschnitt] ?? -1) + 1);
        if (!x.ohne?.[k.abschnitt]?.includes(n)) nr.push(i);
      });
      if (!nr.length) throw new Error(`Lernreise: ${x.id} hat keine Karten.`);
      out.push({ ...basis, titel: `${tx('Lernkarten', 'Flashcards')}: ${(await Promise.all(x.abschnitte.map((a) => seite(`skript/${x.deck}/${a}`, s)))).map((p) => p.titel).join(', ')} (${nr.length})`, url: url(`lernkarten/${x.deck}`), deck: x.deck, karten: nr });
    } else if (x.art === 'leitfrage') {
      const f = pools[`../../data/pruefung/${s === 'en' ? 'en/' : ''}${x.pool}.json`]?.fragen[x.nr];
      if (!f) throw new Error(`Lernreise: Leitfrage ${x.pool}/${x.nr} fehlt (${s}).`);
      out.push({ ...basis, titel: `${tx('Leitfrage der Woche', 'Main question of the week')}: ${ohneTex(f.frage)}`, url: url('pruefung'), pool: x.pool, nr: x.nr });
    } else {
      const p = await seite(x.seite, s);
      // Beginnt der Schritt nicht am Seitenanfang, nennt der Titel die Zwischenüberschrift
      const ab = x.teile[0] === 0 || (x.seite === 'skript/einfuehrung') ? '' : p.h2[x.teile[0] - 1];
      const name = x.seite === 'skript/einfuehrung' ? p.h2[x.teile[0] - 1] : x.art === 'selbsttest' ? p.titel : ab ? `${p.titel}: ${ab}` : p.titel;
      const vor = x.art === 'beweis' ? tx('Beweise zu: ', 'Proofs on: ') : x.art === 'selbsttest' ? tx('Selbsttest: ', 'Self-test: ') : '';
      out.push({ ...basis, titel: vor + name, url: url(x.seite), teile: x.teile });
    }
  }
  return out;
}

/** Alle Leitfragen der Prüfungssimulation für die Prüfungsphase; `w` ist hier das Kapitel. */
export function leitfragen(s: Sprache): ReiseSchritt[] {
  return [3, 4, 5, 6, 7, 8, 9].flatMap((k) => {
    const f = pools[`../../data/pruefung/${s === 'en' ? 'en/' : ''}kapitel-${k}.json`];
    if (!f) throw new Error(`Lernreise: Leitfragen zu Kapitel ${k} fehlen (${s}).`);
    return f.fragen.map((x, nr) => ({ id: `pr-${k}-${nr}`, w: k, art: 'leitfrage' as const, min: 8, rang: 1 as const, titel: ohneTex(x.frage),
      url: `${link('pruefung/', s)}?reise=pr-${k}-${nr}`, pool: `kapitel-${k}`, nr }));
  });
}
