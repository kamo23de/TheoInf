/** Lernreise: gemeinsame Helfer der Seiten unter /lernreise/ (nur im Browser). */
import { link, spracheImBrowser, tl } from '../i18n';
import type { ReiseSchritt } from './aufloesen';
import { schreibeAktiv, type AktivSchritt, type Stand } from './stand';

export interface Daten { schritte: ReiseSchritt[]; etappen: { nr: number; name: string; frage: string }[] }
/** Wird von Rahmen.astro in die Seite geschrieben */
export const daten = (): Daten => JSON.parse(document.querySelector('#ti-reise-daten')!.textContent!);

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const seite = (p = '') => link(`lernreise/${p}`, spracheImBrowser());
export const datum = (d: string) =>
  new Intl.DateTimeFormat(tl('de-DE', 'en-GB'), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
/** 1 = Montag; der 4. Januar 2027 ist einer */
export const wochentagName = (n: number) =>
  new Intl.DateTimeFormat(tl('de-DE', 'en-GB'), { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2027, 0, 3 + n)));
export const dauer = (min: number) => (min < 60 ? `${min} min` : `${(min / 60).toLocaleString(tl('de-DE', 'en-GB'), { maximumFractionDigits: 1 })} h`);

export const stufe = (rang: number) => (rang < 2 ? tl('Kern', 'Core') : rang < 5 ? tl('Vertiefung', 'In depth') : tl('Gipfel', 'Summit'));
export const phase = (s: ReiseSchritt) =>
  s.art === 'lesen' || s.art === 'beweis' ? tl('Erkunden', 'Explore') : s.art === 'karten' || s.art === 'leitfrage' ? tl('Festigen', 'Consolidate') : tl('Anwenden', 'Apply');

export function schrittZeile(s: AktivSchritt, st: Stand | null, art = phase(s)) {
  const fertig = st?.erledigt[s.id];
  return `<li class="${fertig ? 'fertig' : ''}"><a href="${esc(st ? s.url : s.url.split('?')[0])}" data-schritt="${esc(s.id)}">
    <span class="haken" aria-hidden="true">${fertig ? '✓' : ''}</span>
    <span class="was"><small>${esc(art)}</small>${esc(s.titel)}${fertig ? `<span class="sr-only"> (${tl('erledigt', 'done')})</span>` : ''}</span>
    <span class="min">${s.min} min</span></a></li>`;
}

/** Einzelne Schritte außerhalb einer Einheit: der Klick legt fest, dass die Schrittleiste danach hierher zurückführt. */
export function einzelneSchritte(el: HTMLElement, w: number, schritte: ReiseSchritt[]) {
  el.addEventListener('click', (ev) => {
    const id = (ev.target as Element).closest<HTMLElement>('[data-schritt]')?.dataset.schritt;
    const s = schritte.find((x) => x.id === id);
    if (s) schreibeAktiv({ e: '', w, nr: 0, url: location.pathname, schritte: [s] });
  });
}

/** Was die Seite zu diesen Schritten festgehalten hat */
export function messung(st: Stand, ids: string[]) {
  const aufgaben = { ja: 0, teils: 0, nein: 0 }, karten = { ja: 0, alle: 0 }, fragen = { ja: 0, alle: 0 };
  const werte: number[] = [];
  let sek = 0;
  for (const id of ids) {
    sek += st.zeit[id] ?? 0;
    const e = Object.entries(st.erg[id] ?? {});
    if (!e.length) continue;
    if (id.startsWith('a-')) {
      const teile = e.filter(([k]) => k !== 'selbst').map(([, v]) => v);
      const w = st.erg[id].selbst ?? teile.reduce((a, b) => a + b, 0) / teile.length;
      aufgaben[w >= 1 ? 'ja' : w > 0 ? 'teils' : 'nein']++;
      werte.push(w);
      continue;
    }
    for (const [k, v] of e) {
      const topf = k.startsWith('lernkarten:') ? karten : fragen;
      topf.alle++; if (v >= 1) topf.ja++;
      werte.push(v);
    }
  }
  return { aufgaben, karten, fragen, min: Math.round(sek / 60), anteil: werte.length ? werte.reduce((a, b) => a + b, 0) / werte.length : null };
}

/** Dasselbe als Satz für die Reflexion */
export function messtext(st: Stand, ids: string[]) {
  const m = messung(st, ids), t: string[] = [], a = m.aufgaben, alle = a.ja + a.teils + a.nein;
  if (alle) t.push(tl(`${a.ja} von ${alle} bearbeiteten Aufgaben gelöst${a.teils ? `, ${a.teils} teilweise` : ''}`, `${a.ja} of ${alle} attempted exercises solved${a.teils ? `, ${a.teils} partly` : ''}`));
  if (m.karten.alle) t.push(tl(`${m.karten.ja} von ${m.karten.alle} Lernkarten gewusst`, `${m.karten.ja} of ${m.karten.alle} flashcards known`));
  if (m.fragen.alle) t.push(tl(`${m.fragen.ja} von ${m.fragen.alle} Fragen sicher beantwortet`, `${m.fragen.ja} of ${m.fragen.alle} questions answered confidently`));
  if (m.min) t.push(tl(`${m.min} Minuten aktiv`, `${m.min} active minutes`));
  return { m, text: t.join(' · ') };
}
