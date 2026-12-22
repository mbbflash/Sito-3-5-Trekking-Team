import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { PW_DIRETTIVO, cookieDa, creaDirettivo, creaSocio, svuota } from './utenti';
import { chiaveIp } from '../../src/worker/lib/sessione';
import { caratteriCasuali, passwordTemporanea } from '../../src/worker/lib/password';

// Scenari della change accessi-robusti (spec autenticazione, gestione-direttivo, piattaforma-sicurezza).
// Solo dati inventati.

beforeEach(svuota);

const login = (email: string, password: string, ip = '203.0.113.7') =>
  chiama('/api/login', { method: 'POST', body: { email, password }, headers: { 'cf-connecting-ip': ip } });

describe('Limite ai tentativi di login', () => {
  it('richieste in parallelo non superano gli 8 tentativi', async () => {
    await creaDirettivo();
    const esiti = await Promise.all(Array.from({ length: 20 }, () => login('presidente@esempio.it', 'sbagliata')));
    const stati = esiti.map((r) => r.status);
    expect(stati.filter((s) => s === 401).length).toBeLessThanOrEqual(8);
    expect(stati.filter((s) => s === 429).length).toBeGreaterThanOrEqual(12);
  });

  it('cambiare IP non basta: oltre 30 tentativi in un’ora sulla stessa email si ferma', async () => {
    await creaDirettivo();
    for (let i = 0; i < 30; i++)
      expect((await login('presidente@esempio.it', 'no', `198.51.100.${i}`)).status).toBe(401);
    expect((await login('presidente@esempio.it', PW_DIRETTIVO, '192.0.2.200')).status).toBe(429);
  });

  it('i contatori valgono per l’account, comunque sia scritta l’email', async () => {
    await creaDirettivo();
    const base = 'presidente@esempio.it';
    const scritta = (i: number) => ' '.repeat(i % 3) + base + '\u2003'.repeat(i) + ' '.repeat(220) + 'z';
    for (let i = 0; i < 8; i++) expect((await login(scritta(i), 'no')).status).toBe(401);
    expect((await login(base, PW_DIRETTIVO)).status).toBe(429);
    expect((await login(scritta(9), PW_DIRETTIVO)).status).toBe(429);
  });

  it('un indirizzo non valido non entra e non occupa i contatori', async () => {
    await creaDirettivo();
    await env.DB.prepare('DELETE FROM tentativi_login').run();
    const r = await login('presidente@esempio.it altro', PW_DIRETTIVO);
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ errore: 'Email o password non corretti.' });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM tentativi_login').first('n')).toBe(0);
  });

  it('un accesso riuscito azzera i contatori', async () => {
    await creaDirettivo();
    await env.DB.prepare('DELETE FROM tentativi_login').run();
    for (let i = 0; i < 5; i++) await login('presidente@esempio.it', 'no');
    expect((await login('presidente@esempio.it', PW_DIRETTIVO)).status).toBe(200);
    // restano solo gli errori della rete, che valgono per tutte le email (change login-robusto)
    expect((await env.DB.prepare('SELECT chiave, conteggio FROM tentativi_login').all()).results).toEqual([
      { chiave: 'login-rete|203.0.113.7', conteggio: 5 },
    ]);
  });

  it('gli indirizzi IPv6 della stessa rete /64 contano insieme', () => {
    expect(chiaveIp('2001:db8:1:2:aaaa::1')).toBe(chiaveIp('2001:db8:1:2:bbbb:cccc:dddd:eeee'));
    expect(chiaveIp('2001:db8:1:2::1')).not.toBe(chiaveIp('2001:db8:1:3::1'));
    expect(chiaveIp('203.0.113.7')).toBe('203.0.113.7');
  });

  it('una password oltre i 200 caratteri non arriva all’hash', async () => {
    await creaDirettivo();
    expect((await login('presidente@esempio.it', 'x'.repeat(201))).status).toBe(401);
  });
});

describe('Cookie di sessione', () => {
  it('due cookie di sessione nella stessa richiesta: nessuna sessione', async () => {
    const d = await creaDirettivo();
    const altro = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'presidente@esempio.it', password: PW_DIRETTIVO },
    });
    const doppio = `${d}; ${cookieDa(altro)}`;
    const me = await (await chiama('/api/me', { cookie: doppio })).json<{ utente: unknown }>();
    expect(me.utente).toBeNull();
    expect((await chiama('/api/me', { cookie: d })).status).toBe(200);
  });
});

describe('Protezione CSRF', () => {
  it('senza Origin, una richiesta che il browser dice arrivare da un altro sito è rifiutata', async () => {
    const d = await creaDirettivo();
    const r = await chiama('/api/logout', { method: 'POST', cookie: d, headers: { 'sec-fetch-site': 'cross-site' } });
    expect(r.status).toBe(403);
    const ok = await chiama('/api/logout', { method: 'POST', cookie: d, headers: { 'sec-fetch-site': 'same-origin' } });
    expect(ok.status).toBe(200);
  });
});

describe('Direttivo e account', () => {
  it('un membro del direttivo non si disattiva nemmeno con attivo: false', async () => {
    const d = await creaDirettivo();
    const io = await env.DB.prepare("SELECT id FROM utenti WHERE email = 'presidente@esempio.it'").first<number>('id');
    const r = await chiama(`/api/admin/soci/${io}`, { method: 'POST', cookie: d, body: { attivo: false } });
    expect(r.status).toBe(400);
    expect(await env.DB.prepare('SELECT attivo FROM utenti WHERE id = ?').bind(io).first('attivo')).toBe(1);
  });

  it('disattivare con attivo: false chiude le sessioni e lascia la voce nel registro', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const r = await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: d, body: { attivo: false } });
    expect(r.status).toBe(200);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM sessioni WHERE utente_id = ?').bind(s.id).first('n')).toBe(
      0,
    );
    expect(
      await env.DB.prepare("SELECT dettaglio FROM registro_direttivo WHERE azione = 'account'").first('dettaglio'),
    ).toBe('disattivato');
  });

  it('non si toglie il ruolo all’ultimo membro attivo del direttivo', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const io = await env.DB.prepare("SELECT id FROM utenti WHERE email = 'presidente@esempio.it'").first<number>('id');
    // il secondo direttivo può togliere il ruolo al primo solo se resta qualcun altro
    await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo' WHERE id = ?").bind(s.id).run();
    await env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(io).run();
    await env.DB.prepare('UPDATE utenti SET attivo = 1 WHERE id = ?').bind(io).run();
    const r1 = await chiama(`/api/admin/soci/${io}`, { method: 'POST', cookie: s.cookie, body: { direttivo: false } });
    expect(r1.status).toBe(200);
    const r2 = await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: d, body: { direttivo: false } });
    // chi perde il ruolo esce subito da tutti i dispositivi (change accessi-chiusi-insieme)
    expect(r2.status).toBe(401);
    expect(await env.DB.prepare('SELECT ruolo FROM utenti WHERE id = ?').bind(s.id).first('ruolo')).toBe('direttivo');
  });

  it('la nuova password temporanea finisce nel registro, senza la password', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const r = await chiama(`/api/admin/soci/${s.id}/reset`, { method: 'POST', cookie: d });
    const { password } = await r.json<{ password: string }>();
    const voce = await env.DB.prepare(
      "SELECT oggetto, dettaglio FROM registro_direttivo WHERE azione = 'account'",
    ).first<{
      oggetto: string;
      dettaglio: string;
    }>();
    expect(voce).toEqual({ oggetto: 'Mario Socio', dettaglio: 'nuova password temporanea' });
    expect(JSON.stringify(voce)).not.toContain(password);
  });
});

describe('Password temporanee', () => {
  it('ogni carattere dell’alfabeto esce con la stessa probabilità', () => {
    const conti = new Map<string, number>();
    for (const c of caratteriCasuali('abcde', 50_000)) conti.set(c, (conti.get(c) ?? 0) + 1);
    for (const n of conti.values()) expect(Math.abs(n - 10_000)).toBeLessThan(500);
    expect(passwordTemporanea()).toMatch(/^[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}$/);
  });
});

describe('Primo avvio', () => {
  it('due configurazioni contemporanee creano un solo direttivo', async () => {
    const corpo = (email: string) => ({
      email,
      nome: 'Anna',
      cognome: 'Prima',
      password: 'una-password-lunga-1',
      codice: 'codice-test',
    });
    const [a, b] = await Promise.all([
      chiama('/api/setup', { method: 'POST', body: corpo('a@esempio.it') }),
      chiama('/api/setup', { method: 'POST', body: corpo('b@esempio.it') }),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 403]);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM utenti').first('n')).toBe(1);
  });
});
