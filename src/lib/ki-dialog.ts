/**
 * Seitenfenster „Reflektiere mit KI“: sokratischer Dialog zu einem Element der Seite.
 * Wird erst beim ersten Klick geladen (dynamischer Import in Footer.astro und Pruefungssimulation.astro).
 *
 *   const { oeffneKi } = await import('../lib/ki-dialog');
 *   oeffneKi(kontextKasten(box, 'Satz (Myhill-Nerode)'));
 *
 * Das Gespräch bleibt in diesem Tab (sessionStorage, Name absichtlich ohne „ti-“, siehe src/lib/ki.ts).
 */
import '../styles/ki.css';
import { ladeZugang, frage, anbieter, KiFehler, type Nachricht } from './ki';
import { anweisung, type Kontext } from './ki-kontext';
import { zeigeMarkdown } from './ki-markdown';
import { aendere } from './fortschritt';
import { link, oberflaecheImBrowser, spracheImBrowser, uebersetzer } from './i18n';

const sprache = oberflaecheImBrowser();
const tx = uebersetzer(sprache);
const inhaltEn = spracheImBrowser() === 'en';
const EINSTELLUNGEN = link('ki/', sprache);

const html = `
  <header class="ti-kid-kopf">
    <div><p class="ti-kid-art">✦ ${tx('Reflektiere mit KI', 'Reflect with AI')}</p><h2 data-titel tabindex="-1"></h2></div>
    <a href="${EINSTELLUNGEN}" class="ti-kid-knopf" title="${tx('KI-Zugang einstellen', 'AI access settings')}" aria-label="${tx('KI-Zugang einstellen', 'AI access settings')}">⚙</a>
    <button type="button" class="ti-kid-knopf" data-zu title="${tx('Schließen', 'Close')}" aria-label="${tx('Schließen', 'Close')}">✕</button>
  </header>
  <div class="ti-kid-mitte" data-mitte>
    <details class="ti-kid-kontext"><summary>${tx('Das wird der KI übergeben', 'This is passed to the AI')}</summary><pre data-kontext></pre></details>
    <div data-start>
      <p>${tx('Die KI erklärt dir nicht einfach alles, sondern führt dich mit Fragen zum Verständnis. Stelle eine eigene Frage oder lass die KI beginnen.',
        'The AI does not simply explain everything, it leads you to understanding with questions. Ask your own question or let the AI begin.')}</p>
      <div class="ti-kid-fehlt" data-fehlt>
        <p><strong>${tx('Noch kein KI-Zugang eingerichtet.', 'No AI access set up yet.')}</strong> ${tx('Du brauchst die Adresse eines Sprachmodells und deinen eigenen API-Key.', 'You need the address of a language model and your own API key.')}</p>
        <a class="ti-btn primary" href="${EINSTELLUNGEN}">${tx('KI-Zugang einrichten', 'Set up AI access')}</a>
      </div>
      <p class="ti-kid-klein">${tx('Ohne API-Key: Kopiere Anweisung und Kontext und füge sie in einen KI-Chat deiner Wahl ein.', 'Without an API key: copy the instructions and context and paste them into an AI chat of your choice.')}
        <button type="button" class="ti-kid-link" data-prompt>${tx('Prompt kopieren', 'Copy prompt')}</button></p>
    </div>
    <div class="ti-kid-verlauf" data-verlauf></div>
    <div class="ti-kid-fehler" data-fehler role="alert" hidden><p></p><button type="button" class="ti-btn" data-nochmal>${tx('Noch einmal versuchen', 'Try again')}</button></div>
  </div>
  <form class="ti-kid-fuss" data-form>
    <textarea rows="2" data-eingabe aria-label="${tx('Deine Nachricht an die KI', 'Your message to the AI')}"></textarea>
    <div class="ti-kid-zeile">
      <button type="submit" class="ti-btn primary" data-senden></button>
      <button type="button" class="ti-btn" data-stopp hidden>${tx('Anhalten', 'Stop')}</button>
      <span class="ti-kid-extra" data-extra hidden>
        <button type="button" class="ti-kid-link" data-kopieren>${tx('Dialog kopieren', 'Copy dialogue')}</button>
        <button type="button" class="ti-kid-link" data-neu>${tx('Neu beginnen', 'Start over')}</button>
      </span>
    </div>
    <p class="ti-kid-klein" data-hinweis></p>
    <p class="sr-only" role="status" data-status></p>
  </form>`;

class KiDialog {
  el = document.createElement('aside');
  kontext!: Kontext;
  verlauf: Nachricht[] = [];
  abbruch: AbortController | null = null;
  ausloeser: HTMLElement | null = null;

  constructor() {
    this.el.className = 'ti-kid not-content';
    this.el.setAttribute('role', 'dialog');
    this.el.hidden = true;
    this.el.innerHTML = html; // nur eigene, feste Texte
    document.body.append(this.el);
    const klick = (s: string, f: () => void) => this.q(s).addEventListener('click', f);
    klick('[data-zu]', () => this.schliesse());
    klick('[data-stopp]', () => this.abbruch?.abort());
    klick('[data-nochmal]', () => this.antworte());
    klick('[data-neu]', () => { this.abbruch?.abort(); this.verlauf = []; this.merke(); this.zeige(); this.eingabe.focus(); });
    klick('[data-prompt]', () => this.kopiere('[data-prompt]', `${anweisung(this.kontext)}\n\n${this.eingabe.value.trim() || this.auftakt()}`));
    klick('[data-kopieren]', () => this.kopiere('[data-kopieren]', `${this.kontext.titel}\n\n${this.verlauf.map((n) => `${n.role === 'user' ? tx('Ich', 'Me') : tx('KI', 'AI')}: ${n.content}`).join('\n\n')}`));
    this.q('[data-form]').addEventListener('submit', (e) => { e.preventDefault(); this.sende(); });
    this.eingabe.addEventListener('keydown', (e) => {
      // Am Rechner sendet Enter (Umschalt+Enter = neue Zeile), auf dem Handy der Knopf
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); this.sende(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.el.hidden && (this.el.contains(document.activeElement) || document.activeElement === document.body)) this.schliesse();
    });
    // Zurück von den Einstellungen (auch aus dem Seitenspeicher des Browsers): Zugang neu lesen
    window.addEventListener('pageshow', () => { if (!this.el.hidden) this.zeigeZugang(); });
    window.addEventListener('storage', () => { if (!this.el.hidden) this.zeigeZugang(); });
  }
  q(s: string) { return this.el.querySelector(s) as HTMLElement; }
  get eingabe() { return this.q('[data-eingabe]') as HTMLTextAreaElement; }
  /** Fester Schlüssel je Seite, Element und Text (die Prüfungssimulation hat viele Fragen auf einer Seite). */
  get schluessel() {
    let h = 0;
    for (const c of this.kontext.id ?? this.kontext.text) h = (h * 31 + c.charCodeAt(0)) | 0;
    return `ki-dialog-v1:${location.pathname}:${h}`;
  }
  auftakt() {
    return inhaltEn ? `I would like to think about “${this.kontext.titel}”. Start with a first question.` : `Ich möchte über „${this.kontext.titel}“ nachdenken. Beginne mit einer ersten Frage.`;
  }
  merke() {
    try {
      if (this.verlauf.length) sessionStorage.setItem(this.schluessel, JSON.stringify(this.verlauf));
      else sessionStorage.removeItem(this.schluessel);
    } catch { /* voll oder gesperrt: dann nur im Speicher */ }
  }

  oeffne(k: Kontext, ausloeser: HTMLElement | null) {
    this.abbruch?.abort();
    this.abbruch = null;
    this.kontext = k;
    this.ausloeser = ausloeser;
    this.verlauf = [];
    try { const v = JSON.parse(sessionStorage.getItem(this.schluessel) ?? '[]'); if (Array.isArray(v)) this.verlauf = v; } catch { /* neu */ }
    this.eingabe.value = '';
    this.el.hidden = false;
    this.el.setAttribute('aria-label', `${tx('Reflektiere mit KI', 'Reflect with AI')}: ${k.titel}`);
    this.q('[data-titel]').textContent = k.titel;
    this.q('[data-kontext]').textContent = k.text;
    (this.q('.ti-kid-kontext') as HTMLDetailsElement).open = false;
    this.platz(true);
    this.zeige();
    // Auf dem Handy würde der Fokus im Textfeld sofort die Tastatur über das Fenster legen
    (matchMedia('(pointer: fine)').matches && !this.eingabe.disabled ? this.eingabe : this.q('[data-titel]')).focus();
  }
  /** Macht neben dem Fenster Platz (src/styles/ki.css). Der Text bricht dabei neu um: die Stelle bleibt auf gleicher Höhe. */
  platz(offen: boolean) {
    const vorher = this.ausloeser?.getBoundingClientRect().top;
    document.documentElement.toggleAttribute('data-ti-ki-offen', offen);
    if (vorher !== undefined) window.scrollBy({ top: this.ausloeser!.getBoundingClientRect().top - vorher, behavior: 'instant' });
  }
  schliesse() {
    this.abbruch?.abort();
    this.el.hidden = true;
    this.platz(false);
    this.ausloeser?.focus({ preventScroll: true });
  }

  /** Zeichnet alles nach dem Stand von this.verlauf. */
  zeige() {
    this.q('[data-verlauf]').replaceChildren();
    this.verlauf.forEach((n, i) => { if (i || n.content !== this.auftakt()) this.blase(n.role, n.content); });
    // Wartet noch eine Nachricht auf Antwort (abgebrochen, neu geladen), lässt sie sich erneut senden
    this.fehler(!this.abbruch && this.verlauf.at(-1)?.role === 'user' ? tx('Auf deine letzte Nachricht fehlt noch die Antwort.', 'Your last message has not been answered yet.') : '');
    this.zeigeZugang();
    this.runter();
  }
  zeigeZugang() {
    const z = ladeZugang(), laeuft = !!this.abbruch, begonnen = this.verlauf.length > 0;
    this.q('[data-start]').hidden = begonnen;
    this.q('[data-fehlt]').hidden = !!z;
    this.q('[data-extra]').hidden = !begonnen || laeuft;
    this.q('[data-stopp]').hidden = !laeuft;
    const senden = this.q('[data-senden]') as HTMLButtonElement;
    senden.hidden = laeuft;
    senden.disabled = !z;
    senden.textContent = begonnen ? tx('Senden', 'Send') : tx('Dialog starten', 'Start dialogue');
    this.eingabe.placeholder = begonnen ? tx('Deine Antwort …', 'Your answer …') : tx('Deine Frage (oder leer lassen, dann beginnt die KI)', 'Your question (or leave empty and the AI begins)');
    this.q('[data-hinweis]').textContent = z
      ? tx(`Geht direkt von deinem Browser an ${anbieter(z)} (${z.modell}). KI-Antworten können falsch sein, im Zweifel gilt das Skript.`,
        `Goes directly from your browser to ${anbieter(z)} (${z.modell}). AI answers can be wrong; if in doubt, trust the lecture notes.`)
      : '';
  }
  blase(rolle: Nachricht['role'], text: string) {
    const b = document.createElement('div');
    b.className = `ti-kid-blase ${rolle === 'user' ? 'ich' : 'ki'}`;
    zeigeMarkdown(b, text);
    this.q('[data-verlauf]').append(b);
    return b;
  }
  fehler(text: string) {
    const f = this.q('[data-fehler]');
    f.hidden = !text;
    f.querySelector('p')!.textContent = text;
  }
  runter() { const m = this.q('[data-mitte]'); m.scrollTop = m.scrollHeight; }

  sende() {
    if (this.abbruch || !ladeZugang()) return;
    const eigen = this.eingabe.value.trim();
    if (!eigen && this.verlauf.length) return;
    const offen = this.verlauf.at(-1);
    // Folgt eine neue Nachricht auf eine unbeantwortete, werden beide zusammengefasst (Rollen müssen sich abwechseln)
    if (offen?.role === 'user') offen.content += `\n\n${eigen}`;
    else this.verlauf.push({ role: 'user', content: eigen || this.auftakt() });
    this.eingabe.value = '';
    this.merke();
    // Eigene Beiträge zählen als vertieftes Lernen
    if (eigen) aendere((s) => { const k = `${location.pathname}#ki:${this.kontext.titel}`; s.elemente[k] = (s.elemente[k] ?? 0) + 1; });
    this.antworte();
  }

  async antworte() {
    const z = ladeZugang();
    if (!z) { this.zeigeZugang(); return; }
    // Simulator weitergeklickt, Karte aufgedeckt? Dann den aktuellen Stand übergeben
    if (this.kontext.frisch) { this.kontext.text = this.kontext.frisch(); this.q('[data-kontext]').textContent = this.kontext.text; }
    const verlauf = this.verlauf, abbruch = new AbortController();
    this.abbruch = abbruch;
    this.q('[data-status]').textContent = '';
    this.zeige();
    const blase = this.blase('assistant', '');
    blase.classList.add('wartet');
    blase.textContent = tx('Die KI denkt nach …', 'The AI is thinking …');
    this.runter();
    let text = '', geplant = false, fehler = '';
    const male = () => {
      geplant = false;
      if (this.abbruch !== abbruch || !text) return;
      const m = this.q('[data-mitte]'), unten = m.scrollHeight - m.scrollTop - m.clientHeight < 60;
      blase.classList.remove('wartet');
      zeigeMarkdown(blase, text);
      if (unten) this.runter(); // nur mitlaufen, wenn man nicht gerade weiter oben liest
    };
    try {
      text = await frage(z, anweisung(this.kontext), verlauf, (t) => { text = t; if (!geplant) { geplant = true; requestAnimationFrame(male); } }, abbruch.signal);
    } catch (e) {
      if (!abbruch.signal.aborted) {
        text = '';
        fehler = e instanceof KiFehler ? e.message : tx('Das hat nicht geklappt.', 'That did not work.');
      }
    }
    // Inzwischen anderer Dialog oder neu begonnen? Dann gehört die Antwort nicht mehr hierher.
    if (this.abbruch !== abbruch) return;
    this.abbruch = null;
    if (this.verlauf !== verlauf) { this.zeige(); return; }
    // Angehalten: der bisherige Text bleibt als Antwort stehen
    if (text.trim()) { verlauf.push({ role: 'assistant', content: text.trim() }); this.merke(); }
    const m = this.q('[data-mitte]'), oben = m.scrollTop, unten = m.scrollHeight - oben - m.clientHeight < 60;
    this.zeige();
    if (!unten) m.scrollTop = oben;
    if (fehler) { this.fehler(fehler); this.runter(); }
    // Der gedrückte Knopf (Anhalten, Noch einmal) ist jetzt weg: Fokus zurück ins Textfeld
    if (document.activeElement === document.body && matchMedia('(pointer: fine)').matches) this.eingabe.focus();
    this.q('[data-status]').textContent = fehler ? '' : tx('Antwort der KI ist da.', 'The AI has answered.');
  }

  async kopiere(knopf: string, text: string) {
    const b = this.q(knopf), vorher = b.textContent;
    try { await navigator.clipboard.writeText(text); b.textContent = tx('Kopiert ✓', 'Copied ✓'); }
    catch { b.textContent = tx('Kopieren nicht möglich', 'Copying not possible'); }
    setTimeout(() => (b.textContent = vorher), 2000);
  }
}

let dialog: KiDialog | null = null;
export function oeffneKi(k: Kontext, ausloeser: HTMLElement | null = null) {
  dialog ??= new KiDialog();
  dialog.oeffne(k, ausloeser);
}
