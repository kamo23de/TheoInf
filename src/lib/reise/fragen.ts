/** Wechselnde Reflexionsfragen. Die `id` steht im Reisetagebuch: nicht umbenennen, Texte dürfen sich ändern. */
import { tl } from '../i18n';
export const FRAGEN = () => [
  { id: 'verstehen', text: tl('An welcher Stelle hast du genickt, ohne es wirklich erklären zu können?', 'At which point did you nod along without really being able to explain it?') },
  { id: 'strategie', text: tl('Was hast du getan, als du nicht weiterkamst? Wie lange hast du es selbst versucht?', 'What did you do when you got stuck? How long did you try on your own?') },
  { id: 'ehrlichkeit', text: tl('Hast du die Antworten auf den Karten gewusst oder nur wiedererkannt?', 'Did you know the answers on the cards or merely recognise them?') },
  { id: 'aufmerksamkeit', text: tl('Wann warst du heute abgelenkt, und was hat dich zurückgeholt?', 'When were you distracted today, and what brought you back?') },
  { id: 'hilfe', text: tl('Welche Frage nimmst du mit in den Präsenztermin oder in deine Lerngruppe?', 'Which question will you take to class or to your study group?') },
];
/** Antworten auf „Wie sicher könntest du das erklären?“, gespeichert als 1–5 */
export const SICHER = () => tl(['gar nicht', 'eher nicht', 'in Teilen', 'ziemlich sicher', 'sehr sicher'], ['not at all', 'rather not', 'in parts', 'fairly confidently', 'very confidently']);
/** Text zur gespeicherten Frage-ID, auch für den Wochenrückblick */
export const fragentext = (id?: string) => (id === 'woche' ? tl('Was hat diese Woche gut funktioniert, und was nicht?', 'What worked well this week, and what did not?') : FRAGEN().find((q) => q.id === id)?.text ?? '');
