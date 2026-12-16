import { exports } from 'cloudflare:workers';

export const BASE = 'https://trequinti.test';

/** Chiama il Worker come farebbe il browser, con JSON e cookie opzionali. */
export async function chiama(
  percorso: string,
  opz: { method?: string; body?: unknown; cookie?: string; origin?: string; headers?: Record<string, string> } = {},
): Promise<Response> {
  const headers = new Headers(opz.headers);
  if (opz.body !== undefined) headers.set('content-type', 'application/json');
  if (opz.cookie) headers.set('cookie', opz.cookie);
  if (opz.origin) headers.set('origin', opz.origin);
  return exports.default.fetch(
    new Request(percorso.startsWith('https://') ? percorso : BASE + percorso, {
      method: opz.method ?? 'GET',
      headers,
      body: opz.body !== undefined ? JSON.stringify(opz.body) : null,
      // i reindirizzamenti (accesso con Google) si controllano nei test, senza seguirli
      redirect: 'manual',
    }),
  );
}
