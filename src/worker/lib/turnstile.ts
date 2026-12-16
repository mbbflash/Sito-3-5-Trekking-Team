// Controllo anti-robot di Cloudflare Turnstile sui moduli pubblici (change moduli-anti-robot).
// Attivo solo con entrambi i secret: senza, i moduli funzionano come prima (sviluppo, test, anteprime).

export const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
/** Nome del campo con il token che il widget aggiunge al modulo. */
export const CAMPO_TURNSTILE = 'cf-turnstile-response';

/** Chiave pubblica del widget, se Turnstile è configurato; altrimenti null. */
export function chiaveTurnstile(env: Env): string | null {
  const sito = env.TURNSTILE_SITE_KEY?.trim();
  return sito && env.TURNSTILE_SECRET_KEY?.trim() ? sito : null;
}

export type EsitoTurnstile = 'ok' | 'spento' | 'rifiutato' | 'non-raggiungibile';

/**
 * Verifica il token con siteverify. 'rifiutato' se manca, se Cloudflare lo respinge o risponde con un errore 4xx;
 * 'non-raggiungibile' solo se il servizio non risponde (rete o 5xx): in quel caso il chiamante lascia passare
 * l'invio e lo scrive nel log.
 */
export async function verificaTurnstile(env: Env, token: unknown, ip: string | undefined): Promise<EsitoTurnstile> {
  const segreto = env.TURNSTILE_SECRET_KEY?.trim();
  if (!chiaveTurnstile(env) || !segreto) return 'spento';
  if (typeof token !== 'string' || !token || token.length > 2048) return 'rifiutato';
  const corpo = new FormData();
  corpo.append('secret', segreto);
  corpo.append('response', token);
  if (ip) corpo.append('remoteip', ip);
  try {
    const r = await fetch(SITEVERIFY, { method: 'POST', body: corpo });
    if (r.status >= 500) return 'non-raggiungibile';
    // un 4xx o 429 (anche non JSON) non deve far passare l'invio come se il servizio fosse giù (change accessi-robusti)
    if (!r.ok) return 'rifiutato';
    const d = await r.json<{ success?: boolean }>().catch(() => null);
    return d?.success === true ? 'ok' : 'rifiutato';
  } catch {
    return 'non-raggiungibile';
  }
}

/**
 * true se l'invio può proseguire. Il log dice solo l'esito tecnico, mai dati del modulo.
 */
export async function passaTurnstile(env: Env, token: unknown, ip: string | undefined): Promise<boolean> {
  const esito = await verificaTurnstile(env, token, ip);
  if (esito === 'non-raggiungibile') console.error('Turnstile non raggiungibile: invio accettato senza verifica');
  return esito !== 'rifiutato';
}

export const ERRORE_TURNSTILE =
  'Verifica anti-robot non riuscita. Ricarica la pagina e riprova; se non funziona scrivici a trequintitrekking@gmail.com.';
