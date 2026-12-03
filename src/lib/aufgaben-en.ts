// Englische Aufgabenstellungen zu den prüfbaren Übungsaufgaben in src/lib/aufgaben.ts (gleiche IDs).
// Fehlt ein Eintrag, zeigt die englische Seite die deutsche Aufforderung.
// Wie dort gilt: nur Inhalte der Aufgabenstellung, NIE Musterlösungen.
export const AUFFORDERUNG_EN: Record<string, string> = {
  'DEA-endet-ab': 'Enter your automaton: one line “Start: …”, one line “End: …” and one line “state symbol next-state” per transition.',
  // ------------------------------------------------------------------ Chapter 2
  C2_1A5: 'Part 2: Write each equivalence class on its own line, numbers separated by commas, e.g. “{2, 5}”.',
  C2_1A6: 'Split each word into words from L, separated by spaces (e.g. “011 01 …”). If there is no such decomposition, write “no”.',
  C2_1A7: 'Give finite languages L, L₁, L₂ for which the reverse inclusion in 2. does not hold. Separate words by commas, ε for the empty word.',
  // ------------------------------------------------------------------ Chapter 3
  C3_1A3: 'Part 2: Enter a grammar that generates the natural numbers (including 0) as words over {0, …, 9}. The check tells you the type of your grammar.',
  C3_1A4: 'Enter your grammar. Terminals are the digits 0–9, the operators + − * / and the brackets ( ). It is tested with example expressions and with randomly generated words of your grammar.',
  C3_1A6: 'Decide for each word and give a derivation for derivable words, e.g. “S ⇒ SS ⇒ (S)S ⇒ …”. Each step must apply exactly one rule.',
  C3_1A8: 'Enter your grammar. It is compared with all words over {a, b} up to length 8.',
  C3_1A9: 'Enter a grammar for L. It is compared with all words over {a, b} up to length 8, and you learn which type it has.',
  'C3_1A9:ableitung': 'Derivation of aabbbaabbaaabbbaa with your grammar (one sentential form per line or separated by ⇒):',
  // ------------------------------------------------------------------ Chapter 5
  'C5_1A4:ableitung': 'Part 2: derivation of abbaabba with your grammar (one sentential form per line or separated by ⇒). You draw the tree yourself:',
};
