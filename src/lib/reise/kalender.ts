/** Trainingsplan als Kalenderdatei (iCalendar, RFC 5545). Rein, ohne Browser-Zugriff. */
export interface Termin { id: string; d: string; min: number; titel: string; text: string; url: string }

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[;,]/g, (c) => `\\${c}`);
/** Zeilen höchstens 75 Oktette lang, Fortsetzung mit Leerzeichen; Zeichen nicht zerschneiden */
function falte(z: string): string {
  const out: string[] = [];
  let teil = '', n = 0;
  for (const c of z) {
    const l = new TextEncoder().encode(c).length;
    if (n + l > 74) { out.push(teil); teil = ' '; n = 1; }
    teil += c; n += l;
  }
  return [...out, teil].join('\r\n');
}
const stempel = (t: Date) => t.toISOString().replace(/[-:]|\.\d+/g, '');

/** `zeit` = Beginn 'HH:MM', als Ortszeit ohne Zeitzone, damit sie auch über die Zeitumstellung stimmt */
export function kalender(termine: Termin[], zeit: string, jetzt = new Date()): string {
  const [h, m] = zeit.split(':').map(Number);
  const lokal = (d: string, min: number) => { const [j, mo, t] = d.split('-').map(Number); return stempel(new Date(Date.UTC(j, mo - 1, t, h, m + min))).slice(0, -1); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TheoInf//Lernreise//DE', 'CALSCALE:GREGORIAN',
    ...termine.flatMap((t) => ['BEGIN:VEVENT', `UID:lernreise-${t.id}-${t.d}@theoinf`, `DTSTAMP:${stempel(jetzt)}`,
      `DTSTART:${lokal(t.d, 0)}`, `DTEND:${lokal(t.d, t.min)}`, `SUMMARY:${esc(t.titel)}`, `DESCRIPTION:${esc(`${t.text}\n\n${t.url}`)}`, `URL:${t.url}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT15M', `DESCRIPTION:${esc(t.titel)}`, 'END:VALARM', 'END:VEVENT']),
    'END:VCALENDAR'].map(falte).join('\r\n') + '\r\n';
}
