// Web-App (PWA): erzeugt nach dem Build den Service Worker dist/sw.js und die Liste dist/offline.json
// (alle Seiten je Sprache und alle Dateien, die für die Offline-Nutzung gebraucht werden).
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

function dateien(dir, basis = dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) dateien(p, basis, out);
    else out.push(relative(basis, p).split('\\').join('/'));
  }
  return out;
}

export default function webApp() {
  let base = '/';
  return {
    name: 'ti-web-app',
    hooks: {
      'astro:config:done': ({ config }) => { base = config.base.endsWith('/') ? config.base : config.base + '/'; },
      'astro:build:done': ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const alle = dateien(dist);
        const url = (f) => base + f;
        const seite = (f) => url(f.replace(/index\.html$/, ''));
        const html = alle.filter((f) => f.endsWith('index.html') && f !== '404.html');
        const seiten = {
          de: html.filter((f) => !f.startsWith('en/')).map(seite),
          en: html.filter((f) => f.startsWith('en/')).map(seite),
        };
        // _astro: CSS, JS, Schriften (Namen enthalten einen Hash, ändern sich also bei jeder inhaltlichen Änderung)
        const assets = alle.filter((f) => f.startsWith('_astro/')).map(url);
        const suche = alle.filter((f) => f.startsWith('pagefind/')).map(url);
        const app = ['manifest.webmanifest', 'favicon.svg', ...alle.filter((f) => f.startsWith('icons/'))].map(url);
        // Version = Hash über alle Dateinamen und Seiten-Inhalte: ändert sich nur, wenn sich wirklich etwas ändert
        const h = createHash('sha256');
        for (const f of alle.sort()) { h.update(f); if (f.endsWith('.html')) h.update(readFileSync(join(dist, f))); }
        const version = h.digest('hex').slice(0, 12);
        writeFileSync(join(dist, 'offline.json'), JSON.stringify({ version, seiten, assets, suche, app }));
        const vorlage = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
        const vorab = [base, base + 'en/', base + '404.html', ...app, ...assets];
        writeFileSync(join(dist, 'sw.js'), vorlage.replace('__VERSION__', version).replace('__BASE__', base).replace("'__VORAB__'", JSON.stringify(vorab)));
        logger.info(`Service Worker ${version}: ${seiten.de.length}+${seiten.en.length} Seiten, ${assets.length} Assets vorab`);
      },
    },
  };
}
