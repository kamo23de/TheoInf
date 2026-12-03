/**
 * Zweisprachigkeit (Deutsch = Standard unter /TheoInf/…, Englisch unter /TheoInf/en/…).
 *
 * Server (in .astro):   const tx = uebersetzer(spracheVon(Astro));   tx('Prüfen', 'Check')
 * Browser (in <script>): const tx = uebersetzer(spracheImBrowser()); tx('Prüfen', 'Check')
 *
 * Inhalt und Oberfläche können sich unterscheiden: Auf /en/-Seiten ohne englische Fassung zeigt Starlight den deutschen
 * Inhalt (Rückfallseite). Dann sind Bausteine im Inhalt deutsch (spracheVon / spracheImBrowser), Kopf- und Fußzeile
 * aber englisch (oberflaecheVon / oberflaecheImBrowser).
 */
export type Sprache = 'de' | 'en';
export const SPRACHEN: Sprache[] = ['de', 'en'];

const BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');

/**
 * Sprache des Inhalts auf dem Server (für alles, was im Seiteninhalt steht: Kästen, Simulatoren, Abgabe …).
 * Auf englischen Seiten, die noch auf den deutschen Inhalt zurückfallen, ist das Deutsch, damit Text und Bausteine zusammenpassen.
 */
export function spracheVon(astro: { locals: any; url: URL }): Sprache {
  if (astro.locals?.starlightRoute?.isFallback) return 'de';
  return oberflaecheVon(astro);
}

/** Sprache der Oberfläche (Kopfzeile, Fußzeile, Fortschritt): immer die Sprache der Adresse, wie bei Starlight selbst. */
export function oberflaecheVon(astro: { locals: any; url: URL }): Sprache {
  const loc = astro.locals?.starlightRoute?.locale;
  if (loc === 'en') return 'en';
  if (loc === undefined && spracheAusPfad(astro.url.pathname) === 'en') return 'en';
  return 'de';
}

export function spracheAusPfad(pfad: string): Sprache {
  const rest = pfad.startsWith(BASE) ? pfad.slice(BASE.length) : pfad;
  return /^\/en(\/|$)/.test(rest) ? 'en' : 'de';
}

/** Sprache des Inhalts im Browser (Rückfallseiten: Deutsch, markiert durch data-ti-rueckfall am <html>, siehe Suche.astro). */
export function spracheImBrowser(): Sprache {
  if (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-ti-rueckfall')) return 'de';
  return oberflaecheImBrowser();
}

/** Sprache der Oberfläche im Browser: Sprache der Adresse. */
export function oberflaecheImBrowser(): Sprache {
  return typeof location === 'undefined' ? 'de' : spracheAusPfad(location.pathname);
}

/** Liefert tx(de, en): gibt je nach Sprache den deutschen oder englischen Text zurück. */
export function uebersetzer(s: Sprache) {
  return <T = string>(de: T, en: T): T => (s === 'en' ? en : de);
}

/** Präfix für Links innerhalb der Seite: '' (Deutsch) oder '/en' (Englisch), ohne Basis. */
export const sprachPraefix = (s: Sprache) => (s === 'en' ? '/en' : '');

/** Absoluter Link mit Basis und Sprachpräfix, z. B. link('skript/', 'en') → /TheoInf/en/skript/ */
export function link(pfad: string, s: Sprache): string {
  return `${BASE}${sprachPraefix(s)}/${pfad.replace(/^\//, '')}`;
}

/** Pfad derselben Seite in der anderen Sprache. */
export function andereSprache(pfad: string, ziel: Sprache): string {
  const rest = pfad.startsWith(BASE) ? pfad.slice(BASE.length) : pfad;
  const ohne = rest.replace(/^\/en(?=\/|$)/, '') || '/';
  return BASE + (ziel === 'en' ? '/en' + (ohne === '/' ? '/' : ohne) : ohne);
}

/** Zahlformat je Sprache */
export const zahlFormat = (n: number, s: Sprache) => n.toLocaleString(s === 'en' ? 'en-GB' : 'de-DE');

/**
 * Kurzform für Code, der nur im Browser läuft (z. B. Prüfmeldungen in src/lib/abgabe.ts):
 * tl('Richtig', 'Correct') liefert den Text in der Sprache der aktuellen Seite.
 */
export const tl = <T = string>(de: T, en: T): T => (spracheImBrowser() === 'en' ? en : de);
