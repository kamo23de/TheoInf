/**
 * Spielhalle: gemeinsamer Spielstand (Bestwerte, Sterne, Abzeichen) aller Lernspiele.
 *
 * Alles bleibt in localStorage (ti-spielhalle-v1), nichts wird übertragen. Weil der Schlüssel mit „ti-“ beginnt,
 * wandert der Stand beim Übertragen des Lernstands (Seite „Als App nutzen“) automatisch mit.
 *
 * Neues Spiel ergänzen: Eintrag in SPIELE, Seite unter spielhalle/, Baustein in src/components/spielhalle/,
 * am Ende eines Levels melde(…) aufrufen; Abzeichen in ABZEICHEN.
 */
import { tl } from './i18n';
import { meldeErgebnis } from './fortschritt';

export type SpielId = 'golf' | 'detektiv' | 'tuersteher' | 'stapler' | 'biber' | 'halten' | 'pcp' | 'duell' | 'knacker';
export interface Spiel { id: SpielId; pfad: string; kapitel: number | string; level: number; de: string; en: string; textDe: string; textEn: string }

export const SPIELE: Spiel[] = [
  { id: 'golf', pfad: 'spielhalle/wort-golf/', kapitel: 3, level: 9, de: 'Wort-Golf', en: 'Word golf',
    textDe: 'Leite das Zielwort mit so wenigen Schritten wie möglich ab. Neun Bahnen, neun Grammatiken.',
    textEn: 'Derive the target word in as few steps as possible. Nine holes, nine grammars.' },
  { id: 'detektiv', pfad: 'spielhalle/automaten-detektiv/', kapitel: 4, level: 10, de: 'Automaten-Detektiv', en: 'Automaton detective',
    textDe: 'Ein Automat verbirgt sich. Teste Wörter, sammle Spuren und überführe seine Sprache.',
    textEn: 'An automaton is hiding. Test words, collect clues and identify its language.' },
  { id: 'tuersteher', pfad: 'spielhalle/tuersteher/', kapitel: 4, level: 9, de: 'Türsteher', en: 'Bouncer',
    textDe: 'Du stehst an der Tür des Automaten. Wer darf hinein, wer nicht? Die Schlange wartet nicht gern.',
    textEn: 'You guard the door of the automaton. Who may enter, who may not? The queue does not like waiting.' },
  { id: 'stapler', pfad: 'spielhalle/keller-stapler/', kapitel: 5, level: 8, de: 'Keller-Stapler', en: 'Stack driver',
    textDe: 'Steuere den Keller selbst: Bringe jedes Wort durch den Kellerautomaten, oder erkenne, dass es keinen Weg gibt.',
    textEn: 'Operate the stack yourself: get every word through the pushdown automaton, or realise that there is no way.' },
  { id: 'biber', pfad: 'spielhalle/fleissiger-biber/', kapitel: 6, level: 5, de: 'Fleißiger Biber', en: 'Busy beaver',
    textDe: 'Baue eine winzige Turing-Maschine, die möglichst viele Striche schreibt und trotzdem anhält.',
    textEn: 'Build a tiny Turing machine that writes as many strokes as possible and still halts.' },
  { id: 'halten', pfad: 'spielhalle/haelt-sie/', kapitel: 8, level: 8, de: 'Hält sie oder hält sie nicht?', en: 'Will it halt?',
    textDe: 'Hält die Turing-Maschine an, dreht sie sich im Kreis oder wandert sie davon? Gib deinen Tipp ab.',
    textEn: 'Does the Turing machine halt, go round in circles or wander off? Place your bet.' },
  { id: 'pcp', pfad: 'spielhalle/pcp-domino/', kapitel: 8, level: 12, de: 'PCP-Domino', en: 'PCP dominoes',
    textDe: 'Oben und unten soll dasselbe Wort stehen. Oder ist das Rätsel unlösbar? Dann beweise es.',
    textEn: 'Top and bottom must read the same word. Or is the puzzle unsolvable? Then prove it.' },
  { id: 'duell', pfad: 'spielhalle/du-gegen-den-algorithmus/', kapitel: 9, level: 9, de: 'Du gegen den Algorithmus', en: 'You versus the algorithm',
    textDe: 'Rundreisen, Landkarten, Lastwagen: Löse schwere Probleme von Hand, während der Rechner alles durchprobiert.',
    textEn: 'Round trips, maps, trucks: solve hard problems by hand while the computer tries everything.' },
  { id: 'knacker', pfad: 'spielhalle/begriffsknacker/', kapitel: '2–9', level: 8, de: 'Begriffsknacker', en: 'Term cracker',
    textDe: 'Errate das Fachwort in sechs Versuchen. Mit Wort des Tages und kurzer Erklärung zu jedem Begriff.',
    textEn: 'Guess the technical term in six attempts. With a word of the day and a short explanation of every term.' },
];

export interface Abzeichen { id: string; bild: string; de: string; en: string; wieDe: string; wieEn: string; spiel?: SpielId }
export const ABZEICHEN: Abzeichen[] = [
  { id: 'start', bild: '🪙', de: 'Münze eingeworfen', en: 'Coin inserted', wieDe: 'Schaffe dein erstes Level.', wieEn: 'Complete your first level.' },
  { id: 'rundgang', bild: '🎟️', de: 'Rundgang', en: 'Grand tour', wieDe: 'Schaffe in jedem Spiel mindestens ein Level.', wieEn: 'Complete at least one level in every game.' },
  { id: 'golf-platz', bild: '⛳', de: 'Platzreife', en: 'Course finished', spiel: 'golf', wieDe: 'Spiele alle neun Bahnen zu Ende.', wieEn: 'Finish all nine holes.' },
  { id: 'golf-par', bild: '🐦', de: 'Unter Par', en: 'Under par', spiel: 'golf', wieDe: 'Bleibe über alle neun Bahnen zusammen unter Par.', wieEn: 'Stay under par over all nine holes together.' },
  { id: 'det-scharf', bild: '🔍', de: 'Scharfsinn', en: 'Sharp mind', spiel: 'detektiv', wieDe: 'Löse einen Fall mit drei Sternen.', wieEn: 'Solve a case with three stars.' },
  { id: 'det-meister', bild: '🕵️', de: 'Meisterdetektiv', en: 'Master detective', spiel: 'detektiv', wieDe: 'Löse einen Meisterfall ganz ohne Verdächtigenliste.', wieEn: 'Solve a master case without any list of suspects.' },
  { id: 'tue-weste', bild: '🕶️', de: 'Weiße Weste', en: 'Clean record', spiel: 'tuersteher', wieDe: 'Beende eine Schicht unter Zeitdruck ohne einen Fehler.', wieEn: 'Finish a shift against the clock without a mistake.' },
  { id: 'tue-serie', bild: '🌙', de: 'Lange Nacht', en: 'Long night', spiel: 'tuersteher', wieDe: 'Entscheide im Endlosmodus bei 25 Gästen hintereinander richtig.', wieEn: 'Judge 25 guests in a row correctly in endless mode.' },
  { id: 'sta-schein', bild: '🏗️', de: 'Staplerschein', en: 'Forklift licence', spiel: 'stapler', wieDe: 'Schaffe alle acht Aufträge.', wieEn: 'Complete all eight jobs.' },
  { id: 'sta-blick', bild: '🔮', de: 'Vorausschauend', en: 'Thinking ahead', spiel: 'stapler', wieDe: 'Erkenne ab Auftrag 3 ein Wort ohne Weg, ohne einen einzigen Schritt zu fahren.', wieEn: 'From job 3 on, spot a word without a way before making a single step.' },
  { id: 'bib-vier', bild: '🦫', de: 'Biberbau', en: 'Beaver lodge', spiel: 'biber', wieDe: 'Schreibe mit drei Zuständen 4 Striche und halte an.', wieEn: 'Write 4 strokes with three states and halt.' },
  { id: 'bib-lang', bild: '🐢', de: 'Langer Atem', en: 'Long haul', spiel: 'biber', wieDe: 'Baue eine Maschine, die erst nach mindestens 25 Schritten hält.', wieEn: 'Build a machine that halts only after at least 25 steps.' },
  { id: 'bib-ewig', bild: '♾️', de: 'Ewigläufer', en: 'Runs forever', spiel: 'biber', wieDe: 'Baue eine Maschine, die nachweislich nie anhält.', wieEn: 'Build a machine that provably never halts.' },
  { id: 'hal-orakel', bild: '🧿', de: 'Orakel', en: 'Oracle', spiel: 'halten', wieDe: 'Tippe in einer Runde fünfmal richtig, ohne Probelauf.', wieEn: 'Get all five bets of a round right without a trial run.' },
  { id: 'hal-offen', bild: '🤷', de: 'Ehrlich ratlos', en: 'Honestly clueless', spiel: 'halten', wieDe: 'Erkenne ein Programm, bei dem niemand weiß, ob es hält.', wieEn: 'Spot a program of which nobody knows whether it halts.' },
  { id: 'pcp-nein', bild: '🚫', de: 'Unmöglich!', en: 'Impossible!', spiel: 'pcp', wieDe: 'Begründe richtig, warum ein Rätsel unlösbar ist.', wieEn: 'Give a correct reason why a puzzle is unsolvable.' },
  { id: 'pcp-serie', bild: '🔥', de: 'Fünferserie', en: 'Five in a row', spiel: 'pcp', wieDe: 'Löse im Endlosmodus fünf Rätsel hintereinander ohne Fehler.', wieEn: 'Solve five puzzles in a row without a mistake in endless mode.' },
  { id: 'due-sieg', bild: '🥇', de: 'Mensch vor Maschine', en: 'Human beats machine', spiel: 'duell', wieDe: 'Sei bei Duell 2, 3 oder 4 schneller fertig als der Rechner.', wieEn: 'Finish duel 2, 3 or 4 before the computer does.' },
  { id: 'due-tour', bild: '🧭', de: 'Goldene Route', en: 'Golden route', spiel: 'duell', wieDe: 'Finde die kürzeste Rundreise durch dreizehn Städte.', wieEn: 'Find the shortest round trip through thirteen cities.' },
  { id: 'kna-blitz', bild: '⚡', de: 'Geistesblitz', en: 'Flash of genius', spiel: 'knacker', wieDe: 'Knacke einen Begriff in höchstens zwei Versuchen.', wieEn: 'Crack a term in at most two attempts.' },
  { id: 'kna-lexikon', bild: '📖', de: 'Wandelndes Lexikon', en: 'Walking dictionary', spiel: 'knacker', wieDe: 'Knacke 25 verschiedene Begriffe.', wieEn: 'Crack 25 different terms.' },
  { id: 'alles', bild: '🏆', de: 'Highscore', en: 'High score', wieDe: 'Hole in einem Spiel in jedem Level drei Sterne.', wieEn: 'Get three stars on every level of one game.' },
];

export interface LevelStand { s: number; w: number }
export interface Stand { lv: Record<string, LevelStand>; ab: Record<string, number>; z: Record<string, number> }
const KEY = 'ti-spielhalle-v1';
export const EREIGNIS = 'ti-spielhalle';
let notfall: Stand | null = null;

export function lese(): Stand {
  if (notfall) return notfall;
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (s && typeof s === 'object') return { lv: s.lv ?? {}, ab: s.ab ?? {}, z: s.z ?? {} };
  } catch { /* gesperrt oder beschädigt */ }
  return { lv: {}, ab: {}, z: {} };
}
function schreibe(s: Stand) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { notfall = s; }
  window.dispatchEvent(new CustomEvent(EREIGNIS));
}
export function zuruecksetzen() { notfall = null; try { localStorage.removeItem(KEY); localStorage.removeItem('ti-spielhalle-knacker-v1'); } catch { /* egal */ } window.dispatchEvent(new CustomEvent(EREIGNIS)); }

export const levelStand = (spiel: SpielId, level: number): LevelStand | undefined => lese().lv[`${spiel}:${level}`];
export const sterneSumme = (spiel: SpielId, s = lese()) => {
  const g = SPIELE.find((x) => x.id === spiel)!;
  let n = 0; for (let i = 0; i < g.level; i++) n += s.lv[`${spiel}:${i}`]?.s ?? 0;
  return n;
};
export const geschafft = (spiel: SpielId, s = lese()) => {
  const g = SPIELE.find((x) => x.id === spiel)!;
  let n = 0; for (let i = 0; i < g.level; i++) if (s.lv[`${spiel}:${i}`]) n++;
  return n;
};

/**
 * Level geschafft: sterne 1–3, wert = Zahl für die Bestenliste (Schritte, Tests, Striche).
 * kleiner = true: ein kleinerer Wert ist besser. Liefert true, wenn der Bestwert verbessert wurde.
 */
export function melde(spiel: SpielId, level: number, sterne: number, wert: number, kleiner = true): boolean {
  const s = lese(), k = `${spiel}:${level}`, alt = s.lv[k];
  const besser = !alt || (kleiner ? wert < alt.w : wert > alt.w);
  s.lv[k] = { s: Math.max(alt?.s ?? 0, sterne), w: besser ? wert : alt.w };
  const neu = pruefeAutomatisch(s);
  schreibe(s);
  neu.forEach(toast);
  meldeErgebnis('spielhalle', k, sterne / 3);
  return besser;
}

/** Höchstwert merken, z. B. längste Serie. */
export function rekord(name: string, wert: number): number {
  const s = lese();
  if (wert > (s.z[name] ?? 0)) { s.z[name] = wert; schreibe(s); }
  return s.z[name] ?? 0;
}

function pruefeAutomatisch(s: Stand): string[] {
  const neu: string[] = [];
  const gib = (id: string, ok: boolean) => { if (ok && !s.ab[id]) { s.ab[id] = Date.now(); neu.push(id); } };
  gib('start', Object.keys(s.lv).length > 0);
  gib('rundgang', SPIELE.every((g) => geschafft(g.id, s) > 0));
  gib('golf-platz', geschafft('golf', s) === 9);
  gib('sta-schein', geschafft('stapler', s) === 8);
  gib('alles', SPIELE.some((g) => sterneSumme(g.id, s) === 3 * g.level));
  return neu;
}

export function vergib(id: string) {
  const s = lese();
  if (s.ab[id]) return;
  s.ab[id] = Date.now(); schreibe(s); toast(id);
}

/* ---------- Kleine Oberflächenhelfer für alle Spiele ---------- */
export const sterneHtml = (n: number) => `<span class="sh-sterne" role="img" aria-label="${tl(`${n} von 3 Sternen`, `${n} of 3 stars`)}">${'★'.repeat(n)}<span class="leer">${'★'.repeat(3 - n)}</span></span>`;

function toast(id: string) {
  const a = ABZEICHEN.find((x) => x.id === id);
  if (!a) return;
  let box = document.querySelector('.sh-toasts') as HTMLElement | null;
  if (!box) { box = document.createElement('div'); box.className = 'sh-toasts not-content'; box.setAttribute('role', 'status'); document.body.append(box); }
  const t = document.createElement('div');
  t.className = 'sh-toast';
  t.innerHTML = `<span class="bild" aria-hidden="true">${a.bild}</span><span><small>${tl('Neues Abzeichen', 'New badge')}</small><strong>${tl(a.de, a.en)}</strong></span>`;
  box.append(t);
  setTimeout(() => t.remove(), 5500);
}

/**
 * Taktgeber für Spiele mit Uhr: ruft f(dt in Sekunden) in jedem Bild auf. Im Hintergrund-Tab steht die Uhr,
 * weil lange Pausen höchstens als eine Viertelsekunde zählen. Rückgabe: Stopp-Funktion.
 */
export function takt(f: (dt: number) => void): () => void {
  let vor = performance.now(), an = true;
  const bild = (t: number) => { if (!an) return; const dt = Math.min(.25, Math.max(0, (t - vor) / 1000)); vor = t; f(dt); if (an) requestAnimationFrame(bild); };
  requestAnimationFrame(bild);
  return () => { an = false; };
}

/** Nach „Weiter“ am Ende eines langen Ergebnisses: Spielanfang wieder ins Bild holen, falls er oben hinausgescrollt ist. */
export function nachOben(el: HTMLElement) { if (el.getBoundingClientRect().top < 60) el.scrollIntoView({ block: 'start' }); }

/** Levelauswahl: Knöpfe 1…n mit Sternen, optional ein Zusatzknopf (Endlosmodus). */
export function levelLeiste(el: HTMLElement, spiel: SpielId, namen: string[], aktiv: number, wahl: (i: number) => void, extra?: { zeichen: string; name: string; zahl: number }, zeichen = namen.map((_, i) => String(i + 1))) {
  const s = lese();
  el.classList.add('sh-level');
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', tl('Level wählen', 'Choose a level'));
  const knopf = (i: number, z: string, name: string) => {
    const st = s.lv[`${spiel}:${i}`]?.s ?? 0;
    const b = document.createElement('button');
    b.type = 'button'; b.title = name; b.dataset.level = String(i);
    b.setAttribute('aria-label', `${name}${i < namen.length ? `, ${tl(`${st} von 3 Sternen`, `${st} of 3 stars`)}` : ''}`);
    if (i === aktiv) b.setAttribute('aria-current', 'true');
    if (st) b.classList.add('fertig');
    b.innerHTML = `<span>${z}</span>${i < namen.length ? `<small aria-hidden="true">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></small>` : `<small aria-hidden="true">${extra!.zahl}</small>`}`;
    b.addEventListener('click', () => wahl(i));
    return b;
  };
  const hatte = el.contains(document.activeElement);
  el.replaceChildren(...namen.map((n, i) => knopf(i, zeichen[i], n)), ...(extra ? [knopf(namen.length, extra.zeichen, extra.name)] : []));
  if (hatte) (el.querySelector('[aria-current]') as HTMLElement | null)?.focus();
}

/** Startlevel: ?level=3 in der Adresse, sonst das erste noch nicht geschaffte. */
export function startLevel(spiel: SpielId, anzahl: number): number {
  const p = Number(new URLSearchParams(location.search).get('level'));
  if (Number.isInteger(p) && p >= 1 && p <= anzahl) return p - 1;
  const s = lese();
  for (let i = 0; i < anzahl; i++) if (!s.lv[`${spiel}:${i}`]) return i;
  return 0;
}
