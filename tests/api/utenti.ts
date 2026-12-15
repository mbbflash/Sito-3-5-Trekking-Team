import { env } from 'cloudflare:workers';
import { expect } from 'vitest';
import { BASE, chiama } from './helpers';

export const PW_DIRETTIVO = 'direttivo-segreto-1';

/** Svuota tutte le tabelle tra un test e l'altro. */
export async function svuota(): Promise<void> {
  await env.DB.exec(
    'DELETE FROM voti_idee; DELETE FROM diario; DELETE FROM wrapped_ignorate; DELETE FROM riconoscimenti; DELETE FROM badge_speciali; DELETE FROM gradimenti; DELETE FROM richieste_dati; DELETE FROM rinnovi; DELETE FROM viaggi_auto; DELETE FROM registro_direttivo; DELETE FROM doppioni_scartati; DELETE FROM pagine; DELETE FROM versioni_pagine; DELETE FROM solleciti; DELETE FROM schede_soci; DELETE FROM iscrizioni; DELETE FROM fogli_uscite; DELETE FROM eventi; DELETE FROM sessioni; DELETE FROM proposte; DELETE FROM richieste; DELETE FROM documenti; DELETE FROM avvisi; DELETE FROM avvisi_email; DELETE FROM email_conferme; DELETE FROM tentativi_login; DELETE FROM modifiche_foglio; DELETE FROM sincronizzazioni; DELETE FROM volontari; DELETE FROM accessi_esterni; DELETE FROM email_utenti; DELETE FROM inviti; DELETE FROM quiz_risultati; DELETE FROM quiz_domande; DELETE FROM quiz_partite; DELETE FROM quiz_organizzatori; DELETE FROM impostazioni; DELETE FROM utenti;',
  );
}

/** Estrae il cookie di sessione dalla risposta del login. */
export function cookieDa(r: Response): string {
  const c = r.headers.get('set-cookie') ?? '';
  const m = /tq_sessione=([^;]*)/.exec(c);
  expect(m?.[1]).toBeTruthy();
  return `tq_sessione=${m?.[1] ?? ''}`;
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
