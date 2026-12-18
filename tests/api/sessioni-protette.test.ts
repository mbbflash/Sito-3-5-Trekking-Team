import { env, exports } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { etichettaDispositivo } from '../../src/worker/lib/dispositivo';
import { hashPassword } from '../../src/worker/lib/password';
import { BASE, chiama } from './helpers';
import { PW_DIRETTIVO, cookieDa, creaDirettivo, creaSocio, entra, svuota } from './utenti';

// Scenari dalla change sessioni-protette (spec autenticazione e piattaforma-sicurezza). Solo dati inventati.

const GIORNO = 864e5;
const ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';

/** Login con uno User-Agent preciso, come da un dispositivo diverso. */
async function entraDa(email: string, password: string, ua: string): Promise<string> {
  const r = await exports.default.fetch(
    new Request(BASE + '/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': ua },
      body: JSON.stringify({ email, password }),
    }),
  );
  expect(r.status).toBe(200);
  return cookieDa(r);
}

const sessioni = async () =>
  (
    await env.DB.prepare('SELECT rowid AS id, creata, ultimo_uso, scadenza, dispositivo, metodo FROM sessioni').all<{
      id: number;
      creata: number | null;
      ultimo_uso: number | null;
      scadenza: number;
      dispositivo: string | null;
      metodo: string | null;
    }>()
  ).results;

const collegato = async (cookie: string) =>
  ((await (await chiama('/api/me', { cookie })).json()) as { utente: unknown }).utente !== null;

beforeEach(svuota);

describe('Scadenza per inattività', () => {
  it('un socio che torna dopo tre settimane è ancora collegato e la sessione si rinnova', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    await env.DB.prepare(
      "UPDATE sessioni SET ultimo_uso = ?, scadenza = ? WHERE utente_id = (SELECT id FROM utenti WHERE email = 'socio@esempio.it')",
    )
      .bind(Date.now() - 21 * GIORNO, Date.now() + 9 * GIORNO)
      .run();
    expect(await collegato(cookie)).toBe(true);
    const s = (await sessioni()).find((x) => x.ultimo_uso && Date.now() - x.ultimo_uso < 60_000);
    expect(s?.scadenza).toBeGreaterThan(Date.now() + 29 * GIORNO);
  });

  it('chi è nel direttivo e non usa il sito da 8 giorni deve rientrare', async () => {
    const dir = await creaDirettivo();
    await env.DB.prepare('UPDATE sessioni SET ultimo_uso = ?')
      .bind(Date.now() - 8 * GIORNO)
      .run();
    expect(await collegato(dir)).toBe(false);
    expect(await sessioni()).toEqual([]);
  });

  it('per il direttivo la sessione vale al massimo 30 giorni anche se usata ogni giorno', async () => {
    const dir = await creaDirettivo();
    await env.DB.prepare('UPDATE sessioni SET creata = ?, ultimo_uso = ?')
      .bind(Date.now() - 31 * GIORNO, Date.now() - GIORNO)
      .run();
    expect(await collegato(dir)).toBe(false);
  });

  it('una sessione nata prima della modifica resta valida e riceve le date al primo uso', async () => {
    const dir = await creaDirettivo();
    await env.DB.prepare(
      'UPDATE sessioni SET creata = NULL, ultimo_uso = NULL, dispositivo = NULL, metodo = NULL',
    ).run();
    expect(await collegato(dir)).toBe(true);
    const [s] = await sessioni();
    expect(s?.creata).toBeGreaterThan(Date.now() - 60_000);
    expect(s?.ultimo_uso).toBeGreaterThan(Date.now() - 60_000);
    // il direttivo ha 7 giorni di inattività
    expect(s?.scadenza).toBeLessThanOrEqual(Date.now() + 7 * GIORNO);
  });

  it("l'ultimo uso si scrive al massimo una volta all'ora", async () => {
    const dir = await creaDirettivo();
    const prima = Date.now() - 30 * 60_000;
    await env.DB.prepare('UPDATE sessioni SET ultimo_uso = ?').bind(prima).run();
    expect(await collegato(dir)).toBe(true);
    expect((await sessioni())[0]?.ultimo_uso).toBe(prima);
  });

  it('/api/me rimanda il cookie della sessione valida', async () => {
    const dir = await creaDirettivo();
    const r = await chiama('/api/me', { cookie: dir });
    expect(r.headers.get('set-cookie')).toContain(dir);
    expect(r.headers.get('set-cookie')).toContain('Max-Age=2592000');
    expect((await chiama('/api/me')).headers.get('set-cookie')).toBeNull();
  });

  it('le rotte del modulo di iscrizione seguono le stesse regole per il direttivo', async () => {
    const dir = await creaDirettivo();
    expect((await chiama('/api/admin/richieste/1/ricevuta', { cookie: dir })).status).toBe(404);
    await env.DB.prepare('UPDATE sessioni SET ultimo_uso = ?')
      .bind(Date.now() - 8 * GIORNO)
      .run();
    // sessione scaduta: il controllo unico del pannello risponde 401 (change permessi-direttivo-in-cima)
    expect((await chiama('/api/admin/richieste/1/ricevuta', { cookie: dir })).status).toBe(401);
  });
});

describe('Dispositivi collegati', () => {
  it('elenca le sessioni con dispositivo e modo di accesso, senza token', async () => {
    await creaDirettivo();
    await env.DB.exec('DELETE FROM sessioni');
    const telefono = await entraDa('presidente@esempio.it', PW_DIRETTIVO, ANDROID);
    await entraDa('presidente@esempio.it', PW_DIRETTIVO, MAC);
    const r = await chiama('/api/sessioni', { cookie: telefono });
    const testo = await r.text();
    const elenco = JSON.parse(testo) as { dispositivo: string; metodo: string; questa: boolean }[];
    expect(elenco.map((s) => [s.dispositivo, s.metodo, s.questa])).toEqual([
      ['Chrome su Android', 'password', true],
      ['Safari su Mac', 'password', false],
    ]);
    expect(testo).not.toContain(telefono.split('=')[1] ?? 'x');
    expect(testo).not.toMatch(/[0-9a-f]{64}/);
  });

  it('"Esci" chiude il telefono perso e lascia collegato il computer', async () => {
    await creaDirettivo();
    await env.DB.exec('DELETE FROM sessioni');
    const telefono = await entraDa('presidente@esempio.it', PW_DIRETTIVO, ANDROID);
    const computer = await entraDa('presidente@esempio.it', PW_DIRETTIVO, MAC);
    const elenco = await (
      await chiama('/api/sessioni', { cookie: computer })
    ).json<{ id: number; questa: boolean }[]>();
    const altra = elenco.find((s) => !s.questa);
    expect((await chiama(`/api/sessioni/${altra?.id}/esci`, { method: 'POST', cookie: computer })).status).toBe(200);
    expect(await collegato(telefono)).toBe(false);
    expect(await collegato(computer)).toBe(true);
  });

  it('"Esci da tutti gli altri dispositivi" lascia solo la sessione in uso', async () => {
    await creaDirettivo();
    const altre = [
      await entra('presidente@esempio.it', PW_DIRETTIVO),
      await entra('presidente@esempio.it', PW_DIRETTIVO),
    ];
    const qui = await entra('presidente@esempio.it', PW_DIRETTIVO);
    const r = await chiama('/api/sessioni/esci-altre', { method: 'POST', cookie: qui });
    expect(await r.json()).toEqual({ ok: true, chiuse: 3 });
    for (const c of altre) expect(await collegato(c)).toBe(false);
    expect(await (await chiama('/api/sessioni', { cookie: qui })).json()).toHaveLength(1);
  });

  it('non si chiude la sessione di un altro utente né quella in uso', async () => {
    const dir = await creaDirettivo();
    const socio = await creaSocio(dir);
    const { results } = await env.DB.prepare('SELECT rowid AS id FROM sessioni WHERE utente_id = ?')
      .bind(socio.id)
      .all<{ id: number }>();
    const r = await chiama(`/api/sessioni/${results[0]?.id}/esci`, { method: 'POST', cookie: dir });
    expect(r.status).toBe(404);
    expect(await collegato(socio.cookie)).toBe(true);
    const mia = await (await chiama('/api/sessioni', { cookie: dir })).json<{ id: number }[]>();
    expect((await chiama(`/api/sessioni/${mia[0]?.id}/esci`, { method: 'POST', cookie: dir })).status).toBe(404);
  });

  it("riconosce i browser più comuni e non salva l'intestazione intera", () => {
    expect(etichettaDispositivo(ANDROID)).toBe('Chrome su Android');
    expect(etichettaDispositivo(MAC)).toBe('Safari su Mac');
    expect(
      etichettaDispositivo('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'),
    ).toBe('Firefox su Windows');
    expect(
      etichettaDispositivo(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
      ),
    ).toBe('Chrome su iPhone');
    expect(etichettaDispositivo(null)).toBe('Browser sconosciuto');
  });
});

describe('Password più lunga per il direttivo', () => {
  it('chi è nel direttivo non può scegliere una password di 12 caratteri', async () => {
    const dir = await creaDirettivo();
    const r = await chiama('/api/password', {
      method: 'POST',
      cookie: dir,
      body: { vecchia: PW_DIRETTIVO, nuova: 'dodici-carat' },
    });
    expect(await r.json()).toEqual({ errore: 'La nuova password deve avere almeno 14 caratteri.' });
    await entra('presidente@esempio.it', PW_DIRETTIVO);
  });

  it('un socio può ancora scegliere una password di 10 caratteri', async () => {
    const dir = await creaDirettivo();
    const s = await creaSocio(dir);
    const r = await chiama('/api/password', {
      method: 'POST',
      cookie: s.cookie,
      body: { vecchia: s.password, nuova: 'dieci-cara' },
    });
    expect(r.status).toBe(200);
  });

  it('il primo avvio chiede 14 caratteri', async () => {
    const r = await chiama('/api/setup', {
      method: 'POST',
      body: { codice: 'codice-test', email: 'a@esempio.it', nome: 'A', cognome: 'B', password: 'tredici-carat' },
    });
    expect(r.status).toBe(400);
  });

  it('chi è nel direttivo con una password corta entra ma deve cambiarla subito', async () => {
    await creaDirettivo();
    const { hash, salt } = await hashPassword('undici-cara');
    await env.DB.prepare("UPDATE utenti SET hash = ?, salt = ? WHERE email = 'presidente@esempio.it'")
      .bind(hash, salt)
      .run();
    const c = await entra('presidente@esempio.it', 'undici-cara');
    const me = await (
      await chiama('/api/me', { cookie: c })
    ).json<{
      utente: { cambio_password: number; password_minima: number };
    }>();
    expect(me.utente).toMatchObject({ cambio_password: 1, password_minima: 14 });
    expect((await chiama('/api/admin/soci', { cookie: c })).status).toBe(403);
    const r = await chiama('/api/password', {
      method: 'POST',
      cookie: c,
      body: { vecchia: 'undici-cara', nuova: 'una-password-lunga-abbastanza' },
    });
    expect(r.status).toBe(200);
    expect((await chiama('/api/admin/soci', { cookie: c })).status).toBe(200);
  });
});

describe('Invito a usare Google', () => {
  it('/api/me dice come si è entrati in questa sessione', async () => {
    const dir = await creaDirettivo();
    expect(await (await chiama('/api/me', { cookie: dir })).json()).toMatchObject({ sessione: { metodo: 'password' } });
    await env.DB.prepare("UPDATE sessioni SET metodo = 'google'").run();
    expect(await (await chiama('/api/me', { cookie: dir })).json()).toMatchObject({ sessione: { metodo: 'google' } });
  });
});

describe('Content-Security-Policy', () => {
  it('blocca base, invio di moduli fuori dal sito, oggetti e incorporamento', async () => {
    const csp = (await chiama('/eventi')).headers.get('content-security-policy') ?? '';
    for (const d of ["base-uri 'self'", "form-action 'self'", "object-src 'none'", "frame-ancestors 'none'"])
      expect(csp).toContain(d);
  });
});
