import { beforeAll, describe, expect, it } from 'vitest';
import '../../src/worker/index';
import { appSito } from '../../src/worker/mcp/sito';
import { BASE, chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Permessi provati su tutte le rotte (change permessi-direttivo-in-cima, spec flusso-contributi "Permessi provati su
// tutte le rotte"): senza sessione ogni rotta non pubblica risponde 401, da socio ogni rotta del pannello 403.
// L'elenco delle rotte viene dall'app, quindi una rotta nuova entra nel giro da sola.

/** Rotte che rispondono senza sessione. Aggiungerne una è una scelta esplicita, da motivare nella PR. */
const PUBBLICHE = new Set([
  // primo avvio, login e accesso con Google (spec autenticazione)
  'GET /api/setup',
  'POST /api/setup',
  'POST /api/login',
  'POST /api/logout',
  'ALL /api/me',
  'GET /api/auth/google',
  'GET /api/auth/google/callback',
  'GET /api/auth/google/adesione',
  'DELETE /api/auth/google/adesione',
  'POST /api/primo-accesso/verifica',
  'POST /api/primo-accesso',
  // sito pubblico: eventi, numeri, archivio, menu, obiettivo di gruppo, interruttori pubblici
  'GET /api/eventi',
  'GET /api/eventi/:id{[0-9]+}/pagina',
  'GET /api/numeri',
  'GET /api/archivio',
  'GET /api/menu',
  'GET /api/gruppo',
  'GET /api/impostazioni',
  // moduli pubblici: adesione, ospite e sua disdetta dal link dell'email, errori del browser
  'POST /api/richiesta',
  'POST /api/eventi/:id{[0-9]+}/ospite',
  'GET /api/ospite/iscrizione',
  'POST /api/ospite/conferma',
  'POST /api/ospite/disdici',
  'POST /api/errori',
  // quiz della serata: accesso con il codice della serata
  'GET /api/quiz/partita',
  'POST /api/quiz/accesso',
  'POST /api/quiz/uscita',
]);

interface Rotta {
  chiave: string;
  metodo: string;
  percorso: string;
}

/** Tutte le rotte /api/ dell'app, una volta sola, con i parametri sostituiti da 1. */
function rotte(): Rotta[] {
  const viste = new Map<string, Rotta>();
  for (const r of appSito().routes) {
    if (!r.path.startsWith('/api/') || r.path.endsWith('*')) continue;
    const chiave = `${r.method} ${r.path}`;
    if (viste.has(chiave)) continue;
    // in Hono i middleware hanno metodo ALL: si tengono solo le rotte vere con ALL (come /api/me)
    if (r.method === 'ALL' && !PUBBLICHE.has(chiave)) continue;
    const percorso = r.path.replace(/\/:[a-zA-Z_]+(\{[^}]*\})?/g, '/1');
    viste.set(chiave, { chiave, metodo: r.method === 'ALL' ? 'GET' : r.method, percorso });
  }
  return [...viste.values()];
}

const prova = (r: Rotta, cookie?: string) =>
  chiama(r.percorso, { method: r.metodo, origin: BASE, cookie, body: r.metodo === 'GET' ? undefined : {} });

describe('permessi su tutte le rotte', () => {
  let socio = '';
  beforeAll(async () => {
    await svuota();
    const direttivo = await creaDirettivo('permessi-direttivo@esempio.it');
    socio = (await creaSocio(direttivo, 'permessi-socio@esempio.it')).cookie;
  });

  it("l'elenco delle pubbliche non contiene rotte del pannello e non nomina rotte che non esistono", () => {
    const esistenti = new Set(appSito().routes.map((r) => `${r.method} ${r.path}`));
    expect([...PUBBLICHE].filter((k) => !esistenti.has(k))).toEqual([]);
    expect([...PUBBLICHE].filter((k) => k.includes('/admin'))).toEqual([]);
    // il giro vede davvero le rotte dell'app (oltre 200 a dicembre 2026)
    expect(rotte().length).toBeGreaterThan(150);
  });

  it('senza sessione ogni rotta non pubblica risponde 401', async () => {
    const aperte: string[] = [];
    for (const r of rotte()) {
      if (PUBBLICHE.has(r.chiave)) continue;
      const res = await prova(r);
      if (res.status !== 401) aperte.push(`${r.chiave} → ${res.status}`);
    }
    expect(aperte, 'proteggi queste rotte o aggiungile a PUBBLICHE con un motivo').toEqual([]);
  });

  it('da socio ogni rotta del pannello e del quiz amministrativo risponde 403', async () => {
    const aperte: string[] = [];
    for (const r of rotte()) {
      if (!r.percorso.startsWith('/api/admin/') && !r.percorso.startsWith('/api/quiz/admin/')) continue;
      const res = await prova(r, socio);
      if (res.status !== 403) aperte.push(`${r.chiave} → ${res.status}`);
    }
    expect(aperte).toEqual([]);
  });

  it('il controllo del pannello vale anche per le rotte registrate prima del login', async () => {
    const r = await chiama('/api/admin/richieste/1/ricevuta', { cookie: socio });
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ errore: 'Riservato al direttivo.' });
    const anonimo = await chiama('/api/admin/richieste/1/ricevuta');
    expect(anonimo.status).toBe(401);
    expect(await anonimo.json()).toEqual({ errore: 'Accesso richiesto.' });
  });
});
