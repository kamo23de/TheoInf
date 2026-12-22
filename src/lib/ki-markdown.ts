/**
 * Kleine, sichere Darstellung der KI-Antworten: Absätze, Listen, Codeblöcke, **fett**, *kursiv*, `Code` und Formeln (KaTeX).
 * Der Text kommt von einem fremden Dienst, deshalb wird nie HTML eingesetzt: alles läuft über Textknoten.
 */
import katex from 'katex';
import { katexMacros } from '../katex-macros.mjs';

const FORMEL = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?!\s)((?:\\.|[^$\\\n])+?)(?<!\s)\$(?!\d)/;
const INLINE = new RegExp(`\`([^\`\\n]+)\`|${FORMEL.source}|\\*\\*(.+?)\\*\\*|\\*(?!\\s)([^*\\n]+?)\\*`, 's');

function formel(tex: string, displayMode: boolean) {
  const s = document.createElement(displayMode ? 'div' : 'span');
  katex.render(tex, s, { displayMode, throwOnError: false, trust: false, strict: 'ignore', maxSize: 20, maxExpand: 500, macros: { ...katexMacros } });
  return s;
}

function inline(ziel: Element, text: string) {
  let rest = text;
  for (let m = INLINE.exec(rest); m; m = INLINE.exec(rest)) {
    if (m.index) ziel.append(rest.slice(0, m.index));
    const [ganz, code, d1, d2, i1, i2, fett, kursiv] = m;
    if (code !== undefined) ziel.append(Object.assign(document.createElement('code'), { textContent: code }));
    else if (fett !== undefined || kursiv !== undefined) {
      const e = document.createElement(fett !== undefined ? 'strong' : 'em');
      inline(e, fett ?? kursiv);
      ziel.append(e);
    } else ziel.append(formel(d1 ?? d2 ?? i1 ?? i2, (d1 ?? d2) !== undefined));
    rest = rest.slice(m.index + ganz.length);
  }
  if (rest) ziel.append(rest);
}

const PUNKT = /^\s*(?:([-*•])|(\d+)[.)])\s+/;

/** Ersetzt den Inhalt von `ziel` durch den dargestellten Text. */
export function zeigeMarkdown(ziel: Element, text: string) {
  ziel.replaceChildren();
  // Codeblöcke zuerst abtrennen (ein noch offener Block während der Übertragung zählt bis zum Ende)
  text.split(/^```[^\n]*\n([\s\S]*?)(?:^```[ \t]*$|$(?![\s\S]))/m).forEach((teil, i) => {
    if (i % 2) {
      const pre = document.createElement('pre');
      pre.append(Object.assign(document.createElement('code'), { textContent: teil.replace(/\n$/, '') }));
      ziel.append(pre);
      return;
    }
    // Abgesetzte Formeln dürfen Leerzeilen enthalten: vor dem Zerlegen in Absätze zusammenziehen
    const glatt = teil.replace(/\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]/g, (f) => f.replace(/\s*\n\s*/g, ' '));
    let liste: HTMLElement | null = null, absatz: string[] = [];
    const fertig = () => {
      if (absatz.length) { const p = document.createElement('p'); inline(p, absatz.join('\n')); ziel.append(p); }
      absatz = [];
    };
    for (const z of glatt.split('\n')) {
      const m = PUNKT.exec(z);
      if (m) {
        fertig();
        const tag = m[1] ? 'UL' : 'OL';
        if (liste?.tagName !== tag) {
          liste = document.createElement(tag);
          if (m[2] && m[2] !== '1') liste.setAttribute('start', m[2]);
          ziel.append(liste);
        }
        const li = document.createElement('li');
        inline(li, z.slice(m[0].length));
        liste!.append(li);
      } else if (!z.trim()) fertig();
      else if (liste && /^\s{2,}/.test(z) && liste.lastElementChild && !absatz.length) { liste.lastElementChild.append(' '); inline(liste.lastElementChild, z.trim()); }
      else { liste = null; absatz.push(z.replace(/^#{1,6}\s+(.*)$/, '**$1**')); }
    }
    fertig();
  });
}
