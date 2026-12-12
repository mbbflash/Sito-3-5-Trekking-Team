import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../app';
import { suDominioQuiz } from '../quiz/rotte';

// Protezione con password durante la beta (change beta-protetta, spec piattaforma-sicurezza).
// Attiva solo se i secret BETA_UTENTE e BETA_PASSWORD sono impostati nel Worker; si spegne cancellandoli.

/** Percorsi senza dati che il browser scarica senza credenziali (manifest, icone, caratteri). */
export const PERCORSI_LIBERI = ['/img/', '/fonts/', '/manifest.webmanifest'];

const libero = (percorso: string): boolean =>
  PERCORSI_LIBERI.some((p) => (p.endsWith('/') ? percorso.startsWith(p) : percorso === p));

const sha256 = async (testo: string): Promise<ArrayBuffer> =>
  crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo));

/** Credenziali "utente:password" dall'intestazione Authorization Basic, oppure null. */
function credenziali(intestazione: string | undefined): string | null {
  const m = /^Basic\s+([A-Za-z0-9+/=]+)$/i.exec(intestazione ?? '');
  if (!m?.[1]) return null;
  try {
    const binario = atob(m[1]);
    return new TextDecoder().decode(Uint8Array.from(binario, (ch) => ch.charCodeAt(0)));
  } catch {
    return null;
  }
}

export const protezioneBeta: MiddlewareHandler<AppEnv> = async (c, next) => {
  const utente = c.env.BETA_UTENTE;
  const password = c.env.BETA_PASSWORD;
  // il dominio del quiz ha il suo codice della serata (change quiz-annuale)
  if (!utente || !password || libero(c.req.path) || suDominioQuiz(c.req.url)) return next();

  const ricevute = credenziali(c.req.header('authorization'));
  // si confrontano gli hash (stessa lunghezza) in tempo costante
  const [atteso, arrivato] = await Promise.all([sha256(`${utente}:${password}`), sha256(ricevute ?? '')]);
  if (ricevute === null || !crypto.subtle.timingSafeEqual(atteso, arrivato)) {
    return new Response('Sito in prova: servono nome utente e password.', {
      status: 401,
      headers: {
        'www-authenticate': 'Basic realm="Tre Quinti beta", charset="UTF-8"',
        'cache-control': 'no-store',
        'content-type': 'text/plain; charset=utf-8',
        'x-robots-tag': 'noindex',
      },
    });
  }
  await next();
  // la risposta può avere intestazioni immutabili (per esempio da ASSETS): in quel caso si copia
  try {
    c.res.headers.set('x-robots-tag', 'noindex');
  } catch {
    c.res = new Response(c.res.body, c.res);
    c.res.headers.set('x-robots-tag', 'noindex');
  }
};
