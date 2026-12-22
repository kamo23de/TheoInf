/**
 * KI-Zugang der Studierenden: Einstellungen und Anfragen an das Sprachmodell.
 *
 * Die Seite ist statisch, es gibt keinen Server dazwischen: Der Browser schickt jede Anfrage direkt an die
 * Adresse, die in den Einstellungen (/ki/) steht. Zwei Schnittstellen werden unterstützt:
 *  - 'openai':    POST <url>/chat/completions  (OpenAI und alle kompatiblen Dienste, auch Ollama und LM Studio)
 *  - 'anthropic': POST <url>/messages          (Claude)
 *
 * WICHTIG: Der API-Key darf nie in den Lernstand-Export (src/lib/app.ts, alle Einträge „ti-…“) geraten.
 * Deshalb beginnen die Speichernamen hier absichtlich NICHT mit „ti-“.
 */
import { oberflaecheImBrowser, uebersetzer } from './i18n';

export type Art = 'openai' | 'anthropic';
export interface Zugang { art: Art; url: string; modell: string; key: string }
export interface Nachricht { role: 'user' | 'assistant'; content: string }

const SPEICHER = 'ki-zugang-v1';
const tx = uebersetzer(oberflaecheImBrowser());

/** Fehler mit einem Text, der so angezeigt werden kann. */
export class KiFehler extends Error {}

// ---------- Einstellungen ----------
function lies(speicher: () => Storage): Zugang | null {
  try {
    const z = JSON.parse(speicher().getItem(SPEICHER) ?? 'null');
    if (z && typeof z.url === 'string' && typeof z.modell === 'string' && typeof z.key === 'string' && (z.art === 'openai' || z.art === 'anthropic')) return z;
  } catch { /* gesperrt oder kaputt */ }
  return null;
}

/** Gespeicherter Zugang; `dauerhaft` sagt, ob er das Schließen des Tabs überlebt. */
export function ladeZugang(): (Zugang & { dauerhaft: boolean }) | null {
  const sitzung = lies(() => sessionStorage);
  if (sitzung) return { ...sitzung, dauerhaft: false };
  const fest = lies(() => localStorage);
  return fest ? { ...fest, dauerhaft: true } : null;
}

export function speichereZugang(z: Zugang, dauerhaft: boolean) {
  loescheZugang();
  const { art, url, modell, key } = z;
  (dauerhaft ? localStorage : sessionStorage).setItem(SPEICHER, JSON.stringify({ art, url, modell, key }));
}

export function loescheZugang() {
  for (const s of [() => localStorage, () => sessionStorage]) {
    try { s().removeItem(SPEICHER); } catch { /* gesperrt */ }
  }
}

const LOKAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;

/** Prüft und vereinheitlicht die Adresse: ohne Schrägstrich am Ende und ohne angehängten Endpunkt, mit /v1, falls nur der Server angegeben ist. */
export function pruefeUrl(roh: string): string {
  let u: URL;
  try { u = new URL(roh.trim()); } catch {
    throw new KiFehler(tx('Das ist keine vollständige Adresse. Sie beginnt mit https://', 'That is not a complete address. It starts with https://'));
  }
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && LOKAL.test(u.hostname)))
    throw new KiFehler(tx('Die Adresse muss mit https:// beginnen, sonst würde dein API-Key unverschlüsselt übertragen. Ausnahme: ein Modell auf deinem eigenen Rechner (http://localhost …).',
      'The address must start with https://, otherwise your API key would be sent unencrypted. Exception: a model on your own computer (http://localhost …).'));
  if (u.username || u.password) throw new KiFehler(tx('Bitte keine Zugangsdaten in die Adresse schreiben.', 'Please do not put credentials into the address.'));
  const pfad = u.pathname.replace(/\/+$/, '').replace(/\/(chat\/completions|messages|models)$/, '');
  return u.origin + (pfad || '/v1');
}

export const anbieter = (z: { url: string }) => { try { return new URL(z.url).host; } catch { return z.url; } };

// ---------- Anfragen ----------
function kopf(z: Zugang): Record<string, string> {
  const h: Record<string, string> = {};
  if (z.art === 'anthropic') {
    h['anthropic-version'] = '2023-06-01';
    // Erlaubt den direkten Aufruf aus dem Browser (sonst lehnt die Schnittstelle ab)
    h['anthropic-dangerous-direct-browser-access'] = 'true';
    if (z.key) h['x-api-key'] = z.key;
  } else if (z.key) h.Authorization = `Bearer ${z.key}`;
  return h;
}

async function anfrage(z: Zugang, pfad: string, init: RequestInit): Promise<Response> {
  let a: Response;
  try {
    // redirect: 'error' – der Key soll nie an eine andere Adresse weitergereicht werden
    a = await fetch(z.url + pfad, { ...init, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store' });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new KiFehler(navigator.onLine === false
      ? tx('Du bist gerade offline. Für den Dialog mit der KI brauchst du Internet.', 'You are offline. You need internet for the dialogue with the AI.')
      // OpenAI schickt bei einem falschen Key keine CORS-Kopfzeilen, der Browser zeigt den Grund dann nicht (geprüft 2026-12-22)
      : anbieter(z) === 'api.openai.com' ? tx('OpenAI hat die Anfrage abgewiesen, ohne einen Grund zu nennen. Meistens ist der API-Key falsch.', 'OpenAI rejected the request without giving a reason. Usually the API key is wrong.')
      : tx(`${anbieter(z)} ist nicht erreichbar. Entweder stimmt die Adresse nicht, oder der Anbieter erlaubt keine Zugriffe direkt aus dem Browser (CORS).`,
        `Cannot reach ${anbieter(z)}. Either the address is wrong, or the provider does not allow access directly from the browser (CORS).`));
  }
  if (a.ok) return a;
  let detail = '';
  try {
    const t = await a.text();
    try { const j = JSON.parse(t); detail = String(j?.error?.message ?? j?.message ?? j?.detail ?? (typeof j?.error === 'string' ? j.error : '')); }
    catch { if (!/^\s*</.test(t)) detail = t; }
  } catch { /* ohne Einzelheiten */ }
  const grund =
    a.status === 401 || a.status === 403 ? tx('Der Anbieter lehnt den Zugang ab. Prüfe deinen API-Key.', 'The provider refused access. Check your API key.')
    : a.status === 404 ? tx('Nicht gefunden. Prüfe Adresse und Modellname.', 'Not found. Check the address and the model name.')
    : a.status === 402 || a.status === 429 ? tx('Dein Kontingent ist erschöpft, oder es waren zu viele Anfragen in kurzer Zeit.', 'Your quota is used up, or there were too many requests in a short time.')
    : a.status >= 500 ? tx('Der Anbieter hat gerade eine Störung. Versuche es gleich noch einmal.', 'The provider is having problems. Try again in a moment.')
    : tx('Der Anbieter hat die Anfrage abgelehnt.', 'The provider rejected the request.');
  throw new KiFehler(`${grund} (${a.status}${detail ? `: ${detail.trim().slice(0, 300)}` : ''})`);
}

/** Namen der Modelle, die der Zugang anbietet (GET <url>/models, bei beiden Schnittstellen gleich aufgebaut). */
export async function ladeModelle(z: Zugang): Promise<string[]> {
  const a = await anfrage(z, z.art === 'anthropic' ? '/models?limit=1000' : '/models', { headers: kopf(z) });
  let j: any;
  try { j = await a.json(); } catch { j = null; }
  const liste = Array.isArray(j?.data) ? j.data : Array.isArray(j) ? j : null;
  if (!liste) throw new KiFehler(tx('Unter dieser Adresse antwortet keine passende Schnittstelle.', 'There is no matching interface at this address.'));
  return liste.map((m: any) => String(m?.id ?? '')).filter(Boolean).sort((x: string, y: string) => x.localeCompare(y));
}

/** Liest Server-Sent Events und ruft je „data:“-Zeile f mit dem JSON-Objekt auf. */
async function ereignisse(a: Response, f: (o: any) => void) {
  const leser = a.body!.getReader();
  const dekoder = new TextDecoder();
  let rest = '';
  const zeile = (z: string) => {
    if (!z.startsWith('data:')) return;
    const d = z.slice(5).trim();
    if (!d || d === '[DONE]') return;
    let o: any;
    try { o = JSON.parse(d); } catch { return; }
    f(o);
  };
  for (;;) {
    const { done, value } = await leser.read();
    rest += done ? dekoder.decode() : dekoder.decode(value, { stream: true });
    const zeilen = rest.split(/\r?\n/);
    rest = done ? '' : zeilen.pop()!;
    zeilen.forEach(zeile);
    if (done) return;
  }
}

/** Manche offene Modelle schreiben ihre Überlegungen als <think>…</think> in die Antwort: ausblenden. */
export const ohneUeberlegung = (t: string) => t.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trimStart();

/**
 * Schickt den Dialog ab und liefert die Antwort. `beiText` bekommt laufend den bisherigen Text.
 */
export async function frage(z: Zugang, system: string, verlauf: Nachricht[], beiText: (bisher: string) => void, signal?: AbortSignal): Promise<string> {
  const anth = z.art === 'anthropic';
  const body = anth
    ? { model: z.modell, max_tokens: 16000, stream: true, system, messages: verlauf }
    : { model: z.modell, stream: true, messages: [{ role: 'system', content: system }, ...verlauf] };
  const a = await anfrage(z, anth ? '/messages' : '/chat/completions', {
    method: 'POST', signal, headers: { ...kopf(z), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  let text = '', ende = '';
  const dazu = (t: unknown) => { if (typeof t === 'string' && t) { text += t; beiText(ohneUeberlegung(text)); } };
  const verarbeite = (o: any) => {
    if (o?.error) throw new KiFehler(tx('Der Anbieter meldet einen Fehler: ', 'The provider reports an error: ') + String(o.error.message ?? o.error).slice(0, 300));
    if (anth) {
      if (o.type === 'content_block_delta' && o.delta?.type === 'text_delta') dazu(o.delta.text);
      else if (o.type === 'message_delta') ende = o.delta?.stop_reason ?? ende;
      else if (o.type === 'message') { (o.content ?? []).forEach((b: any) => b.type === 'text' && dazu(b.text)); ende = o.stop_reason ?? ''; }
    } else {
      const c = o.choices?.[0];
      dazu(c?.delta?.content ?? c?.message?.content);
      ende = c?.finish_reason ?? ende;
    }
  };
  try {
    // Manche Dienste ignorieren stream: true und antworten mit einem einzigen JSON-Objekt
    if ((a.headers.get('content-type') ?? '').includes('application/json')) verarbeite(await a.json());
    else await ereignisse(a, verarbeite);
  } catch (e) {
    if (e instanceof KiFehler || (e as Error)?.name === 'AbortError') throw e;
    throw new KiFehler(tx('Die Verbindung ist mitten in der Antwort abgebrochen.', 'The connection broke in the middle of the answer.'));
  }
  const fertig = ohneUeberlegung(text).trim();
  if (ende === 'refusal' || ende === 'content_filter')
    throw new KiFehler(tx('Das Modell hat diese Antwort abgelehnt. Formuliere deine Nachricht anders.', 'The model declined to answer. Try rephrasing your message.'));
  if (!fertig) throw new KiFehler(tx('Das Modell hat eine leere Antwort geschickt. Versuche es noch einmal oder wähle ein anderes Modell.', 'The model sent an empty answer. Try again or choose another model.'));
  return fertig;
}
