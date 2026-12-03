// Englische Aufgabenstellungen zu den prüfbaren Übungsaufgaben in src/lib/aufgaben.ts (gleiche IDs).
// Fehlt ein Eintrag, zeigt die englische Seite die deutsche Aufforderung.
// Wie dort gilt: nur Inhalte der Aufgabenstellung, NIE Musterlösungen.
export const AUFFORDERUNG_EN: Record<string, string> = {
  'DEA-endet-ab': 'Enter your automaton: one line “Start: …”, one line “End: …” and one line “state symbol next-state” per transition.',
  // ------------------------------------------------------------------ Chapter 2
  C2_1A5: 'Part 2: Write each equivalence class on its own line, numbers separated by commas, e.g. “{2, 5}”.',
  C2_1A6: 'Split each word into words from L, separated by spaces (e.g. “011 01 …”). If there is no such decomposition, write “no”.',
  C2_1A7: 'Give finite languages L, L₁, L₂ for which the reverse inclusion in 2. does not hold. Separate words by commas, ε for the empty word.',
};
