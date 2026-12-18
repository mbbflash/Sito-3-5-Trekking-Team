import type { App } from '../app';
import { segnaInterna } from '../lib/interne';

// L'app Hono del sito, registrata da index.ts quando ha finito di aggiungere le rotte (change connettore-mcp-direttivo).
// Serve agli strumenti del connettore per chiamare le rotte del pannello dentro il Worker e al test di copertura del
// catalogo per leggere l'elenco delle rotte.

let app: App | null = null;

export function impostaApp(a: App): void {
  app = a;
}

export function appSito(): App {
  if (!app) throw new Error('App del sito non registrata');
  return app;
}

export interface RispostaRotta {
  stato: number;
  dati: unknown;
}

/**
 * Chiama una rotta del pannello come farebbe il browser della persona `utenteId`: stessa app, stessi middleware,
 * stesso registro delle modifiche, stesse copie sui fogli. Il corpo è JSON; la risposta si legge come JSON quando lo è.
 */
export async function chiamaRotta(
  env: Env,
  ctx: ExecutionContext,
  origine: string,
  utenteId: number,
  metodo: string,
  percorso: string,
  corpo?: unknown,
): Promise<RispostaRotta> {
  const req = segnaInterna(
    new Request(origine + percorso, {
      method: metodo,
      headers: corpo === undefined ? {} : { 'content-type': 'application/json' },
      body: corpo === undefined ? null : JSON.stringify(corpo),
    }),
    utenteId,
  );
  const r = await appSito().fetch(req, env, ctx);
  const tipo = r.headers.get('content-type') ?? '';
  const dati = tipo.includes('application/json')
    ? await r.json().catch(() => null)
    : { file: tipo || 'sconosciuto', nota: 'Risposta non testuale: aprila dal pannello del sito.' };
  return { stato: r.status, dati };
}
