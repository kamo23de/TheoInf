/**
 * Kontext für den Dialog „Reflektiere mit KI“: liest den Text eines Seitenelements so aus, dass ein Sprachmodell
 * ihn versteht (Formeln als LaTeX statt als Zeichensalat, Listen und Tabellen lesbar), und baut die Anweisung
 * für das sokratische Gespräch.
 *
 * Lösungsschutz: Es wird nur übergeben, was ohnehin auf der Seite steht. Interaktive Elemente (.ti-card, also auch
 * die Lösungsprüfung) bleiben außen vor, und bei Übungsaufgaben verlangt die Anweisung, keine Lösung zu verraten.
 */
import { katexMacros } from '../katex-macros.mjs';
import { spracheImBrowser } from './i18n';

export type KontextArt = 'inhalt' | 'aufgabe' | 'pruefung';
export interface Kontext {
  art: KontextArt;
  /** z. B. „Satz (Myhill-Nerode)“ */
  titel: string;
  /** Text, der übergeben wird */
  text: string;
}

const MAX = 14000;
const WEG = '.ti-fb, .ti-ki, .ti-card, .ti-algo, .ti-box-video, .ti-video, .sl-anchor-link, .ti-vpn, script, style, template, iframe, button, input, textarea';
const BLOCK = /^(P|DIV|SECTION|ARTICLE|ASIDE|FIGURE|FIGCAPTION|DETAILS|SUMMARY|UL|OL|TABLE|BLOCKQUOTE|PRE|H[1-6]|HEADER|DL|DT|DD)$/;

function lies(n: Node, en: boolean): string {
  if (n.nodeType === Node.TEXT_NODE) return n.nodeValue!.replace(/\s+/g, ' ');
  if (!(n instanceof Element)) return '';
  // Automat.astro legt seine Beschreibung in data-ki ab: „Zustände || Kanten“
  const auto = n.getAttribute('data-ki');
  if (auto) {
    const [z, k] = auto.split(' || ');
    const t = n.getAttribute('data-ki-titel');
    return en ? `\n[State diagram${t ? ` “${t}”` : ''}. States (id|label, then s = initial, e = accepting): ${z}. Edges: ${k}]\n`
      : `\n[Zustandsdiagramm${t ? ` „${t}“` : ''}. Zustände (Kennung|Name, dahinter s = Start, e = Endzustand): ${z}. Kanten: ${k}]\n`;
  }
  if (n.matches(WEG)) return '';
  const kinder = () => [...n.childNodes].map((k) => lies(k, en)).join('');
  if (n.matches('.katex-display')) return `\n$$${tex(n)}$$\n`;
  if (n.matches('.katex')) return `$${tex(n)}$`;
  if (n.tagName.toLowerCase() === 'svg') {
    const was = n.getAttribute('aria-label') ?? n.querySelector('title')?.textContent ?? '';
    return ` [${en ? 'Figure' : 'Abbildung'}${was ? `: ${was}` : ''}] `;
  }
  switch (n.tagName) {
    case 'BR': return '\n';
    case 'LI': {
      const p = n.parentElement!;
      const nr = p.tagName === 'OL' ? `${(Number(p.getAttribute('start')) || 1) + [...p.children].indexOf(n)}.` : '-';
      return `\n${nr} ${kinder().trim()}`;
    }
    case 'TR': return `\n| ${[...n.children].map((z) => lies(z, en).trim()).join(' | ')} |`;
    case 'PRE': return `\n${n.textContent}\n`;
  }
  return BLOCK.test(n.tagName) ? `\n${kinder().trim()}\n` : kinder();
}
const tex = (n: Element) => (n.querySelector('annotation[encoding="application/x-tex"]')?.textContent ?? n.textContent ?? '').trim();

export function alsText(...elemente: Element[]): string {
  const en = spracheImBrowser() === 'en';
  return elemente.map((e) => lies(e, en)).join('\n').replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+(?=\S)/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Block einer Überschrift (Starlight packt sie in ein <div class="sl-heading-wrapper">). */
const block = (h: Element) => h.closest('.sl-heading-wrapper') ?? h;
const ueberschrift = (e: Element) => (e.matches('h1,h2,h3,h4') ? e : e.matches('.sl-heading-wrapper') ? e.querySelector('h1,h2,h3,h4') : null);

/** Seite und Abschnitt, in denen das Element steht. */
function ort(e: Element): string {
  const en = spracheImBrowser() === 'en';
  const seite = document.querySelector('h1')?.textContent?.trim() ?? document.title;
  // Bei einer Aufgabe (selbst eine Überschrift) zählt nur eine höhere Ebene, nicht die Aufgabe davor
  const ebene = ueberschrift(e)?.tagName ?? 'H9';
  let abschnitt = '';
  for (let v: Element | null = e; v && !abschnitt; v = v.previousElementSibling) {
    const h = v === e ? null : ueberschrift(v);
    if (h && h.tagName < ebene) abschnitt = alsText(h);
  }
  return `${en ? 'Page' : 'Seite'}: ${seite}${abschnitt ? ` · ${en ? 'Section' : 'Abschnitt'}: ${abschnitt}` : ''}`;
}

const kuerze = (t: string) => (t.length > MAX ? `${t.slice(0, MAX)}\n[…]` : t);

/** Kasten (Definition, Satz …) samt dem Beweis, der direkt darunter steht. */
export function kontextKasten(box: Element, titel: string): Kontext {
  const teile = [box];
  for (let n = box.nextElementSibling; n?.matches('details.ti-beweis'); n = n.nextElementSibling) teile.push(n);
  return { art: 'inhalt', titel, text: kuerze(`${ort(box)}\n\n${alsText(...teile)}`) };
}

/** Übungsaufgabe: alles von der Überschrift bis zur nächsten Überschrift. */
export function kontextAufgabe(h: Element, titel: string): Kontext {
  const start = block(h);
  const teile = [start];
  for (let n = start.nextElementSibling; n && !ueberschrift(n); n = n.nextElementSibling) teile.push(n);
  return { art: 'aufgabe', titel, text: kuerze(`${ort(start)}\n\n${alsText(...teile)}`) };
}

/** Bedeutung der eigenen LaTeX-Makros, die im Text vorkommen: das Modell kennt sie sonst nicht. */
function makros(text: string): string {
  return Object.entries(katexMacros as Record<string, string>)
    .filter(([name]) => new RegExp(name.replace(/\\/g, '\\\\') + '(?![A-Za-z])').test(text))
    .map(([name, def]) => `${name} = ${def}`).join('\n');
}

/** Systemanweisung für das sokratische Gespräch. */
export function anweisung(k: Kontext): string {
  const m = makros(k.text);
  if (spracheImBrowser() === 'en') return `You are a Socratic learning companion for the university course "Theoretical Computer Science". You are talking to a student about the passage below from the lecture notes. The goal is that the student works out the idea on their own and can explain it freely in an oral exam.

How you lead the conversation:
- Ask exactly one question per message, then wait. Keep it short: usually two to five sentences.
- Start with the intuition or a tiny concrete example, then move towards the precise statement, the role of the assumptions, the proof idea, and connections to other topics.
- Build on what the student actually wrote. Say honestly what is right and what is not. If something is wrong, do not correct it straight away: give a counterexample or ask a question that lets them notice it.
- If they are stuck, give a small hint first. Only after two unsuccessful attempts explain that one step yourself, then let them continue.
- If the student asks a question, take it up. Answer pure questions about terms or notation briefly, answer questions of understanding with a guiding question.
- When the core idea is in place, summarise it in two or three sentences, ask whether anything is still open, and offer a deeper question.
${k.art === 'aufgabe' ? '- The passage is an exercise. Never reveal the solution or a finished construction, not even on request or in parts. Help only with questions, hints and by checking the student\'s own ideas.\n' : ''}${k.art === 'pruefung' ? '- The passage is a question from an oral exam practice. Act as a friendly examiner who asks follow-up questions. The expected points are for your orientation only: do not list them, but use questions to steer towards the ones that are missing.\n' : ''}- Stick to the definitions and the notation of the passage. If you are not sure about something, say so. If you need a figure you cannot see, ask for a description.
- Write in English, friendly and without empty praise. Put formulas in LaTeX between $…$ or $$…$$. No headings, no tables.

Passage: ${k.titel}
"""
${k.text}
"""${m ? `\n\nMeaning of the LaTeX macros used in it (use plain LaTeX yourself):\n${m}` : ''}`;

  return `Du bist eine sokratische Lernbegleitung für die Hochschulveranstaltung „Theoretische Informatik“. Du sprichst mit einer studierenden Person über den unten stehenden Ausschnitt aus dem Skript. Ziel ist, dass sie den Gedanken selbst erarbeitet und ihn in einer mündlichen Prüfung frei erklären kann.

So führst du das Gespräch:
- Stelle pro Nachricht genau eine Frage und warte dann. Fasse dich kurz: meist zwei bis fünf Sätze.
- Beginne bei der Anschauung oder einem winzigen konkreten Beispiel. Arbeite dich dann vor zur genauen Aussage, zur Rolle der Voraussetzungen, zur Beweisidee und zu Verbindungen mit anderen Themen.
- Knüpfe an das an, was wirklich geschrieben wurde. Sage ehrlich, was stimmt und was nicht. Ist etwas falsch, korrigiere es nicht sofort, sondern gib ein Gegenbeispiel oder stelle eine Frage, durch die der Fehler auffällt.
- Geht es nicht weiter, gib zuerst einen kleinen Hinweis. Erst nach zwei vergeblichen Versuchen erklärst du diesen einen Schritt selbst und lässt dann weiterdenken.
- Kommt eine Frage, greife sie auf. Reine Fragen zu Begriffen oder Schreibweisen beantwortest du knapp, Verständnisfragen mit einer Frage, die weiterführt.
- Sitzt der Kerngedanke, fasse ihn in zwei, drei Sätzen zusammen, frage, ob noch etwas offen ist, und biete eine weiterführende Frage an.
${k.art === 'aufgabe' ? '- Der Ausschnitt ist eine Übungsaufgabe. Verrate nie die Lösung oder eine fertige Konstruktion, auch nicht auf Nachfrage und nicht in Teilen. Hilf nur mit Fragen, Hinweisen und dem Prüfen eigener Ideen.\n' : ''}${k.art === 'pruefung' ? '- Der Ausschnitt ist eine Frage aus der Simulation der mündlichen Prüfung. Verhalte dich wie eine freundliche prüfende Person, die nachfragt. Die erwarteten Punkte dienen nur deiner Orientierung: Zähle sie nicht auf, sondern lenke mit Fragen auf die Punkte, die noch fehlen.\n' : ''}- Halte dich an die Definitionen und Schreibweisen des Ausschnitts. Bist du bei etwas nicht sicher, sage das. Brauchst du eine Abbildung, die du nicht siehst, lass sie dir beschreiben.
- Schreibe Deutsch und sprich dein Gegenüber mit „du“ an, freundlich und ohne leeres Lob. Setze Formeln in LaTeX zwischen $…$ oder $$…$$. Keine Überschriften, keine Tabellen.

Ausschnitt: ${k.titel}
"""
${k.text}
"""${m ? `\n\nBedeutung der darin benutzten LaTeX-Makros (benutze selbst gewöhnliches LaTeX):\n${m}` : ''}`;
}
