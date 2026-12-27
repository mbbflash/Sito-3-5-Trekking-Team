import { env } from 'cloudflare:workers';
import { vi } from 'vitest';
import { GMAIL_URL } from '../../src/worker/lib/email';

// Parti in comune dei test che parlano con Google: la chiave inventata dell'account di servizio, la lettura delle email
// mandate a Gmail e il Gmail finto. Solo dati inventati.
const segreti = env as unknown as Record<string, string | undefined>;
export const TOKEN_URL = 'https://oauth2.googleapis.com/token';

let chiave = '';
/** Chiave privata in PEM di un account di servizio inventato, generata una volta per file di test. */
export async function chiaveDiProva(): Promise<string> {
  if (chiave) return chiave;
  const k = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  const der = new Uint8Array((await crypto.subtle.exportKey('pkcs8', k.privateKey)) as ArrayBuffer);
  chiave = `-----BEGIN PRIVATE KEY-----\n${btoa(String.fromCharCode(...der))}\n-----END PRIVATE KEY-----\n`;
  return chiave;
}

export interface EmailLetta {
  a: string;
  oggetto: string;
  testo: string;
  html: string;
  /** allegato .ics, se c'è */
  calendario: string | null;
}

export const testo64 = (s: string): string =>
  new TextDecoder().decode(
    Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')), (c) => c.charCodeAt(0)),
  );

/** Intestazione decodificata (RFC 2047 in base64, come la scrive il sito). */
export const intestazione = (testa: string, nome: string): string =>
  (
    new RegExp(`^${nome}: (.*)$`, 'mi').exec(testa.replace(/\r\n[ \t]+/g, ' ').replace(/\?= =\?/g, '?==?'))?.[1] ?? ''
  ).replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (_, b: string) => testo64(b));

/** Legge il corpo della richiesta di invio a Gmail: destinatario, oggetto e parti del messaggio MIME. */
export function leggiEmail(corpo: unknown): EmailLetta {
  const mime = testo64((JSON.parse(String(corpo)) as { raw: string }).raw);
  const [testa = ''] = mime.split('\r\n\r\n');
  const parte = (tipo: string): string | null => {
    const m = new RegExp(
      `Content-Type: ${tipo}[^\\r]*\\r\\n(?:Content-Disposition[^\\r]*\\r\\n)?Content-Transfer-Encoding: base64\\r\\n\\r\\n([A-Za-z0-9+/=\\r\\n]+?)\\r\\n--`,
    ).exec(mime);
    return m?.[1] ? testo64(m[1]).replace(/\r\n/g, '\n') : null;
  };
  return {
    a: intestazione(testa, 'To'),
    oggetto: intestazione(testa, 'Subject'),
    testo: parte('text/plain') ?? '',
    html: parte('text/html') ?? '',
    calendario: parte('text/calendar'),
  };
}

/** Accende l'invio con un Gmail finto: ogni email partita passa a `arrivata`, che può rispondere
 * al posto di Gmail. Si spegne con `spegniGmail`. */
export async function accendiGmail(arrivata: (e: EmailLetta) => unknown): Promise<void> {
  segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
  segreti.GMAIL_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
  segreti.GMAIL_SA_KEY = await chiaveDiProva();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url instanceof Request ? url.url : url);
      if (u === TOKEN_URL) return Response.json({ access_token: 'accesso', expires_in: 3600 });
      if (u !== GMAIL_URL) return new Response('non previsto', { status: 500 });
      const r = arrivata(leggiEmail(init?.body));
      return r instanceof Response ? r : Response.json({ id: 'email-finta' });
    }),
  );
}

export function spegniGmail(): void {
  delete segreti.GMAIL_UTENTE;
  delete segreti.GMAIL_SA_EMAIL;
  delete segreti.GMAIL_SA_KEY;
  vi.unstubAllGlobals();
}
