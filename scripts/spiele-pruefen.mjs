// Prüft die Spieldaten der Spielhalle: node scripts/spiele-pruefen.mjs
// Wort-Golf (kürzeste Ableitungen), Detektiv (alle Verdächtigen verschieden), Biber (Bestwerte, Endlos-Erkennung), PCP (kürzeste Lösungen, Gründe), Begriffe,
// Türsteher (Gästelisten), Keller-Stapler (Wörter), Hält sie? (Verhalten der Maschinen und Programme), Duell (Instanzen).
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
    input: [...['golf', 'detektiv', 'biber', 'pcp', 'begriffe', 'tuersteher', 'stapler', 'halten', 'duell'].map((n) => join(wurzel, `src/lib/spiele/${n}.ts`)), join(wurzel, 'src/lib/berechenbarkeit.ts'), join(wurzel, 'src/lib/keller.ts'), join(wurzel, 'src/lib/komplexitaet.ts')],
    output: { entryFileNames: '[name].mjs' }, preserveEntrySignatures: 'strict' } } });
  const lade = (n) => import(pathToFileURL(join(out, `${n}.mjs`)).href);
  const [golf, det, bib, pcp, ber, beg, tue, sta, hal, due, kel, kom] = await Promise.all(['golf', 'detektiv', 'biber', 'pcp', 'berechenbarkeit', 'begriffe', 'tuersteher', 'stapler', 'halten', 'duell', 'keller', 'komplexitaet'].map(lade));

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

  for (const s of tue.SCHICHTEN) {
    const t = tue.tuer(s, '');
    let min = 99, max = 0, doppelt = 0, wegFalsch = 0;
    for (let i = 0; i < 200; i++) {
      const g = tue.gaeste(t.darf, tue.GAESTE, s.maxLen), ja = g.filter(t.darf).length;
      min = Math.min(min, ja); max = Math.max(max, ja); if (new Set(g).size < g.length) doppelt++;
      if (s.art !== 'nea') for (const w of g) if (t.ms.every((m) => m.final.has(tue.weg(m, w).at(-1))) !== t.darf(w)) wegFalsch++;
    }
    pruefe(min >= 0 && max > 0 && !doppelt && !wegFalsch, `Türsteher ${s.de}: ${min} bis ${max} von ${tue.GAESTE} erlaubt`);
  }
  pruefe(Array.from({ length: 60 }, (_, i) => tue.zufallsTuer(3 + (i % 3), '')).every((t) => tue.gaeste(t.darf, 6, 6).length === 6), 'Türsteher: 60 Zufallsautomaten');

  for (const a of sta.AUFTRAEGE) {
    const M = kel.lies(a.pda), geht = (w) => kel.suche(M, w);
    const falsch = [...a.ja.filter((w) => !geht(w).akzeptiert), ...a.nein.filter((w) => geht(w).akzeptiert || geht(w).abgebrochen)];
    pruefe(!falsch.length && M.leer && a.ja.length >= 3 && a.nein.length >= 2, `Stapler ${a.de}: ${a.ja.length} + ${a.nein.length} Wörter ${falsch.length ? 'falsch: ' + falsch : ''}`);
    const vergleich = SPRACHEN()[a.en];
    const zeichen = [...new Set(a.ja.join(''))].sort();
    let w = [''], abweichung = '';
    for (let n = 1; n <= 7; n++) { w = w.flatMap((x) => zeichen.map((c) => x + c)); for (const x of w) if (!!geht(x).akzeptiert !== vergleich(x)) abweichung ||= x; }
    pruefe(!abweichung, `Stapler ${a.de}: Sprachbeschreibung stimmt bis Länge 7 ${abweichung}`);
  }

  for (const r of hal.RUNDEN) {
    const zahl = {}; let schlecht = 0, t0 = performance.now(), n = 0, lang = 0;
    for (let i = 0; i < 60; i++) {
      const t = performance.now(), fs = hal.fragen(r); lang = Math.max(lang, performance.now() - t);
      if (fs.length !== hal.FRAGEN) schlecht++;
      for (const f of fs) {
        n++; zahl[f.antwort] = (zahl[f.antwort] ?? 0) + 1;
        if (f.art !== 'tm') continue;
        const b = new bib.Biber(f.p, f.eingabe); while (b.q >= 0 && b.schritte < 20000) if (!b.schritt()) break;
        if ((b.q < 0) !== (f.antwort === 'halt') || (f.antwort === 'halt' && b.schritte !== f.erg.schritte)) schlecht++;
      }
    }
    pruefe(!schlecht, `Halten ${r.de}: ${n} Fragen, ${JSON.stringify(zahl)}, höchstens ${lang.toFixed(0)} ms`);
  }
  for (const [id, f] of Object.entries(PROGRAMME())) {
    const p = [...hal.LEICHTE, ...hal.BERUEHMTE].find((x) => x.id === id), n = f();
    pruefe(p.antwort === 'halt' ? n > 0 : n === 0, `Halten ${id}: ${p.antwort}, ${n ? `hält nach ${n}` : 'hält nicht im geprüften Bereich'}`);
  }

  for (const d of due.DUELLE) {
    let lang = 0, schlecht = 0, von = Infinity, bis = 0;
    for (let i = 0; i < 25; i++) {
      const t = performance.now(), x = due.instanz(d); lang = Math.max(lang, performance.now() - t);
      von = Math.min(von, x.bis); bis = Math.max(bis, x.bis);
      if (d.art === 'tsp') { if (new Set(x.beste).size !== d.n) schlecht++; if (d.n === 8) { let m = Infinity; for (const r of kom.alleRundreisen(8)) m = Math.min(m, kom.tourLaenge(x.punkte, r)); if (Math.abs(m - x.laenge) > 1e-6) schlecht++; } }
      if (d.art === 'wache' && due.ersteWache(d.n, x.kanten, x.k - 1)) schlecht++;
      if (x.bis > x.gesamt) schlecht++;
    }
    pruefe(!schlecht, `Duell ${d.de}: fertig nach ${(von / due.TEMPO).toFixed(0)} bis ${(bis / due.TEMPO).toFixed(0)} s, Erzeugung höchstens ${lang.toFixed(0)} ms`);
  }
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

/** Unabhängige Beschreibung der Sprachen des Keller-Staplers */
function SPRACHEN() {
  const z = (w, c) => [...w].filter((x) => x === c).length, pal = (w) => w === [...w].reverse().join('');
  const memo = new Map();
  const g = (regeln) => { const f = (w) => { const k = regeln.name + w; if (memo.has(k)) return memo.get(k); const r = regeln(w, f); memo.set(k, r); return r; }; return f; };
  const teile = (w) => Array.from({ length: Math.max(0, w.length - 1) }, (_, i) => [w.slice(0, i + 1), w.slice(i + 1)]);
  return {
    'First shift': (w) => /^a+b+$/.test(w) && z(w, 'a') === z(w, 'b'),
    'Two kinds of crates': (w) => /^a+b+c+d+$/.test(w) && z(w, 'a') === z(w, 'd') && z(w, 'b') === z(w, 'c'),
    'One minus, two meanings': g(function minus(w, f) { return w === 'x' || (w[0] === '-' && w.length > 1 && (f(w.slice(1)) || teile(w.slice(1)).some(([u, v]) => f(u) && f(v)))); }),
    'Which c is the middle?': (w) => w.length % 2 === 1 && w[(w.length - 1) / 2] === 'c',
    'Mirror goods': (w) => w.length > 0 && w.length % 2 === 0 && pal(w),
    'Whose else is it?': g(function sonst(w, f) { return w === 'x' || (w[0] === 'i' && w.length > 1 && (f(w.slice(1)) || [...w].some((c, i) => c === 'e' && i > 1 && i < w.length - 1 && f(w.slice(1, i)) && f(w.slice(i + 1))))); }),
    'Either or': (w) => /^a+b*c*$/.test(w) && (z(w, 'a') === z(w, 'b') || z(w, 'a') === z(w, 'c')),
    'Masterpiece: the late palindrome': (w) => { for (let n = 4; n <= w.length; n += 2) if (pal(w.slice(-n))) return true; return false; },
  };
}

/** Die Programme aus „Hält sie?“ nachgerechnet: Zahl der Durchläufe bis zum Halten, 0 = im geprüften Bereich nicht gehalten */
function PROGRAMME() {
  const N = 5000;
  const lauf = (x, weiter, tu, max = N) => { let n = 0; while (weiter(x)) { if (++n > max) return 0; x = tu(x); } return Math.max(n, 1); };
  const prim = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  const teiler = (n) => { let s = 1; for (let i = 2; i * i <= n; i++) if (n % i === 0) s += i + (i * i < n ? n / i : 0); return s; };
  const wurzel = (n) => { let x = BigInt(Math.floor(Math.sqrt(Number(n)))) || 1n; if (x > 10n ** 15n || Number(n) === Infinity) x = 1n << BigInt(Math.ceil(n.toString(2).length / 2)); for (;;) { const y = (x + n / x) / 2n; if (y === x || y === x + 1n || y === x - 1n) { for (const c of [y - 1n, y, y + 1n, x - 1n, x + 1n]) if (c * c === n) return true; return false; } x = y; } };
  return {
    minus3: () => lauf(10, (x) => x !== 0, (x) => x - 3), plus2: () => lauf(7, (x) => x % 2 === 1, (x) => x + 2), doppelt: () => lauf(1, (x) => x < 1e6, (x) => 2 * x),
    dreieck100: () => lauf([0, 0], ([s]) => s !== 100, ([s, n]) => [s + n + 1, n + 1]), dreieck120: () => lauf([0, 0], ([s]) => s !== 120, ([s, n]) => [s + n + 1, n + 1]),
    ziffer1: () => lauf(3n, (x) => x % 10n !== 1n, (x) => 3n * x, 500), ziffer0: () => lauf(2n, (x) => x % 10n !== 0n, (x) => 2n * x, 500),
    halb1: () => lauf(1000, (x) => x > 1, (x) => (x % 2 ? x + 1 : x / 2)), halb3: () => lauf(9, (x) => x > 1, (x) => (x % 2 ? x + 3 : x / 2)),
    fib: () => lauf([1n, 1n], ([, b]) => b % 10n !== 0n, ([a, b]) => [b, a + b], 500), zeno: () => lauf([0n, 1n], ([s, q]) => s < q, ([s, q]) => [2n * s + 1n, 2n * q], 500),
    collatz27: () => lauf(27, (x) => x !== 1, (x) => (x % 2 ? 3 * x + 1 : x / 2)), euler: () => lauf(0, (n) => prim(n * n + n + 41), (n) => n + 1),
    fuenfte: () => (27n ** 5n + 84n ** 5n + 110n ** 5n + 133n ** 5n === 144n ** 5n ? 1 : 0),
    harmonisch: () => { const n = Math.exp(100 - 0.5772156649015329); return n > 1.5e43 && n < 1.52e43 ? 1 : 0; },
    fermat: () => { for (let c = 1; c < 400; c++) for (let a = 1; a < c; a++) { const b = Math.round(Math.cbrt(c ** 3 - a ** 3)); if (b > 0 && a ** 3 + b ** 3 === c ** 3) return 1; } return 0; },
    wurzel2: () => { for (let q = 1; q < 1e5; q++) { const p = Math.round(q * Math.SQRT2); if (p * p === 2 * q * q) return 1; } return 0; },
    goldbach: () => lauf(4, (n) => { for (let p = 2; p <= n / 2; p++) if (prim(p) && prim(n - p)) return true; return false; }, (n) => n + 2),
    perfekt: () => lauf(3, (n) => teiler(n) !== n, (n) => n + 2, 20000),
    brocard: () => { let f = 1n; for (let n = 1n; n <= 60n; n++) { f *= n; if (wurzel(f + 1n) !== [4n, 5n, 7n].includes(n)) return 1; } return 0; },
    legendre: () => lauf(1, (n) => { for (let k = n * n + 1; k < (n + 1) ** 2; k++) if (prim(k)) return true; return false; }, (n) => n + 1, 1000),
  };
}
