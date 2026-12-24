import { env } from 'cloudflare:workers';
import { expect } from 'vitest';
import { BASE, chiama } from './helpers';

export const PW_DIRETTIVO = 'direttivo-segreto-1';

/** Svuota tutte le tabelle tra un test e l'altro. */
export async function svuota(): Promise<void> {
  // tutte le tabelle, anche quelle aggiunte dopo: un elenco scritto a mano dimenticava errori_sito, comunicazioni e
  // avvisami (change test-affidabili)
  const { results } = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations'",
  ).all<{ name: string }>();
  await env.DB.batch(results.map((r) => env.DB.prepare(`DELETE FROM "${r.name}"`)));
  await svuotaCache();
}

/** Toglie le risposte pubbliche tenute qualche minuto nella cache (change rifiniture-backend). */
export async function svuotaCache(): Promise<void> {
  for (const origine of [BASE, 'https://trequintitrekking.it'])
    for (const p of ['/calendario.ics', '/llms-full.txt']) await caches.default.delete(origine + p);
}

/** Estrae il cookie di sessione dalla risposta del login. */
export function cookieDa(r: Response): string {
  const c = r.headers.get('set-cookie') ?? '';
  const m = /__Host-tq_sessione=([^;]*)/.exec(c);
  expect(m?.[1]).toBeTruthy();
  return `__Host-tq_sessione=${m?.[1] ?? ''}`;
}

export async function entra(email: string, password: string): Promise<string> {
  const r = await chiama('/api/login', { method: 'POST', body: { email, password } });
  expect(r.status).toBe(200);
  return cookieDa(r);
}

/** Crea il primo account del direttivo con /api/setup e restituisce il suo cookie. */
export async function creaDirettivo(email = 'presidente@esempio.it'): Promise<string> {
  const r = await chiama('/api/setup', {
    method: 'POST',
    body: { codice: 'codice-test', email, nome: 'Anna', cognome: 'Direttivo', password: PW_DIRETTIVO },
  });
  expect(r.status).toBe(200);
  return entra(email, PW_DIRETTIVO);
}

/**
 * Crea un socio dal pannello del direttivo e restituisce id, password temporanea e,
 * se richiesto, il cookie dopo aver già cambiato la password.
 */
export async function creaSocio(
  direttivo: string,
  email = 'socio@esempio.it',
  opz: { cambia?: boolean } = { cambia: true },
): Promise<{ id: number; password: string; cookie: string }> {
  const r = await chiama('/api/admin/soci', {
    method: 'POST',
    cookie: direttivo,
    body: { email, nome: 'Mario', cognome: 'Socio', telefono: '333' },
  });
  expect(r.status).toBe(200);
  const { password } = await r.json<{ password: string }>();
  const riga = await env.DB.prepare('SELECT id FROM utenti WHERE email = ?').bind(email).first<{ id: number }>();
  let cookie = await entra(email, password);
  let pw = password;
  if (opz.cambia !== false) {
    pw = 'nuova-password-socio';
    const c = await chiama('/api/password', { method: 'POST', cookie, body: { vecchia: password, nuova: pw } });
    expect(c.status).toBe(200);
    cookie = await entra(email, pw);
  }
  return { id: riga?.id ?? 0, password: pw, cookie };
}

export async function nuovoEvento(campi: Record<string, string | number | null>): Promise<number> {
  const chiavi = Object.keys(campi);
  const r = await env.DB.prepare(
    `INSERT INTO eventi (${chiavi.join(', ')}) VALUES (${chiavi.map(() => '?').join(', ')}) RETURNING id`,
  )
    .bind(...Object.values(campi))
    .first<{ id: number }>();
  return r?.id ?? 0;
}

export const traGiorni = (n: number): string => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
export { BASE };

/** Corpo valido di POST /api/richiesta (domande del modulo d'iscrizione, solo dati inventati). */
export function richiestaValida(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    email: 'mario.rossi@esempio.it',
    tessera: 'partecipante',
    maggiorenne: true,
    nome: 'Mario',
    cognome: 'Rossi',
    luogo_nascita: 'Lucca',
    data_nascita: '1985-12-10',
    indirizzo: 'Via Roma 1',
    cap: '55100',
    comune: 'Lucca',
    provincia: 'LU',
    codice_fiscale: 'RSSMRA85T10A562S',
    telefono: '3331234567',
    accetta_condizioni: true,
    foto_riprese: 'si',
    pubblicazione: 'si',
    bonifico_confermato: true,
    ...extra,
  };
}
