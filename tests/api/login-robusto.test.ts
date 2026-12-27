import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOME_NUOVO_DAL, NOME_VECCHIO_FINO, hashToken, tokenSessione } from '../../src/worker/lib/sessione';
import { COLONNE_FIRMATE, unisci } from '../../src/worker/persone';
import { chiama } from './helpers';
import { PW_DIRETTIVO, creaDirettivo, creaSocio, svuota } from './utenti';

// Change login-robusto, spec autenticazione e registro-direttivo. Solo dati inventati.

beforeEach(svuota);

const EMAIL = 'presidente@esempio.it';
const login = (email: string, password: string, ip: string) =>
  chiama('/api/login', { method: 'POST', body: { email, password }, headers: { 'cf-connecting-ip': ip } });
const conteggio = (chiave: string) =>
  env.DB.prepare('SELECT conteggio FROM tentativi_login WHERE chiave = ?').bind(chiave).first<number>('conteggio');

describe('Limiti del login', () => {
  it("chi è già bloccato per la sua rete non consuma il limite dell'email", async () => {
    await creaDirettivo();
    for (let i = 0; i < 40; i++) await login(EMAIL, 'no', '203.0.113.7');
    expect(await conteggio('login-email|' + EMAIL)).toBe(8);
    expect((await login(EMAIL, PW_DIRETTIVO, '198.51.100.9')).status).toBe(200);
  });

  it('oltre 60 errori in un’ora dalla stessa rete si ferma, con qualunque email', async () => {
    await creaDirettivo();
    await env.DB.prepare('INSERT INTO tentativi_login (chiave, conteggio, dal) VALUES (?, 59, ?)')
      .bind('login-rete|203.0.113.7', Date.now())
      .run();
    // un accesso riuscito non conta
    expect((await login(EMAIL, PW_DIRETTIVO, '203.0.113.7')).status).toBe(200);
    expect(await conteggio('login-rete|203.0.113.7')).toBe(59);
    expect((await login('uno@esempio.it', 'no', '203.0.113.7')).status).toBe(401);
    expect((await login('due@esempio.it', 'no', '203.0.113.7')).status).toBe(429);
    expect(await conteggio('login-email|due@esempio.it')).toBeNull();
    expect((await login(EMAIL, PW_DIRETTIVO, '198.51.100.9')).status).toBe(200);
  });
});

describe('Nome del cookie di sessione', () => {
  // il giorno dopo il passaggio: con l'orologio vero, 30 giorni dopo, le sessioni di prova risultano scadute
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOME_NUOVO_DAL + 864e5 });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const utente = async (cookie: string) =>
    (await (await chiama('/api/me', { cookie })).json<{ utente: { email: string } | null }>()).utente?.email ?? null;
  const nata = (quando: number | null) => env.DB.prepare('UPDATE sessioni SET creata = ?').bind(quando).run();

  it('una sessione di prima resta valida e passa al nome nuovo', async () => {
    const vecchio = (await creaDirettivo()).replace('__Host-', '');
    await nata(NOME_NUOVO_DAL - 1);
    const r = await chiama('/api/me', { cookie: vecchio });
    expect((await r.json<{ utente: { email: string } }>()).utente.email).toBe(EMAIL);
    const cookie = r.headers.getSetCookie();
    expect(cookie[0]).toMatch(/^__Host-tq_sessione=[A-Za-z0-9]+; Path=\/; HttpOnly; Secure;/);
    expect(cookie[1]).toMatch(/^tq_sessione=; .*Max-Age=0$/);
    await nata(null);
    expect(await utente(vecchio)).toBe(EMAIL);
  });

  it('con il nome di prima non vale una sessione nata dopo il passaggio', async () => {
    const vecchio = (await creaDirettivo()).replace('__Host-', '');
    await nata(NOME_NUOVO_DAL);
    expect(await utente(vecchio)).toBeNull();
  });

  it('se ci sono entrambi vale quello nuovo', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await nata(NOME_NUOVO_DAL - 1);
    expect(await utente(`${s.cookie.replace('__Host-', '')}; ${d}`)).toBe(EMAIL);
  });

  it('in locale resta il nome semplice e dopo la data di passaggio il vecchio non si legge più', () => {
    const req = (url: string, cookie: string) => new Request(url, { headers: { cookie } });
    expect(tokenSessione(req('http://localhost:5173/', 'tq_sessione=a'))).toBe('a');
    expect(tokenSessione(req('https://sito.test/', '__Host-tq_sessione=b; tq_sessione=a'))).toBe('b');
    expect(NOME_VECCHIO_FINO).toBeGreaterThan(NOME_NUOVO_DAL + 30 * 864e5);
  });

  it("l'uscita chiude la sessione e toglie i due nomi", async () => {
    const d = await creaDirettivo();
    const r = await chiama('/api/logout', { method: 'POST', cookie: d });
    expect(r.headers.getSetCookie().map((x) => x.split('=')[0])).toEqual(['__Host-tq_sessione', 'tq_sessione']);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM sessioni WHERE token = ?')
      .bind(await hashToken(d.split('=')[1] ?? ''))
      .first('n');
    expect(n).toBe(0);
  });
});

describe('Registro', () => {
  const voci = async () =>
    (await env.DB.prepare('SELECT azione, oggetto, dettaglio FROM registro_direttivo ORDER BY id').all()).results;

  it("email aggiunta, principale cambiata e tolta: restano chi e cosa, senza l'indirizzo", async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await env.DB.prepare('DELETE FROM registro_direttivo').run();
    const email = (percorso: string, method: string, valore: string) =>
      chiama(`/api/admin/soci/${s.id}/email${percorso}`, { method, cookie: d, body: { email: valore } });
    expect((await email('', 'POST', 'mario@gmail.com')).status).toBe(200);
    expect((await email('/principale', 'POST', 'mario@gmail.com')).status).toBe(200);
    expect((await email('', 'DELETE', 'socio@esempio.it')).status).toBe(200);
    const v = await voci();
    expect(v.map((x) => x.dettaglio)).toEqual([
      'email secondaria aggiunta',
      'email principale cambiata',
      'email secondaria tolta',
    ]);
    expect(v.every((x) => x.azione === 'account' && x.oggetto === 'Mario Socio')).toBe(true);
    expect(JSON.stringify(v)).not.toContain('@');
  });

  it('il conto PayPal cambiato o tolto lascia una voce', async () => {
    const d = await creaDirettivo();
    const metti = (nome: string) =>
      chiama('/api/admin/impostazioni/paypal', { method: 'PUT', cookie: d, body: { nome } });
    await env.DB.prepare('DELETE FROM registro_direttivo').run();
    expect((await metti('trequinti')).status).toBe(200);
    expect((await metti('')).status).toBe(200);
    expect(await voci()).toEqual([
      { azione: 'paypal', oggetto: 'Conto PayPal', dettaglio: 'paypal.me/trequinti' },
      { azione: 'paypal', oggetto: 'Conto PayPal', dettaglio: 'tolto' },
    ]);
  });

  it("l'elenco delle colonne che dicono chi ha fatto cosa è completo", async () => {
    const { results } = await env.DB.prepare(
      `SELECT m.name AS tabella, f."from" AS colonna FROM sqlite_master m JOIN pragma_foreign_key_list(m.name) f
       WHERE m.type = 'table' AND f."table" = 'utenti' AND f.on_delete = 'SET NULL'`,
    ).all<{ tabella: string; colonna: string }>();
    const nello_schema = results.map((r) => `${r.tabella}.${r.colonna}`).filter((x) => x !== 'gradimenti.utente_id');
    expect(nello_schema.sort()).toEqual(COLONNE_FIRMATE.map((x) => x.join('.')).sort());
  });

  it('unendo la riga di un membro del direttivo le sue voci restano a suo nome', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const io = (await env.DB.prepare('SELECT id FROM utenti WHERE email = ?').bind(EMAIL).first<number>('id')) ?? 0;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM registro_direttivo'),
      env.DB.prepare("INSERT INTO registro_direttivo (autore_id, azione, oggetto) VALUES (?, 'nota', 'X')").bind(io),
      env.DB.prepare('UPDATE utenti SET passaggio_abituale = ? WHERE id = ?').bind(io, s.id),
    ]);
    expect(await unisci(env.DB, s.id, io)).toBe(true);
    expect(await env.DB.prepare('SELECT autore_id FROM registro_direttivo').first('autore_id')).toBe(s.id);
    // nessuno viaggia di solito con se stesso
    expect(
      await env.DB.prepare('SELECT passaggio_abituale AS p FROM utenti WHERE id = ?').bind(s.id).first('p'),
    ).toBeNull();
  });
});
