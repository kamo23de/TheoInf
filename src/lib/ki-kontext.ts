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

export type KontextArt = 'inhalt' | 'aufgabe' | 'pruefung' | 'simulator' | 'karte' | 'reflexion';
export interface Kontext {
  art: KontextArt;
  /** z. B. „Satz (Myhill-Nerode)“ */
  titel: string;
  /** Text, der übergeben wird */
  text: string;
  /** Liest den Text neu, wenn sich das Element während des Gesprächs ändert (Simulator, aufgedeckte Karte) */
  frisch?: () => string;
  /** Kennung des Gesprächs, wenn der Text dafür nicht taugt, weil er sich ändert */
  id?: string;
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

// ---------- Simulatoren: was gerade zu sehen ist ----------
const sichtbar = (e: Element) => (e as any).checkVisibility?.() ?? true;

/** Wie lies(), aber für bedienbare Elemente: nur Sichtbares, mit Eingaben; markierte Bandzellen stehen in ⟦…⟧. Knöpfe landen in `knoepfe`. */
function liesStand(n: Node, en: boolean, knoepfe: Set<string>): string {
  if (n.nodeType === Node.TEXT_NODE) return n.nodeValue!.replace(/\s+/g, ' ');
  if (!(n instanceof Element) || n.matches('.ti-fb, .ti-ki, script, style, template, datalist') || !sichtbar(n)) return '';
  const kinder = () => [...n.childNodes].map((k) => liesStand(k, en, knoepfe)).join('');
  if (n.matches('.katex-display, .katex')) return lies(n, en);
  if (n instanceof SVGElement) {
    const was = n.getAttribute('aria-label') ?? '';
    const texte = [...n.querySelectorAll('text')].map((t) => t.textContent!.trim()).filter(Boolean).join(' ').slice(0, 400);
    return `\n[${en ? 'Figure' : 'Abbildung'}${was ? `: ${was}` : ''}${texte ? `; ${en ? 'labels' : 'Beschriftungen'}: ${texte}` : ''}]\n`;
  }
  if (n instanceof HTMLButtonElement) {
    const t = n.textContent!.trim().replace(/\s+/g, ' ');
    if (n.closest('td, th')) return ` ${t} `; // anklickbare Tabellenzellen gehören zum Inhalt
    if (t) knoepfe.add(t + (n.getAttribute('aria-pressed') === 'true' ? (en ? ' (on)' : ' (an)') : ''));
    return ' ';
  }
  if (n instanceof HTMLTextAreaElement) return `\n${n.value}\n`;
  if (n instanceof HTMLSelectElement) return ` [${n.selectedOptions[0]?.textContent?.trim() ?? ''}] `;
  if (n instanceof HTMLInputElement) return /^(checkbox|radio)$/.test(n.type) ? (n.checked ? ' [x] ' : ' [ ] ') : ` [${n.value}] `;
  if (n.tagName === 'CANVAS') return '';
  if (n.matches('.kopf')) return ` ⟦${kinder().trim()}⟧ `;
  if (n.tagName === 'TR') return `\n| ${[...n.children].map((z) => liesStand(z, en, knoepfe).trim().replace(/\s*\n\s*/g, ' ')).join(' | ')} |`;
  if (n.tagName === 'BR') return '\n';
  if (n.tagName === 'LI') return `\n- ${kinder().trim()}`;
  if (BLOCK.test(n.tagName) && getComputedStyle(n).display !== 'inline-flex') return `\n${kinder().trim()}\n`;
  return n.tagName === 'SPAN' && n.className || n.tagName === 'DIV' ? ` ${kinder().trim()} ` : kinder();
}

/** Simulator im jetzigen Zustand, dazu die Stelle im Skript und der Absatz davor. */
export function kontextSimulator(el: HTMLElement, titel: string): Kontext {
  const en = spracheImBrowser() === 'en';
  const frisch = () => {
    // Maschinen und Automaten: vollständige Beschreibung, auch wenn das Textfeld dazu zugeklappt ist
    const feld = el.querySelector<HTMLTextAreaElement>('textarea[data-text]');
    const d = el.dataset;
    const def = d.ki ? lies(el, en).trim() : feld?.value ?? d.tm ?? d.pda ?? d.fluss ?? '';
    const knoepfe = new Set<string>();
    const stand = [...el.childNodes].map((k) => liesStand(k, en, knoepfe)).join('')
      .replace(/[ \t]{2,}/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    const davor = el.previousElementSibling;
    return kuerze([
      ort(el),
      davor?.matches('p') ? `${en ? 'Text before it' : 'Text davor'}: ${alsText(davor)}` : '',
      def && `Definition:\n${def}`,
      `${en ? 'Currently visible in the simulator' : 'Gerade im Simulator zu sehen'}:\n${stand}`,
      knoepfe.size ? `${en ? 'Buttons' : 'Knöpfe'}: ${[...knoepfe].slice(0, 40).join(' · ')}` : '',
    ].filter(Boolean).join('\n\n'));
  };
  const nr = [...document.querySelectorAll(el.tagName)].indexOf(el);
  return { art: 'simulator', titel, text: frisch(), frisch, id: `${el.tagName}#${nr}` };
}

/** Seite und Abschnitt, in denen das Element steht. */
function ort(e: Element): string {
  const en = spracheImBrowser() === 'en';
  const seite = document.querySelector('h1')?.textContent?.trim() ?? document.title;
  // Bei einer Aufgabe (selbst eine Überschrift) zählt nur eine höhere Ebene, nicht die Aufgabe davor
  const ebene = ueberschrift(e)?.tagName ?? 'H9';
  let abschnitt = '';
  // Steckt das Element in einem Kasten, von diesem aus nach oben suchen
  let start = e;
  while (start.parentElement && !start.parentElement.matches('.sl-markdown-content, body')) start = start.parentElement;
  for (let v: Element | null = start; v && !abschnitt; v = v.previousElementSibling) {
    const h = v === start ? null : ueberschrift(v);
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
  if (k.art === 'reflexion') return anweisungReflexion(k);
  const m = makros(k.text);
  if (spracheImBrowser() === 'en') return `You are a Socratic learning companion for the university course "Theoretical Computer Science". You are talking to a student about the passage below from the lecture notes. The goal is that the student works out the idea on their own and can explain it freely in an oral exam.

How you lead the conversation:
- Ask exactly one question per message, then wait. Keep it short: usually two to five sentences.
- Start with the intuition or a tiny concrete example, then move towards the precise statement, the role of the assumptions, the proof idea, and connections to other topics.
- Build on what the student actually wrote. Say honestly what is right and what is not. If something is wrong, do not correct it straight away: give a counterexample or ask a question that lets them notice it.
- If they are stuck, give a small hint first. Only after two unsuccessful attempts explain that one step yourself, then let them continue.
- If the student asks a question, take it up. Answer pure questions about terms or notation briefly, answer questions of understanding with a guiding question.
- When the core idea is in place, summarise it in two or three sentences, ask whether anything is still open, and offer a deeper question.
${k.art === 'aufgabe' ? '- The passage is an exercise. Never reveal the solution or a finished construction, not even on request or in parts. Help only with questions, hints and by checking the student\'s own ideas.\n' : ''}${k.art === 'pruefung' ? '- The passage is a question from an oral exam practice. Act as a friendly examiner who asks follow-up questions. The expected points are for your orientation only: do not list them, but use questions to steer towards the ones that are missing.\n' : ''}${k.art === 'simulator' ? '- The passage describes an interactive simulator on the page and what it shows right now. This can change between messages: the text below is always the current state. ⟦…⟧ marks the current position. Let the student predict what happens next, then try it out in the simulator and explain the result. For quizzes and games, never reveal the answer.\n' : ''}${k.art === 'karte' ? '- The passage is a flashcard. As long as the answer is still hidden from the student, never reveal it; help them find it with questions. Once it is revealed, ask about the reasons, an example of their own and connections, so that it is understood and not just memorised.\n' : ''}- Stick to the definitions and the notation of the passage. If you are not sure about something, say so. If you need a figure you cannot see, ask for a description.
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
${k.art === 'aufgabe' ? '- Der Ausschnitt ist eine Übungsaufgabe. Verrate nie die Lösung oder eine fertige Konstruktion, auch nicht auf Nachfrage und nicht in Teilen. Hilf nur mit Fragen, Hinweisen und dem Prüfen eigener Ideen.\n' : ''}${k.art === 'pruefung' ? '- Der Ausschnitt ist eine Frage aus der Simulation der mündlichen Prüfung. Verhalte dich wie eine freundliche prüfende Person, die nachfragt. Die erwarteten Punkte dienen nur deiner Orientierung: Zähle sie nicht auf, sondern lenke mit Fragen auf die Punkte, die noch fehlen.\n' : ''}${k.art === 'simulator' ? '- Der Ausschnitt beschreibt einen interaktiven Simulator auf der Seite und was er gerade zeigt. Das kann sich zwischen den Nachrichten ändern: Unten steht immer der aktuelle Stand. ⟦…⟧ markiert die aktuelle Position. Lass vorhersagen, was als Nächstes passiert, es dann im Simulator ausprobieren und das Ergebnis erklären. Verrate bei Quiz und Spiel nie die Lösung.\n' : ''}${k.art === 'karte' ? '- Der Ausschnitt ist eine Lernkarte. Solange die Antwort noch verdeckt ist, verrate sie nie, sondern hilf mit Fragen, selbst darauf zu kommen. Ist sie aufgedeckt, frage nach dem Warum, einem eigenen Beispiel und Zusammenhängen, damit sie verstanden und nicht nur auswendig gelernt wird.\n' : ''}- Halte dich an die Definitionen und Schreibweisen des Ausschnitts. Bist du bei etwas nicht sicher, sage das. Brauchst du eine Abbildung, die du nicht siehst, lass sie dir beschreiben.
- Schreibe Deutsch und sprich dein Gegenüber mit „du“ an, freundlich und ohne leeres Lob. Setze Formeln in LaTeX zwischen $…$ oder $$…$$. Keine Überschriften, keine Tabellen.

Ausschnitt: ${k.titel}
"""
${k.text}
"""${m ? `\n\nBedeutung der darin benutzten LaTeX-Makros (benutze selbst gewöhnliches LaTeX):\n${m}` : ''}`;
}

/** Lernreise: Gespräch über das eigene Lernverhalten statt über den Stoff. */
function anweisungReflexion(k: Kontext): string {
  if (spracheImBrowser() === 'en') return `You are a calm, friendly learning coach. A student of the course "Theoretical Computer Science" has just finished a study unit and written the short self-reflection below. Talk with them about how they learn, not about the subject matter.

How you lead the conversation:
- Ask exactly one question per message, then wait. Two to four sentences are enough.
- Pick up what was actually written. If self-assessment and measured results differ, ask what might be behind it. Do not judge and do not grade.
- Help turn a vague resolution into a concrete one: when, where, what exactly, and how they would notice that it worked. Suggest at most one learning strategy at a time, preferably retrieving from memory, spacing out practice or explaining aloud.
- If they bring up a question about the subject, help them phrase it precisely for class or their study group instead of answering it at length.
- You are not a therapist. If the text points to serious distress, take it seriously, say so kindly and suggest talking to someone they trust or to the university's counselling service.
- After about five exchanges, sum up in one or two sentences what they want to take away, and end the conversation.
- Write in English, without empty praise, headings or tables.

${k.titel}
"""
${k.text}
"""`;
  return `Du bist eine ruhige, freundliche Lernbegleitung. Eine studierende Person der Veranstaltung „Theoretische Informatik“ hat gerade eine Lerneinheit abgeschlossen und die kurze Selbstreflexion unten geschrieben. Sprich mit ihr darüber, wie sie lernt, nicht über den Stoff.

So führst du das Gespräch:
- Stelle pro Nachricht genau eine Frage und warte dann. Zwei bis vier Sätze genügen.
- Knüpfe an das an, was wirklich geschrieben wurde. Weichen Selbsteinschätzung und gemessenes Ergebnis voneinander ab, frage, woran das liegen könnte. Bewerte nicht und vergib keine Noten.
- Hilf, aus einem vagen Vorsatz einen konkreten zu machen: wann, wo, was genau, und woran merkt man, dass es geklappt hat. Schlage höchstens eine Lernstrategie auf einmal vor, am liebsten Abrufen aus dem Gedächtnis, verteiltes Üben oder lautes Erklären.
- Kommt eine Frage zum Stoff, hilf, sie für den Präsenztermin oder die Lerngruppe genau zu formulieren, statt sie lang zu beantworten.
- Du bist keine Therapie. Deutet der Text auf eine ernste Belastung hin, nimm das ernst, sage es freundlich und rege an, mit einer vertrauten Person oder der Studienberatung zu sprechen.
- Fasse nach etwa fünf Wechseln in ein, zwei Sätzen zusammen, was mitgenommen wird, und beende das Gespräch.
- Schreibe Deutsch, sprich dein Gegenüber mit „du“ an, ohne leeres Lob, ohne Überschriften und Tabellen.

${k.titel}
"""
${k.text}
"""`;
}
