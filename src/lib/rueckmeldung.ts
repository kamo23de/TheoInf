/**
 * Rückmeldung ohne GitHub-Konto: Dialogfenster, das nur seinen eigenen Inhalt an einen kleinen Weiterleitungsdienst schickt.
 * Der Dienst legt daraus ein Issue in einem privaten Repository an (Code und Anleitung: github.com/kamo23de/iui_planung, feedback-worker/).
 * Er ist derselbe wie für Personalplanung, Raumplanung und Fakultätsmanagement; der Betreff beginnt hier mit „TheoInf“.
 * Wird erst beim ersten Klick auf ✎ geladen (Footer.astro).
 */
import '../styles/rueckmeldung.css';
import { oberflaecheImBrowser, spracheImBrowser, uebersetzer } from './i18n';

const DIENST = 'https://iui-feedback.kmorisse.workers.dev';
const tx = uebersetzer(oberflaecheImBrowser());

/** Grenzen und Kategorien (fehler, verbesserung, allgemein) gibt der Dienst vor. */
const GRENZEN = { min: 10, max: 4000, betreff: 100, name: 100 };
const ARTEN = {
  fehler: { kategorie: 'fehler', betreff: 'Fehler', name: tx('⚠ Fehler', '⚠ Mistake'), hilfe: tx('Was ist falsch? Was müsste stattdessen dort stehen, falls du es weißt?', 'What is wrong? What should it say instead, if you know?') },
  undeutlich: { kategorie: 'allgemein', betreff: 'Undeutlich', name: tx('❓ Undeutlich', '❓ Unclear'), hilfe: tx('Welche Stelle ist unklar? Was hast du bisher verstanden?', 'Which part is unclear? What have you understood so far?') },
  vorschlag: { kategorie: 'verbesserung', betreff: 'Vorschlag', name: tx('💡 Vorschlag', '💡 Suggestion'), hilfe: tx('Was würde dir beim Lernen helfen?', 'What would help you learn?') },
  frage: { kategorie: 'allgemein', betreff: 'Frage', name: tx('✋ Frage', '✋ Question'), hilfe: tx('Was möchtest du wissen?', 'What would you like to know?') },
} as const;
type Art = keyof typeof ARTEN;

const html = `
  <form class="ti-rm-form" data-form novalidate>
    <header><div><p class="ti-rm-klein">✎ ${tx('Rückmeldung zu', 'Feedback on')}</p><h2 id="ti-rm-titel" data-element></h2></div>
      <button type="button" class="ti-rm-zu" data-zu aria-label="${tx('Schließen', 'Close')}">✕</button></header>
    <p>${tx('Deine Rückmeldung ist nicht öffentlich und ohne Namen anonym. Du brauchst kein Konto.', 'Your feedback is not public, and anonymous unless you enter a name. You do not need an account.')}</p>
    <fieldset><legend>${tx('Worum geht es?', 'What is it about?')}</legend>
      ${Object.entries(ARTEN).map(([k, a]) => `<label><input type="radio" name="art" value="${k}"><span>${a.name}</span></label>`).join('')}</fieldset>
    <label class="ti-rm-feld"><span>${tx('Deine Nachricht', 'Your message')}</span>
      <textarea name="text" rows="6" maxlength="${GRENZEN.max}" required></textarea></label>
    <label class="ti-rm-feld"><span>${tx('Name (freiwillig, nur wenn du eine Antwort möchtest)', 'Name (optional, only if you would like a reply)')}</span>
      <input name="name" maxlength="${GRENZEN.name}" autocomplete="off"></label>
    <input class="ti-rm-falle" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label class="ti-rm-haken"><input type="checkbox" name="technik"> <span>${tx('Browser und Bildschirmgröße mitsenden (hilft bei Darstellungsfehlern)', 'Include browser and screen size (helps with display problems)')}</span></label>
    <details class="ti-rm-klein"><summary>${tx('Was wird übertragen?', 'What is sent?')}</summary>
      <ul data-inhalt></ul>
      <p>${tx('Dein Lernstand wird nicht übertragen. Den Versand übernimmt ein Dienst bei Cloudflare. Er sieht technisch bedingt deine IP-Adresse, gibt sie aber nicht weiter.',
        'Your learning progress is not sent. Delivery is handled by a service hosted at Cloudflare. For technical reasons it sees your IP address, but does not pass it on.')}</p></details>
    <p class="ti-rm-status" data-status role="status"></p>
    <div class="ti-rm-knoepfe"><button type="submit" class="ti-btn primary" data-senden>${tx('Senden', 'Send')}</button>
      <button type="button" class="ti-btn" data-kopieren hidden>${tx('Text kopieren', 'Copy text')}</button></div>
  </form>
  <div class="ti-rm-form" data-danke hidden>
    <h2 tabindex="-1">${tx('Danke für deine Rückmeldung!', 'Thank you for your feedback!')}</h2>
    <p>${tx('Sie ist angekommen.', 'It has arrived.')}</p>
    <div class="ti-rm-knoepfe"><button type="button" class="ti-btn primary" data-zu>${tx('Schließen', 'Close')}</button></div>
  </div>`;

let dlg: HTMLDialogElement | null = null;
let element = '';
let sendet = false;
const q = <T extends HTMLElement = HTMLElement>(s: string) => dlg!.querySelector(s) as T;
const form = () => q<HTMLFormElement>('[data-form]');
const wert = (n: string) => String(new FormData(form()).get(n) ?? '').trim();
const seite = () => location.origin + location.pathname; // ohne Suchteil und Anker
const technik = () => ({ browser: navigator.userAgent, screen: `${innerWidth} × ${innerHeight}` });
const status = (t: string) => { q('[data-status]').textContent = t; };

/** Genau das, was gesendet wird. website ist ein Lockfeld für Bots und bleibt bei Menschen leer. */
function anfrage() {
  const a = ARTEN[wert('art') as Art];
  return {
    category: a.kategorie,
    title: `TheoInf · ${a.betreff}${spracheImBrowser() === 'en' ? ' [EN]' : ''} · ${element}`.slice(0, GRENZEN.betreff),
    text: wert('text'),
    name: wert('name'),
    website: wert('website'),
    context: { view: `${element} (${seite()})`, ...(wert('technik') ? technik() : {}) },
  };
}

function aktualisiere() {
  q<HTMLTextAreaElement>('textarea').placeholder = ARTEN[wert('art') as Art].hilfe;
  const t = technik();
  const punkte = [tx('Art, Nachricht und, falls angegeben, dein Name', 'Kind, message and your name if you enter one'), `${tx('Stelle', 'Place')}: ${element}`, `${tx('Seite', 'Page')}: ${seite()}`,
    ...(wert('technik') ? [`Browser: ${t.browser}`, `${tx('Bildschirm', 'Screen')}: ${t.screen}`] : [])];
  q('[data-inhalt]').replaceChildren(...punkte.map((p) => Object.assign(document.createElement('li'), { textContent: p })));
}

function meldung(code: number) {
  if (code === 429) return tx('Gerade kommen zu viele Rückmeldungen aus deinem Netz. Bitte versuche es in einigen Minuten noch einmal.', 'Too many messages are coming from your network right now. Please try again in a few minutes.');
  return tx('Der Rückmelde-Dienst hat die Nachricht nicht angenommen. Bitte versuche es später noch einmal.', 'The feedback service did not accept the message. Please try again later.');
}

async function sende() {
  if (sendet) return;
  if (wert('text').length < GRENZEN.min) {
    status(tx(`Bitte schreibe mindestens ${GRENZEN.min} Zeichen.`, `Please write at least ${GRENZEN.min} characters.`));
    q('textarea').focus();
    return;
  }
  sendet = true;
  const knopf = q<HTMLButtonElement>('[data-senden]');
  knopf.disabled = true;
  status(tx('Wird gesendet …', 'Sending …'));
  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), 15000);
  let fehler = '';
  try {
    // text/plain: einfache Anfrage ohne Vorabprüfung durch den Browser; der Dienst liest JSON
    const res = await fetch(DIENST, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(anfrage()), signal: abbruch.signal });
    const antwort = await res.json().catch(() => ({}));
    if (!res.ok || !antwort.ok) fehler = meldung(res.status);
  } catch {
    fehler = tx('Keine Verbindung zum Rückmelde-Dienst. Bitte prüfe deine Internetverbindung und versuche es noch einmal.', 'No connection to the feedback service. Please check your internet connection and try again.');
  }
  clearTimeout(uhr);
  sendet = false;
  knopf.disabled = false;
  status(fehler);
  q('[data-kopieren]').hidden = !fehler;
  if (fehler) return;
  form().reset();
  form().hidden = true;
  q('[data-danke]').hidden = false;
  q('[data-danke] h2').focus();
}

function baue() {
  dlg = document.createElement('dialog');
  dlg.className = 'ti-rm not-content';
  dlg.setAttribute('aria-labelledby', 'ti-rm-titel');
  dlg.innerHTML = html; // nur eigene, feste Texte
  document.body.append(dlg);
  dlg.querySelectorAll('[data-zu]').forEach((b) => b.addEventListener('click', () => dlg!.close()));
  form().addEventListener('submit', (e) => { e.preventDefault(); sende(); });
  form().addEventListener('change', aktualisiere);
  q('textarea').addEventListener('input', () => { if (!sendet) status(''); });
  q('[data-kopieren]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(wert('text')); status(tx('Text kopiert.', 'Text copied.')); } catch { q<HTMLTextAreaElement>('textarea').select(); }
  });
}

/** Öffnet den Dialog. Ein nicht gesendeter Text bleibt beim Schließen erhalten, solange die Seite offen ist. */
export function oeffneRueckmeldung(zu: string) {
  if (!dlg) baue();
  if (!sendet) {
    element = zu;
    form().hidden = false;
    q('[data-danke]').hidden = true;
    q('[data-kopieren]').hidden = true;
    status('');
    if (!wert('art')) q<HTMLInputElement>('[value="fehler"]').checked = true;
    q('[data-element]').textContent = element;
    aktualisiere();
  }
  dlg!.showModal();
  if (matchMedia('(pointer: fine)').matches) q('textarea').focus();
}
