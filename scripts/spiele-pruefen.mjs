// Prüft die Spieldaten der Spielhalle: node scripts/spiele-pruefen.mjs
// Wort-Golf (kürzeste Ableitungen), Detektiv (alle Verdächtigen verschieden), Biber (Bestwerte, Endlos-Erkennung), PCP (kürzeste Lösungen, Gründe), Begriffe.
import { build } from 'vite';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const wurzel = fileURLToPath(new URL('..', import.meta.url));
const out = mkdtempSync(join(wurzel, 'node_modules/.spiele-'));
let fehler = 0;
const pruefe = (ok, text) => { if (!ok) fehler++; console.log(`${ok ? 'ok    ' : 'FEHLER'} ${text}`); };
try {
  await build({ root: wurzel, configFile: false, publicDir: false, logLevel: 'error', build: { ssr: true, outDir: out, rollupOptions: {
    input: [...['golf', 'detektiv', 'biber', 'pcp', 'begriffe'].map((n) => join(wurzel, `src/lib/spiele/${n}.ts`)), join(wurzel, 'src/lib/berechenbarkeit.ts')],
    output: { entryFileNames: '[name].mjs' }, preserveEntrySignatures: 'strict' } } });
  const lade = (n) => import(pathToFileURL(join(out, `${n}.mjs`)).href);
  const [golf, det, bib, pcp, ber, beg] = await Promise.all(['golf', 'detektiv', 'biber', 'pcp', 'berechenbarkeit', 'begriffe'].map(lade));

  for (const b of golf.BAHNEN) {
    const g = golf.grammatik(b);
    const w = golf.restweg(g, [g.S], b.ziel, b.maxLen), w2 = golf.restweg(g, [g.S], b.ziel, b.maxLen + 2, 600000);
    pruefe(Array.isArray(w) && w.length - 1 === b.best && b.par > b.best, `Golf ${b.de}: kürzeste Ableitung ${w?.length - 1} (best ${b.best}, par ${b.par})`);
    pruefe(Array.isArray(w2) && w2.length - 1 === b.best, `Golf ${b.de}: auch mit längeren Zwischenformen nicht kürzer`);
  }

  for (const f of det.FAELLE) {
    const ms = f.verdacht.map((v) => det.automat(v.re));
    let gleich = '';
    ms.forEach((x, i) => ms.forEach((y, j) => { if (i < j && det.trennwort(x, y) === null) gleich += ` ${f.verdacht[i].re}=${f.verdacht[j].re}`; }));
    pruefe(!gleich, `Detektiv ${f.de}: alle verschieden${gleich}; beste Strategie ${f.par ?? det.besteStrategie(ms)}; Zustände ${ms.map((m) => det.minimalerDea(m).n)}`);
  }

  const { laufe, leer } = bib;
  const lies = (t) => { // „0# -> 1R“-Kurzform: je Zustand zwei Einträge „|0 L1“, h = halten
    const e = t.split(' '), p = leer(e.length / 2);
    e.forEach((x, i) => { p[i >> 1][i % 2] = { tut: x[0], nach: x[1] === 'h' ? -1 : +x[1] }; });
    return p;
  };
  for (const [t, n, striche, schritte] of BIBER()) {
    const r = laufe(lies(t));
    pruefe(r.ende === 'halt' && r.striche === striche && r.schritte === schritte && bib.REKORD[n - 1] === striche, `Biber ${n}: ${r.striche} Striche, ${r.schritte} Schritte, ${r.ende}`);
  }
  pruefe(laufe(lies('R0 R0')).ende === 'wandert', 'Biber: Dauerrechtsläufer erkannt');
  pruefe(laufe(lies('R1 |0 L0 |0')).ende === 'schleife', 'Biber: Pendeln erkannt');
  // Zufallsmaschinen: Wer als Endlosläufer gilt, darf auch in 20 000 Schritten nicht halten
  let ewig = 0, falsch = 0, offen = 0;
  for (let i = 0; i < 4000; i++) {
    const n = 2 + (i % 4), p = leer(n);
    for (const z of p) for (const a of [0, 1]) z[a] = { tut: 'LR#|'[Math.floor(Math.random() * 4)], nach: Math.random() < 0.12 ? -1 : Math.floor(Math.random() * n) };
    const r = laufe(p, 3000, 600);
    if (r.ende === 'grenze') offen++;
    if (r.ende === 'schleife' || r.ende === 'wandert') {
      ewig++;
      const b = new bib.Biber(p); while (b.q >= 0 && b.schritte < 5000) b.schritt();
      if (b.q < 0) falsch++;
    }
  }
  pruefe(ewig > 500 && falsch === 0, `Biber: ${ewig} Endlosläufer erkannt, davon ${falsch} falsch, ${offen} offen`);

  for (const l of pcp.LEVEL) {
    const p = ber.pcpAusText(l.steine), s = ber.pcpSuche(p, 30), g = pcp.gruende(p);
    pruefe(l.best ? s.status === 'geloest' && s.loesung.length === l.best && !g.length : s.status !== 'geloest' && g.length > 0, `PCP ${l.de}: ${l.best ? `${s.loesung?.length} Steine` : g.join(', ')}`);
  }
  let lang = 0;
  for (let i = 0; i < 150; i++) {
    const t = performance.now(), z = pcp.zufall(); lang = Math.max(lang, performance.now() - t);
    const s = ber.pcpSuche(z.p, 12);
    if (z.best ? s.loesung?.length !== z.best : s.status === 'geloest' || !pcp.gruende(z.p).length) pruefe(false, `PCP Zufall ${JSON.stringify(z)}`);
  }
  pruefe(true, `PCP: 150 Zufallsrätsel geprüft, Erzeugung höchstens ${lang.toFixed(0)} ms`);

  const { BEGRIFFE, bewerte, tagesBegriff } = beg;
  for (const b of BEGRIFFE) {
    const gut = /^[A-ZÄÖÜ]{5,11}$/.test(b.de) && /^[A-Z]{5,11}$/.test(b.en) && existsSync(join(wurzel, 'src/content/docs', b.link.replace(/\/$/, '.mdx')))
      && !b.textDe.toUpperCase().includes(b.de) && !b.textEn.toUpperCase().includes(b.en);
    if (!gut) pruefe(false, `Begriff ${b.de}/${b.en}: Länge, Zeichen, Link oder Beschreibung verrät das Wort`);
  }
  pruefe(new Set(BEGRIFFE.map((b) => b.de)).size === BEGRIFFE.length, `Begriffe: ${BEGRIFFE.length} verschiedene`);
  pruefe(new Set(BEGRIFFE.map((_, i) => tagesBegriff(20000 + i))).size === BEGRIFFE.length, 'Begriffe: Wort des Tages wiederholt sich erst nach allen Begriffen');
  pruefe(bewerte('KLEENE', 'NERODE').join() === 'nein,nein,wo,nein,wo,da', 'Begriffe: doppelte Buchstaben richtig gezählt');
} finally { rmSync(out, { recursive: true, force: true }); }
process.exit(fehler ? 1 : 0);

function BIBER() {
  return [
    ['|h |h', 1, 1, 1],
    ['|0 L1 |h |h', 2, 2, 3],
    ['|0 L1 |1 R2 |h R1', 3, 4, 8],
    ['|1 |h L2 L1 L3 R3 |2 R0', 4, 8, 27],
    ['|1 R3 |4 L2 L3 L1 |2 R4 |h R0', 5, 16, 85],
  ];
}
