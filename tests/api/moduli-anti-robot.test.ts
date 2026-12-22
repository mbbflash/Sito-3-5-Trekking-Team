import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pulisciDatiScaduti } from '../../src/worker/iscrizione';
import { SITEVERIFY } from '../../src/worker/lib/turnstile';
import { BASE, chiama } from './helpers';

// Scenari dalla change moduli-anti-robot (spec piattaforma-sicurezza): Turnstile e limite di invii per indirizzo IP.
// Solo dati inventati: il codice fiscale è l'esempio pubblico "Mario Rossi".

const segreti = env as unknown as Record<string, string | undefined>;
const traGiorni = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

const adesione = (extra: Record<string, unknown> = {}) => ({
  email: 'mario.rossi@example.com',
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
  telefono: '333 123 4567',
  accetta_condizioni: true,
  foto_riprese: 'si',
  pubblicazione: 'no',
  bonifico_confermato: true,
  ...extra,
});

/** POST da un indirizzo IP preciso, come arriva dietro Cloudflare. */
function invia(percorso: string, body: unknown, ip = '203.0.113.7'): Promise<Response> {
  return exports.default.fetch(
    new Request(BASE + percorso, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip },
      body: JSON.stringify(body),
    }),
  );
}

const ospite = (n: number, extra: Record<string, unknown> = {}) => ({
  nome: 'Ospite ' + String.fromCharCode(64 + n),
  email: `ospite${n}@esempio.it`,
  privacy: true,
  ...extra,
});

/** siteverify finto: risponde con l'esito scelto e ricorda i token ricevuti. */
function siteverifyFinto(risposta: () => Response) {
  const token: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
      if (u !== SITEVERIFY) return new Response('non previsto', { status: 500 });
      token.push(String((init?.body as FormData).get('response')));
      return risposta();
    }),
  );
  return token;
}

const conta = async (tabella: string) =>
  (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${tabella}`).first<{ n: number }>())?.n;

beforeEach(async () => {
  await env.DB.exec('DELETE FROM richieste; DELETE FROM iscrizioni; DELETE FROM eventi; DELETE FROM tentativi_login;');
  await env.DB.prepare("INSERT INTO eventi (id, titolo, data, aperto_non_soci) VALUES (70, 'Aperta', ?, 1)")
    .bind(traGiorni(5))
    .run();
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete segreti.TURNSTILE_SITE_KEY;
  delete segreti.TURNSTILE_SECRET_KEY;
});

describe('Limite di invii per indirizzo IP', () => {
  it('la ventunesima iscrizione da ospite nella stessa ora riceve 429 e non viene salvata', async () => {
    for (let i = 1; i <= 20; i++) expect((await invia('/api/eventi/70/ospite', ospite(i))).status).toBe(200);
    const r = await invia('/api/eventi/70/ospite', ospite(21));
    expect(r.status).toBe(429);
    expect(await r.json()).toEqual({ errore: "Troppi invii da questa rete. Riprova tra un'ora." });
    expect(await conta('iscrizioni')).toBe(20);
    // un altro indirizzo non è toccato
    expect((await invia('/api/eventi/70/ospite', ospite(22), '198.51.100.9')).status).toBe(200);
  });

  it("l'undicesima richiesta di adesione nella stessa ora riceve 429, contando anche quelle con errori", async () => {
    for (let i = 0; i < 10; i++) await invia('/api/richiesta', adesione({ codice_fiscale: 'sbagliato' }));
    const r = await invia('/api/richiesta', adesione());
    expect(r.status).toBe(429);
    expect(await conta('richieste')).toBe(0);
  });

  it("dopo un'ora il contatore riparte e la pulizia giornaliera cancella i contatori fermi", async () => {
    for (let i = 1; i <= 20; i++) await invia('/api/eventi/70/ospite', ospite(i));
    await env.DB.prepare('UPDATE tentativi_login SET dal = ?')
      .bind(Date.now() - 61 * 60 * 1000)
      .run();
    expect((await invia('/api/eventi/70/ospite', ospite(21))).status).toBe(200);
    const riga = await env.DB.prepare('SELECT conteggio FROM tentativi_login').first<{ conteggio: number }>();
    expect(riga?.conteggio).toBe(1);
    await env.DB.prepare('UPDATE tentativi_login SET dal = ?')
      .bind(Date.now() - 61 * 60 * 1000)
      .run();
    expect((await pulisciDatiScaduti(env)).tentativi).toBe(1);
    expect(await conta('tentativi_login')).toBe(0);
  });

  it('il campo trappola risponde ok senza contare', async () => {
    expect((await invia('/api/eventi/70/ospite', ospite(1, { sito: 'bot' }))).status).toBe(200);
    expect(await conta('tentativi_login')).toBe(0);
    expect(await conta('iscrizioni')).toBe(0);
  });
});

describe('Verifica anti-robot con Turnstile', () => {
  const accendi = () => {
    segreti.TURNSTILE_SITE_KEY = 'chiave-sito-finta';
    segreti.TURNSTILE_SECRET_KEY = 'chiave-segreta-finta';
  };

  it('senza secret /api/me dice turnstile: null e gli invii passano senza verifica', async () => {
    const token = siteverifyFinto(() => Response.json({ success: false }));
    expect(await (await chiama('/api/me')).json()).toMatchObject({ turnstile: null });
    expect((await invia('/api/eventi/70/ospite', ospite(1))).status).toBe(200);
    expect(token).toEqual([]);
  });

  it('con i secret /api/me restituisce la chiave pubblica, mai quella segreta', async () => {
    accendi();
    const testo = await (await chiama('/api/me')).text();
    expect(JSON.parse(testo)).toMatchObject({ turnstile: 'chiave-sito-finta' });
    expect(testo).not.toContain('chiave-segreta-finta');
  });

  it('un ospite senza token riceve 403 e non viene iscritto', async () => {
    accendi();
    siteverifyFinto(() => Response.json({ success: true }));
    const r = await invia('/api/eventi/70/ospite', ospite(1));
    expect(r.status).toBe(403);
    expect((await r.json<{ errore: string }>()).errore).toContain('Verifica anti-robot non riuscita');
    expect(await conta('iscrizioni')).toBe(0);
  });

  it('un token rifiutato da Cloudflare blocca la richiesta di adesione', async () => {
    accendi();
    const token = siteverifyFinto(() => Response.json({ success: false, 'error-codes': ['invalid-input-response'] }));
    const r = await invia('/api/richiesta', adesione({ 'cf-turnstile-response': 'token-falso' }));
    expect(r.status).toBe(403);
    expect(token).toEqual(['token-falso']);
    expect(await conta('richieste')).toBe(0);
  });

  it('una persona vera con il token confermato viene salvata', async () => {
    accendi();
    const token = siteverifyFinto(() => Response.json({ success: true }));
    expect((await invia('/api/richiesta', adesione({ 'cf-turnstile-response': 'token-buono' }))).status).toBe(200);
    expect((await invia('/api/eventi/70/ospite', ospite(1, { 'cf-turnstile-response': 'altro-token' }))).status).toBe(
      200,
    );
    expect(token).toEqual(['token-buono', 'altro-token']);
    expect(await conta('richieste')).toBe(1);
    expect(await conta('iscrizioni')).toBe(1);
  });

  it('un errore nei campi risponde senza consumare il token', async () => {
    accendi();
    const token = siteverifyFinto(() => Response.json({ success: true }));
    const r = await invia('/api/richiesta', adesione({ codice_fiscale: 'XYZ', 'cf-turnstile-response': 't' }));
    expect(r.status).toBe(400);
    expect(await r.json()).toMatchObject({ campo: 'codice_fiscale' });
    expect(token).toEqual([]);
  });

  it('se siteverify non risponde la richiesta passa e il log lo dice', async () => {
    accendi();
    siteverifyFinto(() => new Response('errore', { status: 503 }));
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await invia('/api/eventi/70/ospite', ospite(1, { 'cf-turnstile-response': 't' }))).status).toBe(200);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Turnstile non raggiungibile'));
    expect(await conta('iscrizioni')).toBe(1);
    log.mockRestore();
  });
});
