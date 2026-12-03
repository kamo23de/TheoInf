// Markiert alle Links auf die ToolBox TI der Hochschule Osnabrück: Die ToolBox ist nur im Hochschulnetz
// oder per VPN erreichbar. Hinter jeden Link kommt ein kleines Schloss-Etikett „VPN“ mit Hinweis
// (Maus darüber oder antippen). Wirkt automatisch auf alle Markdown-/MDX-Seiten, auch auf künftige.
// Sprache: Seiten unter src/content/docs/en/ bekommen den englischen Hinweis.

const HOST = 'toolboxti.hs-osnabrueck.de';

const TEXT = {
  de: {
    hinweis: 'Die ToolBox TI ist nur im Netz der Hochschule Osnabrück erreichbar. Von außerhalb brauchst du eine VPN-Verbindung ins Hochschulnetz.',
    titel: 'Nur im Hochschulnetz oder per VPN erreichbar',
  },
  en: {
    hinweis: 'The ToolBox TI is only reachable from within the network of Osnabrück University of Applied Sciences. From outside, you need a VPN connection to the university network.',
    titel: 'Only reachable on the university network or via VPN',
  },
};

const istToolbox = (node) =>
  node.type === 'element' && node.tagName === 'a' && typeof node.properties?.href === 'string' && node.properties.href.includes(HOST);

const schloss = () => ({
  type: 'element',
  tagName: 'svg',
  properties: { viewBox: '0 0 16 16', width: '11', height: '11', ariaHidden: 'true', focusable: 'false' },
  children: [
    { type: 'element', tagName: 'rect', properties: { x: '3', y: '7', width: '10', height: '8', rx: '1.5', fill: 'currentColor' }, children: [] },
    { type: 'element', tagName: 'path', properties: { d: 'M5 7V5a3 3 0 0 1 6 0v2', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8' }, children: [] },
  ],
});

const etikett = (t) => ({
  type: 'element',
  tagName: 'span',
  properties: { className: ['ti-vpn'], tabIndex: 0, role: 'note', ariaLabel: t.hinweis, dataHinweis: t.hinweis, dataPagefindIgnore: '' },
  children: [schloss(), { type: 'text', value: 'VPN' }],
});

export default function rehypeToolbox() {
  return (tree, file) => {
    const pfad = String(file?.path ?? file?.history?.[0] ?? '').replace(/\\/g, '/');
    const t = pfad.includes('/content/docs/en/') ? TEXT.en : TEXT.de;
    const besuche = (node) => {
      if (!node.children) return;
      for (let i = 0; i < node.children.length; i++) {
        const kind = node.children[i];
        if (istToolbox(kind)) {
          const p = (kind.properties ??= {});
          const klassen = Array.isArray(p.className) ? p.className : p.className ? [p.className] : [];
          if (klassen.includes('ti-toolbox')) continue;
          p.className = [...klassen, 'ti-toolbox'];
          p.title = t.titel;
          node.children.splice(i + 1, 0, { type: 'text', value: ' ' }, etikett(t));
          i += 2;
        } else {
          besuche(kind);
        }
      }
    };
    besuche(tree);
  };
}
