/**
 * Prüft den Planer der Lernreise (src/lib/reise/planer.ts) mit vielen Zeitbudgets: node scripts/reise-pruefen.mjs
 * Braucht Node ab 22.18 (liest TypeScript direkt).
 */
import assert from 'node:assert/strict';
import { planeReise, planeWoche, plusTage, wochentag, naechsterMontag, termine, minuten, RAHMEN } from '../src/lib/reise/planer.ts';
import { SCHRITTE, WOCHEN } from '../src/lib/reise/daten.ts';

assert.equal(wochentag('2026-12-23'), 3);
assert.equal(naechsterMontag('2026-12-23'), '2026-12-28');
assert.equal(naechsterMontag('2026-12-28'), '2027-01-04');
assert.equal(plusTage('2027-03-27', 2), '2027-03-29'); // über die Zeitumstellung

const wochen = WOCHEN.map((w) => ({ w, s: SCHRITTE[w] }));
const plaene = [{ 1: 120, 3: 120, 5: 120 }, { 1: 60, 4: 60 }, { 6: 240 }, { 1: 30, 2: 30, 3: 30, 4: 30, 5: 30 }, { 2: 90, 4: 90, 7: 180 },
  { 1: 240, 2: 240, 3: 240, 4: 240, 5: 240 }, { 3: 30 }, { 1: 30, 6: 180 }];
for (const tage of plaene) {
  const gesamt = Object.values(tage).reduce((a, b) => a + b, 0);
  const zeile = [];
  for (const { w, s } of wochen) {
    const { tage: t, offen } = planeWoche(s, termine('2027-01-04', tage));
    const drin = t.flatMap((x) => x.s);
    assert.equal(drin.length + offen.length, s.length, 'kein Schritt geht verloren');
    assert.deepEqual(drin.map((x) => s.indexOf(x)), drin.map((x) => s.indexOf(x)).sort((a, b) => a - b), 'Reihenfolge der Etappe');
    for (const x of t) assert.ok(x.s.length === 1 || minuten(x.s) + RAHMEN <= x.min + 5, `Tag zu voll: ${minuten(x.s)} von ${x.min}`);
    const kern = s.filter((x) => x.rang < 2), kernDrin = drin.filter((x) => x.rang < 2);
    zeile.push(`W${w} ${t.map((x) => `${minuten(x.s)}/${x.min}`).join(' ')} Kern ${kernDrin.length}/${kern.length} offen ${offen.length}`);
  }
  console.log(`${gesamt / 60} h: ${zeile.join(' | ')}`);
}

// Umplanen: Abgeschlossenes bleibt, Verpasstes rückt nach, nichts doppelt
const tage = { 1: 120, 3: 120, 5: 120 };
const p = planeReise(wochen, '2027-01-04', tage, '2027-01-01');
p[0].fertig = 1;
const erledigt = Object.fromEntries(p[0].s.map((x) => [x, 1]));
const neu = planeReise(wochen, '2027-01-04', { 2: 90, 4: 90 }, '2027-01-12', p, erledigt);
assert.deepEqual(neu[0], p[0]);
assert.ok(neu.slice(1).every((e) => e.d >= '2027-01-12'), 'nichts in der Vergangenheit');
const alle = neu.flatMap((e) => e.s);
assert.equal(new Set(alle).size, alle.length, 'kein Schritt doppelt');
assert.equal(new Set(neu.map((e) => e.id)).size, neu.length, 'IDs eindeutig');
assert.ok(neu.every((e, i) => !i || neu[i - 1].d < e.d), 'Termine aufsteigend, je Tag eine Einheit');

// Erste Einheit am Montag geschafft, zwei Schritte liegen geblieben: Rest der Woche fängt sie auf, Woche 2 bleibt am Montag
const q = planeReise(wochen, '2027-01-04', { 1: 60, 3: 60, 5: 60 }, '2027-01-04');
q[0].fertig = 1; q[0].s = q[0].s.slice(0, -1);
const r = planeReise(wochen, '2027-01-04', { 1: 60, 3: 60, 5: 60 }, '2027-01-04', q, Object.fromEntries(q[0].s.map((x) => [x, 1])));
assert.equal(r.find((e) => e.w === 2).d, '2027-01-11');
assert.deepEqual(r.filter((e) => e.w === 1).flatMap((e) => e.s), SCHRITTE[1].map((x) => x.id));
console.log('Planer in Ordnung.');
