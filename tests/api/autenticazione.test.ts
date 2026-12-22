import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { PW_DIRETTIVO, cookieDa, creaDirettivo, creaSocio, entra, svuota } from './utenti';
import { hashToken } from '../../src/worker/lib/sessione';

// Scenari dalla spec autenticazione.

beforeEach(svuota);

describe('Primo avvio', () => {
  it('segnala che serve la configurazione solo se non ci sono utenti', async () => {
    expect(await (await chiama('/api/setup')).json()).toEqual({ serve: true });
    await creaDirettivo();
    expect(await (await chiama('/api/setup')).json()).toEqual({ serve: false });
  });

  it('rifiuta un codice di configurazione errato', async () => {
    const r = await chiama('/api/setup', {
      method: 'POST',
      body: { codice: 'sbagliato', email: 'a@b.it', nome: 'A', cognome: 'B', password: 'abbastanza-lunga' },
    });
    expect(r.status).toBe(403);
  });

  it('chiede una password di almeno 10 caratteri', async () => {
    const r = await chiama('/api/setup', {
      method: 'POST',
      body: { codice: 'codice-test', email: 'a@b.it', nome: 'A', cognome: 'B', password: 'corta' },
    });
    expect(r.status).toBe(400);
  });

  it('non permette un secondo setup', async () => {
    await creaDirettivo();
    const r = await chiama('/api/setup', {
      method: 'POST',
      body: { codice: 'codice-test', email: 'altro@b.it', nome: 'A', cognome: 'B', password: 'abbastanza-lunga' },
    });
    expect(r.status).toBe(403);
  });
});

describe('Login e sessione', () => {
  it('imposta un cookie HttpOnly, Secure, SameSite=Lax di 30 giorni', async () => {
    await creaDirettivo();
    const r = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'PRESIDENTE@esempio.it', password: PW_DIRETTIVO },
    });
    expect(r.status).toBe(200);
    const c = r.headers.get('set-cookie') ?? '';
    expect(c).toMatch(/^__Host-tq_sessione=[A-Za-z0-9]+; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000$/);
  });

  it('risponde 401 con un messaggio generico se la password è sbagliata', async () => {
    await creaDirettivo();
    const r = await chiama('/api/login', { method: 'POST', body: { email: 'presidente@esempio.it', password: 'no' } });
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ errore: 'Email o password non corretti.' });
  });

  it("registra data e metodo dell'ultimo accesso solo per un login riuscito", async () => {
    await creaDirettivo();
    const leggi = () =>
      env.DB.prepare("SELECT ultimo_accesso, ultimo_metodo FROM utenti WHERE email = 'presidente@esempio.it'").first<{
        ultimo_accesso: string | null;
        ultimo_metodo: string | null;
      }>();
    await env.DB.prepare('UPDATE utenti SET ultimo_accesso = NULL, ultimo_metodo = NULL').run();
    await chiama('/api/login', { method: 'POST', body: { email: 'presidente@esempio.it', password: 'no' } });
    expect(await leggi()).toEqual({ ultimo_accesso: null, ultimo_metodo: null });
    await chiama('/api/login', { method: 'POST', body: { email: 'presidente@esempio.it', password: PW_DIRETTIVO } });
    const u = await leggi();
    expect(u?.ultimo_metodo).toBe('password');
    expect(Date.now() - Date.parse(`${u?.ultimo_accesso ?? ''}Z`)).toBeLessThan(60_000);
  });

  it("senza le colonne dell'ultimo accesso (ALTER TABLE non ancora eseguito) il login riesce lo stesso", async () => {
    await creaDirettivo();
    await env.DB.batch([
      env.DB.prepare('ALTER TABLE utenti DROP COLUMN ultimo_accesso'),
      env.DB.prepare('ALTER TABLE utenti DROP COLUMN ultimo_metodo'),
    ]);
    try {
      const r = await chiama('/api/login', {
        method: 'POST',
        body: { email: 'presidente@esempio.it', password: PW_DIRETTIVO },
      });
      expect(r.status).toBe(200);
    } finally {
      await env.DB.batch([
        env.DB.prepare('ALTER TABLE utenti ADD COLUMN ultimo_accesso TEXT'),
        env.DB.prepare('ALTER TABLE utenti ADD COLUMN ultimo_metodo TEXT'),
      ]);
    }
  });

  it('blocca dopo 8 tentativi falliti con 429', async () => {
    await creaDirettivo();
    for (let i = 0; i < 8; i++) {
      const r = await chiama('/api/login', {
        method: 'POST',
        body: { email: 'presidente@esempio.it', password: 'no' },
      });
      expect(r.status).toBe(401);
    }
    const r = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'presidente@esempio.it', password: PW_DIRETTIVO },
    });
    expect(r.status).toBe(429);
  });

  it("/api/me restituisce l'utente collegato o null", async () => {
    const c = await creaDirettivo();
    expect(await (await chiama('/api/me')).json()).toEqual({
      utente: null,
      google: false,
      accesso: null,
      turnstile: null,
      sessione: null,
    });
    const me = await (await chiama('/api/me', { cookie: c })).json<{ utente: { email: string; ruolo: string } }>();
    expect(me.utente.email).toBe('presidente@esempio.it');
    expect(me.utente.ruolo).toBe('direttivo');
    expect(me.utente).not.toHaveProperty('hash');
  });

  it('/api/me dice la scadenza della tessera per lo stato della quota (change quota-in-regola)', async () => {
    const c = await creaDirettivo();
    const leggi = async () =>
      (await (await chiama('/api/me', { cookie: c })).json<{ utente: { scadenza?: string | null } }>()).utente;
    expect((await leggi()).scadenza).toBeNull();
    await env.DB.prepare("UPDATE utenti SET scadenza = '2027-01-28' WHERE email = 'presidente@esempio.it'").run();
    expect((await leggi()).scadenza).toBe('2027-01-28');
  });

  it('il logout cancella la sessione e il cookie', async () => {
    const c = await creaDirettivo();
    const r = await chiama('/api/logout', { method: 'POST', cookie: c });
    expect(r.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(await (await chiama('/api/me', { cookie: c })).json()).toEqual({
      utente: null,
      google: false,
      accesso: null,
      turnstile: null,
      sessione: null,
    });
  });

  it('una sessione scaduta non vale più', async () => {
    const c = await creaDirettivo();
    await env.DB.exec('UPDATE sessioni SET scadenza = 1');
    expect((await chiama('/api/mie', { cookie: c })).status).toBe(401);
  });

  it('un utente disattivato non può entrare', async () => {
    await creaDirettivo();
    await env.DB.exec('UPDATE utenti SET attivo = 0');
    const r = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'presidente@esempio.it', password: PW_DIRETTIVO },
    });
    expect(r.status).toBe(401);
  });
});

describe('Token di sessione protetti', () => {
  // change rinforzi-sicurezza: nel database c'è solo l'hash del token del cookie
  it("salva solo l'hash e il valore del database non vale come cookie", async () => {
    const cookie = await creaDirettivo();
    const token = cookie.split('=')[1] ?? '';
    const righe = await env.DB.prepare('SELECT token FROM sessioni').all<{ token: string }>();
    expect(righe.results).toHaveLength(1);
    const salvato = righe.results[0]?.token ?? '';
    expect(salvato).not.toBe(token);
    expect(salvato).toBe(await hashToken(token));
    const me = await chiama('/api/me', { cookie: '__Host-tq_sessione=' + salvato });
    expect((await me.json<{ utente: unknown }>()).utente).toBeNull();
    expect((await (await chiama('/api/me', { cookie })).json<{ utente: unknown }>()).utente).not.toBeNull();
  });

  it('il logout cancella la sessione dal database', async () => {
    const cookie = await creaDirettivo();
    await chiama('/api/logout', { method: 'POST', cookie });
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM sessioni').first<{ n: number }>())?.n).toBe(0);
  });
});

describe('Cambio password', () => {
  it('con password temporanea le altre API rispondono 403 finché non la cambia', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'nuovo@esempio.it', { cambia: false });
    expect(s.password).toMatch(/^[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}$/);
    const r = await chiama('/api/mie', { cookie: s.cookie });
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ errore: 'Prima di continuare cambia la password temporanea.' });
  });

  it('rifiuta una vecchia password sbagliata o una nuova troppo corta', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'nuovo@esempio.it', { cambia: false });
    const a = await chiama('/api/password', {
      method: 'POST',
      cookie: s.cookie,
      body: { vecchia: 'x', nuova: 'abbastanza-lunga' },
    });
    expect(a.status).toBe(400);
    const b = await chiama('/api/password', {
      method: 'POST',
      cookie: s.cookie,
      body: { vecchia: s.password, nuova: 'corta' },
    });
    expect(b.status).toBe(400);
  });

  it('dopo il cambio chiude le altre sessioni e tiene quella corrente', async () => {
    await creaDirettivo();
    const altra = await entra('presidente@esempio.it', PW_DIRETTIVO);
    const corrente = await entra('presidente@esempio.it', PW_DIRETTIVO);
    const r = await chiama('/api/password', {
      method: 'POST',
      cookie: corrente,
      body: { vecchia: PW_DIRETTIVO, nuova: 'un-altra-password' },
    });
    expect(r.status).toBe(200);
    expect((await chiama('/api/mie', { cookie: corrente })).status).toBe(200);
    expect((await chiama('/api/mie', { cookie: altra })).status).toBe(401);
    cookieDa(
      await chiama('/api/login', {
        method: 'POST',
        body: { email: 'presidente@esempio.it', password: 'un-altra-password' },
      }),
    );
  });
});
