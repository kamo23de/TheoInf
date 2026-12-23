/**
 * Lernreise: verteilt die Schritte einer Woche auf die Trainingstage. Reine Funktionen ohne Browser-Zugriff
 * (Test: node scripts/reise-pruefen.mjs).
 *
 * 1. Auswahl: nach Rang (siehe daten.ts), solange das Wochenbudget reicht. Je Einheit gehen 10 Minuten
 *    für Ankommen und Reflexion ab.
 * 2. Verteilung: in der Reihenfolge der Etappe, Tag für Tag. Passt es nicht, fällt der Schritt mit dem höchsten Rang weg.
 * Was nicht passt, steht in `offen` und wird auf der Etappenseite als „Wenn du noch Zeit hast“ gezeigt.
 */
export interface Schritt { id: string; min: number; rang: number }
/** Wochentag (1 = Montag … 7 = Sonntag) → Minuten */
export type Tage = Record<string, number>;
export interface Einheit { id: string; w: number; d: string; min: number; s: string[]; fertig?: number }

/** Minuten je Einheit für Ankommen und Reflexion */
export const RAHMEN = 10;
/** So viel darf eine Einheit über der eingestellten Zeit liegen, bevor ein Schritt auf den nächsten Tag rutscht */
const LUFT = 5;

// ---------- Datum als 'JJJJ-MM-TT' ohne Zeitzonenfallen ----------
const zahl = (d: string) => { const [j, m, t] = d.split('-').map(Number); return Date.UTC(j, m - 1, t); };
export const plusTage = (d: string, n: number) => new Date(zahl(d) + n * 864e5).toISOString().slice(0, 10);
export const wochentag = (d: string) => ((new Date(zahl(d)).getUTCDay() + 6) % 7) + 1;
export const heute = (jetzt = new Date()) =>
  `${jetzt.getFullYear()}-${String(jetzt.getMonth() + 1).padStart(2, '0')}-${String(jetzt.getDate()).padStart(2, '0')}`;
export const naechsterMontag = (d: string) => plusTage(d, 8 - wochentag(d));

/** Trainingstage in den sieben Tagen ab `start` */
export function termine(start: string, tage: Tage): { d: string; min: number }[] {
  const out = [];
  for (let i = 0; i < 7; i++) { const d = plusTage(start, i), min = tage[wochentag(d)] ?? 0; if (min > 0) out.push({ d, min }); }
  return out;
}

const summe = (l: { min: number }[]) => l.reduce((a, b) => a + b.min, 0);

/** Verteilt der Reihe nach; null, wenn der letzte Tag überläuft. */
function packen<T extends Schritt>(liste: T[], faecher: number[]): T[][] | null {
  const out: T[][] = faecher.map(() => []);
  let tag = 0, voll = 0;
  for (const s of liste) {
    while (voll > 0 && voll + s.min > faecher[tag] + LUFT) { tag++; voll = 0; if (tag >= faecher.length) return null; }
    // ein einzelner Schritt, der länger ist als der Tag, bekommt einen Tag für sich, wenn kein größerer mehr kommt
    while (voll === 0 && s.min > faecher[tag] + LUFT && faecher.slice(tag + 1).some((f) => f > faecher[tag])) { tag++; }
    out[tag].push(s); voll += s.min;
  }
  return out;
}

export function planeWoche<T extends Schritt>(schritte: T[], tage: { d: string; min: number }[]): { tage: { d: string; min: number; s: T[] }[]; offen: T[] } {
  if (!tage.length) return { tage: [], offen: [...schritte] };
  const faecher = tage.map((t) => Math.max(10, t.min - RAHMEN));
  const budget = faecher.reduce((a, b) => a + b, 0);
  // Auswahl nach Rang; innerhalb eines Rangs in der Reihenfolge der Etappe
  const gewaehlt = new Set<T>();
  let belegt = 0;
  for (const s of schritte.map((s, i) => ({ s, i })).sort((a, b) => a.s.rang - b.s.rang || a.i - b.i).map((x) => x.s)) {
    if (belegt + s.min <= budget + LUFT) { gewaehlt.add(s); belegt += s.min; }
  }
  let liste = schritte.filter((s) => gewaehlt.has(s));
  let faecherVoll = packen(liste, faecher);
  while (!faecherVoll) {
    // Zerstückelung: der Schritt mit dem höchsten Rang (bei Gleichstand der späteste) wandert nach `offen`
    let weg = 0;
    liste.forEach((s, i) => { if (s.rang >= liste[weg].rang) weg = i; });
    liste = liste.filter((_, i) => i !== weg);
    faecherVoll = packen(liste, faecher);
  }
  const drin = new Set(liste);
  return {
    tage: tage.map((t, i) => ({ ...t, s: faecherVoll![i] })).filter((t) => t.s.length),
    offen: schritte.filter((s) => !drin.has(s)),
  };
}

/**
 * Plant alle Wochen. Abgeschlossene Einheiten bleiben, wie sie sind; erledigte Schritte werden nicht noch einmal verteilt.
 * Eine angefangene Woche nutzt nur noch ihre restlichen Tage. Ginge dabei Kernstoff verloren, dauert sie ab heute (`ab`)
 * so lange wie nötig, höchstens sieben Tage, und alle folgenden rücken nach.
 */
export function planeReise(
  wochen: { w: number; s: Schritt[] }[], start: string, tage: Tage, ab: string,
  bisher: Einheit[] = [], erledigt: Record<string, number> = {},
): Einheit[] {
  const out: Einheit[] = [];
  let zeiger = start;
  let nr = Math.max(0, ...bisher.map((e) => Number(e.id.slice(1)) || 0));
  const belegt = new Set(bisher.filter((e) => e.fertig).map((e) => e.d));
  for (const { w, s } of wochen) {
    const fertig = bisher.filter((e) => e.w === w && e.fertig);
    out.push(...fertig);
    // Woche komplett abgeschlossen: nichts neu verteilen
    if (fertig.length && !bisher.some((e) => e.w === w && !e.fertig)) { zeiger = plusTage(zeiger, 7); continue; }
    const drin = new Set(fertig.flatMap((e) => e.s));
    const rest = s.filter((x) => !drin.has(x.id) && !erledigt[x.id]);
    const frei = (von: string) => planeWoche(rest, termine(von, tage).filter((t) => t.d >= ab && !belegt.has(t.d)));
    const kernOffen = (p: { offen: Schritt[] }) => p.offen.filter((x) => x.rang < 2).length;
    let plan = frei(zeiger), ende = plusTage(zeiger, 7);
    if (zeiger < ab) {
      const lang = frei(ab);
      if (kernOffen(lang) < kernOffen(plan)) { plan = lang; ende = plusTage(lang.tage.at(-1)!.d, 1); }
    }
    for (const t of plan.tage) out.push({ id: `e${++nr}`, w, d: t.d, min: t.min, s: t.s.map((x) => x.id) });
    zeiger = ende;
  }
  return out;
}

// ---------- Umplanen: ändert nur offene Einheiten ----------
const nachDatum = (l: Einheit[]) => [...l].sort((a, b) => a.w - b.w || a.d.localeCompare(b.d));

/** Nächste Einheit einen Tag später (frühestens morgen); nur wo es eng wird, rutschen die folgenden mit. */
export function verschiebe(l: Einheit[], ab: string): Einheit[] {
  const offen = nachDatum(l.filter((e) => !e.fertig));
  let letzter = '';
  const neu = new Map(offen.map((e, i) => {
    const d = i === 0 ? plusTage(e.d < ab ? ab : e.d, 1) : e.d <= letzter ? plusTage(letzter, 1) : e.d;
    letzter = d;
    return [e.id, d];
  }));
  return l.map((e) => (neu.has(e.id) ? { ...e, d: neu.get(e.id)! } : e));
}

/** Alle offenen Einheiten um ganze Wochen nach hinten, so dass die nächsten sieben Tage frei sind (bei Verzug mehr als eine). */
export function ruhewoche(l: Einheit[], ab: string): { einheiten: Einheit[]; tage: number } {
  const erste = nachDatum(l.filter((e) => !e.fertig))[0];
  let tage = 7;
  if (erste) while (plusTage(erste.d, tage) < plusTage(ab, 7)) tage += 7;
  return { einheiten: l.map((e) => (e.fertig ? e : { ...e, d: plusTage(e.d, tage) })), tage };
}

/** Offene Einheiten einer Woche behalten nur Kernschritte und schon Erledigtes; leere fallen weg. */
export function nurKern(l: Einheit[], w: number, kern: Set<string>, erledigt: Record<string, number>): Einheit[] {
  return l.map((e) => (e.w === w && !e.fertig ? { ...e, s: e.s.filter((id) => kern.has(id) || erledigt[id]) } : e)).filter((e) => e.s.length);
}

export const minuten = summe;
