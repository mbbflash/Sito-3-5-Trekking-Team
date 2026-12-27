// Chiamate alle API del quiz (change quiz-annuale): JSON, stessi cookie del sito, errore leggibile.

export class ErroreApi extends Error {
  constructor(
    messaggio: string,
    readonly stato: number,
  ) {
    super(messaggio);
  }
}

export async function api<T>(percorso: string, opz: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(percorso, {
    method: opz.method ?? 'GET',
    headers: opz.body !== undefined ? { 'content-type': 'application/json' } : {},
    body: opz.body !== undefined ? JSON.stringify(opz.body) : null,
    credentials: 'same-origin',
  }).catch(() => {
    // il browser direbbe "Failed to fetch"
    throw new Error('Il sito non risponde. Controlla la connessione e riprova.');
  });
  const dati = (await r.json().catch(() => ({}))) as T & { errore?: string };
  if (!r.ok) throw new ErroreApi(dati.errore ?? 'Qualcosa non ha funzionato, riprova.', r.status);
  return dati;
}

/** Prefisso delle pagine: '' sul dominio del quiz, '/quiz' negli altri ambienti. */
export const BASE = location.pathname === '/quiz' || location.pathname.startsWith('/quiz/') ? '/quiz' : '';
