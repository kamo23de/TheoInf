# Theoretische Informatik – Lernumgebung

Interaktive Lernumgebung zur Vorlesung Theoretische Informatik: Skript mit Lernvideos, Lernkarten, Simulatoren, Übungsaufgaben und eine Simulation der mündlichen Prüfung.

**Online:** https://kamo23de.github.io/TheoInf/

Gebaut mit [Astro](https://astro.build) und [Starlight](https://starlight.astro.build). Jeder Push auf `main` veröffentlicht die Seite automatisch über GitHub Pages.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/content/docs/skript/` | Skriptkapitel als Markdown/MDX, Formeln in LaTeX-Schreibweise (`$...$`, `$$...$$`) |
| `src/content/docs/lernkarten/` | Seiten der Lernkarten-Stapel |
| `src/content/docs/simulatoren/` | Seiten der Simulatoren |
| `src/content/docs/spielhalle/` | Lernspiele; Bausteine in `src/components/spielhalle/`, Level und Spiellogik in `src/lib/spiele/`, Sterne, Abzeichen und die Uhr für Spiele mit Zeit (`takt`) in `src/lib/spielhalle.ts`. Nach Änderungen an Leveln `node scripts/spiele-pruefen.mjs` laufen lassen |
| `src/content/docs/uebungen/` | Übungsaufgaben (ohne Musterlösungen) |
| `src/content/docs/pruefung/` | Prüfungssimulation |
| `src/data/lernkarten/*.json` | Die Lernkarten selbst (`frage`, `antwort`) |
| `src/data/pruefung/*.json` | Fragenpools für die Prüfungssimulation |
| `src/components/` | Bausteine: `Box` (Definition, Satz, Beispiel … mit Video), `Beweis`, `Wozu`, `YouTube`, `Lernkarten`, `Selbsttest`, `RelationenChecker`, `Diagonalisierung`, `GraphBild`, `DfaSimulator`, `Pruefungssimulation` |
| `src/data/selbsttest/*.json` | Selbsttests mit Sofort-Rückmeldung |
| `src/katex-macros.mjs` | LaTeX-Makros aus dem Skript (`\N`, `\abs`, `\gdw` …) für KaTeX |

## Reflektiere mit KI

An Definitionen, Sätzen, Lemmata, Algorithmen, Beispielen, Übungsaufgaben, Simulatoren, Lernkarten und Prüfungsfragen sitzt ein Knopf „Reflektiere mit KI“. Er übergibt den Text des Elements (bei Sätzen samt Beweis) an ein Sprachmodell, das einen sokratischen Dialog führt. Adresse, Modell und API-Key tragen die Studierenden selbst unter `/ki/` ein. Anfragen gehen direkt vom Browser an den Anbieter, die Seite hat keinen Server.

- `src/lib/ki-kontext.ts`: Auslesen des Kontexts und **die Anweisung für das Gespräch** (Deutsch und Englisch)
- `src/lib/ki-knopf.ts`: der Knopf. Neue Simulatoren (`.ti-card`) bekommen ihn automatisch, Ausnahmen stehen in `OHNE_KI` in `Footer.astro`
- `src/lib/ki.ts`: Einstellungen und Anfragen (OpenAI-kompatibel und Anthropic)
- `src/lib/ki-dialog.ts`, `src/lib/ki-markdown.ts`: Dialogfenster
- Der API-Key liegt unter `ki-zugang-v1`, absichtlich ohne das Präfix `ti-`: Alles mit `ti-` landet im kopierbaren Lernstand.

## Lernreise

Zweite Route durch dieselben Seiten: `/lernreise/`, 14 Wochen. Trainingsplan, Fokusansicht, Selbstreflexion, Wochenrückblick, Prüfungsphase und Tagebuch laufen nur im Browser.

- `src/lib/reise/daten.ts`: Zuordnung der Abschnitte, Aufgaben und Karten zu Wochen, Dauer und Stufe. Jede Woche hat eine Seite `lernreise/woche-N.mdx` (DE und EN).
- Der Build bricht ab, wenn auf einer benutzten Seite ein `##`-Abschnitt oder eine Aufgabe dazukommt, wegfällt oder nicht zugeordnet ist. Dann `daten.ts` anpassen.
- Schritt-IDs nicht umbenennen, sonst verlieren Studierende ihren Stand.
- Planer, Umplanen und Kalenderdatei prüfen: `node scripts/reise-pruefen.mjs`
- Schrittleiste und Fokusansicht: `src/components/reise/Leiste.astro`, nur aktiv mit `?reise=…` in der Adresse.
- Speicher: `ti-lernreise-v1` (Plan, Fortschritt), `reise-tagebuch-v1` (Reflexionen, absichtlich ohne `ti-`, damit sie nur auf Wunsch im Lernstand-Export landen).

## Inhalte ergänzen

- **Video einbinden** (in einer `.mdx`-Seite):
  ```mdx
  import YouTube from '../../../components/YouTube.astro';
  <YouTube id="VIDEO_ID" title="Titel des Videos" />
  ```
  Die Einbindung nutzt `youtube-nocookie.com`.
- **Lernkarten:** neue Datei `src/data/lernkarten/<name>.json` anlegen und auf einer Seite mit `<Lernkarten deck="<name>" />` einbinden.
- **Prüfungsfragen:** neue Datei `src/data/pruefung/<name>.json` mit `thema`, `frage`, `nachfragen` und `stichpunkte`, eingebunden mit `<Pruefungssimulation pool="<name>" minuten={20} />`.

## Skript übertragen

Eine Box aus dem LaTeX-Skript wird so übernommen:

```mdx
<Box typ="definition" titel="Teilmenge" video="YOUTUBE_ID">
Es seien $M$ und $N$ Mengen. …

<Einfach>
Eine Teilmenge ist eine Auswahl aus einer Kiste …
</Einfach>
</Box>
```

**Regel:** Jede Definition, jeder Satz, jedes Lemma und jede Vereinbarung bekommt am Ende ein `<Einfach>` mit einer intuitiven Erklärung in einfacher Sprache (Du-Form, zwei bis vier Sätze, gern mit einem Bild aus dem Alltag, ohne neue Formeln). Import: `import Einfach from '../../../../components/Einfach.astro';`

`typ` ist `definition`, `satz`, `lemma`, `beispiel`, `bemerkung`, `algorithmus` oder `vereinbarung`. Die Makros aus `Definitionen.tex` funktionieren in Formeln direkt.

## Lokal starten

Voraussetzung: Node.js 22 oder neuer.

```bash
npm install
npm run dev      # Entwicklungsserver auf http://localhost:4321/TheoInf/
npm run build    # Seite nach dist/ bauen
```

## Rückmeldungen

Der Knopf ✎ öffnet einen Dialog (`src/lib/rueckmeldung.ts`). Ein GitHub-Konto ist nicht nötig: Ein Weiterleitungsdienst (Cloudflare Worker) legt aus der Nachricht ein Issue in einem privaten Repository an.

- Gesendet werden Art, Nachricht, freiwilliger Name, die Stelle und die Adresse der Seite. Browser und Bildschirmgröße nur, wenn der Haken gesetzt ist.
- Es ist derselbe Dienst wie für Personalplanung, Raumplanung und Fakultätsmanagement, Code und Anleitung liegen im Repository `iui_planung` unter `feedback-worker/`. Rückmeldungen von hier beginnen im Betreff mit „TheoInf“.
- Der Dienst nimmt höchstens 5 Rückmeldungen je IP-Adresse in 10 Minuten an und nur solche von `https://kamo23de.github.io`. Vom lokalen Entwicklungsserver aus lehnt er ab.

## Wichtig: Musterlösungen

Dieses Repository ist öffentlich. Musterlösungen aus dem Lehrenden-Skript gehören **nicht** hierher. Die `.gitignore` schließt den Ordner `Script_TI/`, `privat/` und LaTeX-Dateien mit „loesung“ im Namen vorsorglich aus.
