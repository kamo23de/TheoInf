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
| `src/content/docs/uebungen/` | Übungsaufgaben (ohne Musterlösungen) |
| `src/content/docs/pruefung/` | Prüfungssimulation |
| `src/data/lernkarten/*.json` | Die Lernkarten selbst (`frage`, `antwort`) |
| `src/data/pruefung/*.json` | Fragenpools für die Prüfungssimulation |
| `src/components/` | Interaktive Bausteine: `YouTube`, `Lernkarten`, `DfaSimulator`, `Pruefungssimulation` |

## Inhalte ergänzen

- **Video einbinden** (in einer `.mdx`-Seite):
  ```mdx
  import YouTube from '../../../components/YouTube.astro';
  <YouTube id="VIDEO_ID" title="Titel des Videos" />
  ```
  Die Einbindung nutzt `youtube-nocookie.com`.
- **Lernkarten:** neue Datei `src/data/lernkarten/<name>.json` anlegen und auf einer Seite mit `<Lernkarten deck="<name>" />` einbinden.
- **Prüfungsfragen:** neue Datei `src/data/pruefung/<name>.json` mit `thema`, `frage`, `nachfragen` und `stichpunkte`, eingebunden mit `<Pruefungssimulation pool="<name>" minuten={20} />`.

## Lokal starten

Voraussetzung: Node.js 22 oder neuer.

```bash
npm install
npm run dev      # Entwicklungsserver auf http://localhost:4321/TheoInf/
npm run build    # Seite nach dist/ bauen
```

## Wichtig: Musterlösungen

Dieses Repository ist öffentlich. Musterlösungen aus dem Lehrenden-Skript gehören **nicht** hierher. Die `.gitignore` schließt den Ordner `Script_TI/`, `privat/` und LaTeX-Dateien mit „loesung“ im Namen vorsorglich aus.
