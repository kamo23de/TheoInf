/**
 * Knopf „✦ Reflektiere mit KI“ (Stil .ti-ki in Footer.astro). Dialogfenster und Kontextleser werden erst beim Klick geladen.
 *   kiKnopf('Satz (Myhill-Nerode)', (k) => k.kontextKasten(box, 'Satz (Myhill-Nerode)'))
 */
import type { Kontext } from './ki-kontext';
import { oberflaecheImBrowser, uebersetzer } from './i18n';

type Leser = typeof import('./ki-kontext');

export async function oeffneMitKontext(kontext: (k: Leser) => Kontext, ausloeser: HTMLElement | null) {
  const [{ oeffneKi }, k] = await Promise.all([import('./ki-dialog'), import('./ki-kontext')]);
  oeffneKi(kontext(k), ausloeser);
}

export function kiKnopf(element: string, kontext: (k: Leser) => Kontext): HTMLButtonElement {
  const tx = uebersetzer(oberflaecheImBrowser());
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ti-ki not-content';
  b.innerHTML = `<span aria-hidden="true">✦ </span><span class="lang">${tx('Reflektiere mit ', 'Reflect with ')}</span>${tx('KI', 'AI')}`;
  b.setAttribute('aria-label', `${tx('Reflektiere mit KI', 'Reflect with AI')}: ${element}`);
  b.addEventListener('click', () => oeffneMitKontext(kontext, b));
  return b;
}
